import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestUser, createTestCourse, createTestCertificate } from "@/test/setup";

// Mock db module
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  innerJoin: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn().mockReturnThis(),
};

vi.mock("@/db", () => ({
  db: mockDb,
}));

// Mock schema
vi.mock("@/db/schema", () => ({
  certificates: { id: "id", userId: "userId", courseId: "courseId", verificationCode: "verificationCode" },
  enrollments: { userId: "userId", courseId: "courseId", progress: "progress" },
  courses: { id: "id", title: "title", slug: "slug" },
  users: { id: "id", name: "name", email: "email" },
}));

// Mock auth
const mockRequireUser = vi.fn();
const mockGetOptionalUser = vi.fn();

vi.mock("@/lib/auth", () => ({
  requireUser: () => mockRequireUser(),
  getOptionalUser: () => mockGetOptionalUser(),
}));

// Mock validation
vi.mock("@/lib/validation", () => ({
  uuidSchema: {
    parse: (val: string) => val,
  },
}));

describe("certificates actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue(createTestUser());
    mockGetOptionalUser.mockResolvedValue(createTestUser());
  });

  describe("verifyCertificate", () => {
    it("should return invalid for empty verification code", async () => {
      const { verifyCertificate } = await import("../certificates");

      const result = await verifyCertificate("");

      expect(result.valid).toBe(false);
    });

    it("should return invalid for code less than 8 characters", async () => {
      const { verifyCertificate } = await import("../certificates");

      const result = await verifyCertificate("ABC123");

      expect(result.valid).toBe(false);
    });

    it("should return valid certificate details when found", async () => {
      const testCert = createTestCertificate();
      const testCourse = createTestCourse();
      const testUser = createTestUser();

      mockDb.limit.mockResolvedValueOnce([{
        id: testCert.id,
        issuedAt: testCert.issuedAt,
        verificationCode: testCert.verificationCode,
        courseTitle: testCourse.title,
        userName: testUser.name,
        userEmail: testUser.email,
      }]);

      const { verifyCertificate } = await import("../certificates");

      const result = await verifyCertificate(testCert.verificationCode!);

      expect(result.valid).toBe(true);
      expect(result.certificate).toBeDefined();
      expect(result.certificate?.courseTitle).toBe(testCourse.title);
      expect(result.certificate?.recipientName).toBe(testUser.name);
    });

    it("should return invalid when certificate not found", async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const { verifyCertificate } = await import("../certificates");

      const result = await verifyCertificate("NOTFOUND12345");

      expect(result.valid).toBe(false);
      expect(result.certificate).toBeUndefined();
    });
  });

  describe("getUserCertificates", () => {
    it("should return empty array for unauthenticated user", async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const { getUserCertificates } = await import("../certificates");

      const result = await getUserCertificates();

      expect(result).toEqual([]);
    });
  });

  describe("getCertificate", () => {
    it("should return null for unauthenticated user", async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const { getCertificate } = await import("../certificates");

      const result = await getCertificate("test-cert-id");

      expect(result).toBeNull();
    });
  });

  describe("getCertificateByCourseId", () => {
    it("should return null for unauthenticated user", async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const { getCertificateByCourseId } = await import("../certificates");

      const result = await getCertificateByCourseId("test-course-id");

      expect(result).toBeNull();
    });
  });

  describe("generateCertificate", () => {
    it("should throw error when user not enrolled", async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const { generateCertificate } = await import("../certificates");

      await expect(generateCertificate("test-course-id")).rejects.toThrow(
        "You must be enrolled in this course"
      );
    });

    it("should throw error when course not completed", async () => {
      mockDb.limit.mockResolvedValueOnce([{ progress: 50 }]);

      const { generateCertificate } = await import("../certificates");

      await expect(generateCertificate("test-course-id")).rejects.toThrow(
        "You must complete the course before receiving a certificate"
      );
    });
  });
});
