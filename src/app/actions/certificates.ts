"use server";

import { db } from "@/db";
import { certificates, enrollments, courses, users } from "@/db/schema";
import { requireUser, getOptionalUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/validation";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";

function generateVerificationCode(): string {
  return randomBytes(8).toString("hex").toUpperCase();
}

export type CertificateWithDetails = {
  id: string;
  userId: string;
  courseId: string;
  issuedAt: Date | null;
  pdfUrl: string | null;
  verificationCode: string | null;
  course: {
    id: string;
    title: string;
    slug: string;
  };
  user: {
    id: string;
    name: string | null;
    email: string;
  };
};

export async function generateCertificate(courseId: string): Promise<CertificateWithDetails> {
  const validatedCourseId = uuidSchema.parse(courseId);
  const currentUser = await requireUser();
  const userId = currentUser.id;

  // Check if user has completed the course
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, validatedCourseId)
      )
    )
    .limit(1);

  if (!enrollment) {
    throw new Error("You must be enrolled in this course");
  }

  if (enrollment.progress === null || enrollment.progress < 100) {
    throw new Error("You must complete the course before receiving a certificate");
  }

  // Check if certificate already exists
  const existing = await db
    .select()
    .from(certificates)
    .where(
      and(
        eq(certificates.userId, userId),
        eq(certificates.courseId, validatedCourseId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // Return existing certificate with details
    return getCertificateWithDetails(existing[0].id);
  }

  // Generate unique verification code
  let verificationCode = generateVerificationCode();
  let attempts = 0;
  while (attempts < 10) {
    const [existingCode] = await db
      .select({ id: certificates.id })
      .from(certificates)
      .where(eq(certificates.verificationCode, verificationCode))
      .limit(1);

    if (!existingCode) break;
    verificationCode = generateVerificationCode();
    attempts++;
  }

  // Create certificate
  const [newCertificate] = await db
    .insert(certificates)
    .values({
      userId,
      courseId: validatedCourseId,
      verificationCode,
      issuedAt: new Date(),
    })
    .returning();

  revalidatePath("/certificates");
  revalidatePath(`/certificates/${newCertificate.id}`);

  return getCertificateWithDetails(newCertificate.id);
}

async function getCertificateWithDetails(certificateId: string): Promise<CertificateWithDetails> {
  const [cert] = await db
    .select({
      id: certificates.id,
      userId: certificates.userId,
      courseId: certificates.courseId,
      issuedAt: certificates.issuedAt,
      pdfUrl: certificates.pdfUrl,
      verificationCode: certificates.verificationCode,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      userName: users.name,
      userEmail: users.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(users, eq(certificates.userId, users.id))
    .where(eq(certificates.id, certificateId))
    .limit(1);

  if (!cert) {
    throw new Error("Certificate not found");
  }

  return {
    id: cert.id,
    userId: cert.userId,
    courseId: cert.courseId,
    issuedAt: cert.issuedAt,
    pdfUrl: cert.pdfUrl,
    verificationCode: cert.verificationCode,
    course: {
      id: cert.courseId,
      title: cert.courseTitle,
      slug: cert.courseSlug,
    },
    user: {
      id: cert.userId,
      name: cert.userName,
      email: cert.userEmail,
    },
  };
}

export async function getCertificate(certificateId: string): Promise<CertificateWithDetails | null> {
  const validatedId = uuidSchema.parse(certificateId);
  const user = await getOptionalUser();

  if (!user) {
    return null;
  }

  const [cert] = await db
    .select({
      id: certificates.id,
      userId: certificates.userId,
      courseId: certificates.courseId,
      issuedAt: certificates.issuedAt,
      pdfUrl: certificates.pdfUrl,
      verificationCode: certificates.verificationCode,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      userName: users.name,
      userEmail: users.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(users, eq(certificates.userId, users.id))
    .where(
      and(
        eq(certificates.id, validatedId),
        eq(certificates.userId, user.id)
      )
    )
    .limit(1);

  if (!cert) {
    return null;
  }

  return {
    id: cert.id,
    userId: cert.userId,
    courseId: cert.courseId,
    issuedAt: cert.issuedAt,
    pdfUrl: cert.pdfUrl,
    verificationCode: cert.verificationCode,
    course: {
      id: cert.courseId,
      title: cert.courseTitle,
      slug: cert.courseSlug,
    },
    user: {
      id: cert.userId,
      name: cert.userName,
      email: cert.userEmail,
    },
  };
}

export async function getUserCertificates(): Promise<CertificateWithDetails[]> {
  const user = await getOptionalUser();

  if (!user) {
    return [];
  }

  const certs = await db
    .select({
      id: certificates.id,
      userId: certificates.userId,
      courseId: certificates.courseId,
      issuedAt: certificates.issuedAt,
      pdfUrl: certificates.pdfUrl,
      verificationCode: certificates.verificationCode,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      userName: users.name,
      userEmail: users.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(users, eq(certificates.userId, users.id))
    .where(eq(certificates.userId, user.id))
    .orderBy(certificates.issuedAt);

  return certs.map((cert) => ({
    id: cert.id,
    userId: cert.userId,
    courseId: cert.courseId,
    issuedAt: cert.issuedAt,
    pdfUrl: cert.pdfUrl,
    verificationCode: cert.verificationCode,
    course: {
      id: cert.courseId,
      title: cert.courseTitle,
      slug: cert.courseSlug,
    },
    user: {
      id: cert.userId,
      name: cert.userName,
      email: cert.userEmail,
    },
  }));
}

export type VerificationResult = {
  valid: boolean;
  certificate?: {
    recipientName: string;
    courseTitle: string;
    issuedAt: Date | null;
    verificationCode: string | null;
  };
};

export async function verifyCertificate(verificationCode: string): Promise<VerificationResult> {
  if (!verificationCode || verificationCode.length < 8) {
    return { valid: false };
  }

  const [cert] = await db
    .select({
      id: certificates.id,
      issuedAt: certificates.issuedAt,
      verificationCode: certificates.verificationCode,
      courseTitle: courses.title,
      userName: users.name,
      userEmail: users.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(users, eq(certificates.userId, users.id))
    .where(eq(certificates.verificationCode, verificationCode.toUpperCase()))
    .limit(1);

  if (!cert) {
    return { valid: false };
  }

  return {
    valid: true,
    certificate: {
      recipientName: cert.userName || cert.userEmail,
      courseTitle: cert.courseTitle,
      issuedAt: cert.issuedAt,
      verificationCode: cert.verificationCode,
    },
  };
}

export async function getCertificateByCourseId(courseId: string): Promise<CertificateWithDetails | null> {
  const validatedCourseId = uuidSchema.parse(courseId);
  const user = await getOptionalUser();

  if (!user) {
    return null;
  }

  const [cert] = await db
    .select({
      id: certificates.id,
      userId: certificates.userId,
      courseId: certificates.courseId,
      issuedAt: certificates.issuedAt,
      pdfUrl: certificates.pdfUrl,
      verificationCode: certificates.verificationCode,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      userName: users.name,
      userEmail: users.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(users, eq(certificates.userId, users.id))
    .where(
      and(
        eq(certificates.courseId, validatedCourseId),
        eq(certificates.userId, user.id)
      )
    )
    .limit(1);

  if (!cert) {
    return null;
  }

  return {
    id: cert.id,
    userId: cert.userId,
    courseId: cert.courseId,
    issuedAt: cert.issuedAt,
    pdfUrl: cert.pdfUrl,
    verificationCode: cert.verificationCode,
    course: {
      id: cert.courseId,
      title: cert.courseTitle,
      slug: cert.courseSlug,
    },
    user: {
      id: cert.userId,
      name: cert.userName,
      email: cert.userEmail,
    },
  };
}

// Internal function to auto-generate certificate on course completion
export async function autoIssueCertificate(userId: string, courseId: string): Promise<void> {
  // Check if certificate already exists
  const [existing] = await db
    .select({ id: certificates.id })
    .from(certificates)
    .where(
      and(
        eq(certificates.userId, userId),
        eq(certificates.courseId, courseId)
      )
    )
    .limit(1);

  if (existing) {
    return; // Certificate already exists
  }

  // Generate unique verification code
  let verificationCode = generateVerificationCode();
  let attempts = 0;
  while (attempts < 10) {
    const [existingCode] = await db
      .select({ id: certificates.id })
      .from(certificates)
      .where(eq(certificates.verificationCode, verificationCode))
      .limit(1);

    if (!existingCode) break;
    verificationCode = generateVerificationCode();
    attempts++;
  }

  // Create certificate
  await db.insert(certificates).values({
    userId,
    courseId,
    verificationCode,
    issuedAt: new Date(),
  });

  revalidatePath("/certificates");
}
