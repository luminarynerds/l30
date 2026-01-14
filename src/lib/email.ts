import { Resend } from "resend";
import { render } from "@react-email/components";
import type { ReactElement } from "react";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = "LibLearn <noreply@liblearn.app>";

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  template: ReactElement;
}

export async function sendEmail({ to, subject, template }: SendEmailOptions) {
  const html = await render(template);

  if (!resend) {
    console.log("=== DEV EMAIL ===");
    console.log(`To: ${Array.isArray(to) ? to.join(", ") : to}`);
    console.log(`Subject: ${subject}`);
    console.log("HTML:", html.substring(0, 500) + "...");
    console.log("=================");
    return { success: true, messageId: "dev-mode" };
  }

  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Failed to send email:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return { success: true, messageId: data?.id };
}

export async function sendWelcomeEmail(to: string, userName: string) {
  const { default: WelcomeEmail } = await import("@/emails/welcome");
  return sendEmail({
    to,
    subject: "Welcome to LibLearn!",
    template: WelcomeEmail({ userName, appUrl: process.env.NEXT_PUBLIC_APP_URL }),
  });
}

export async function sendCertificateEmail(
  to: string,
  userName: string,
  courseName: string,
  certificateUrl: string
) {
  const { default: CertificateEmail } = await import("@/emails/certificate");
  return sendEmail({
    to,
    subject: `Your certificate for ${courseName} is ready!`,
    template: CertificateEmail({
      userName,
      courseName,
      certificateUrl,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
    }),
  });
}

export async function sendCourseCompleteEmail(
  to: string,
  userName: string,
  courseName: string,
  lessonsCompleted: number,
  timeSpent: string
) {
  const { default: CourseCompleteEmail } = await import(
    "@/emails/course-complete"
  );
  return sendEmail({
    to,
    subject: `Congratulations! You completed ${courseName}`,
    template: CourseCompleteEmail({
      userName,
      courseName,
      lessonsCompleted,
      timeSpent,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
    }),
  });
}

export async function sendReminderEmail(
  to: string,
  userName: string,
  courseName: string,
  progress: number,
  lastLesson: string,
  courseUrl: string
) {
  const { default: ReminderEmail } = await import("@/emails/reminder");
  return sendEmail({
    to,
    subject: `Continue your progress in ${courseName}`,
    template: ReminderEmail({
      userName,
      courseName,
      progress,
      lastLesson,
      courseUrl,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
    }),
  });
}
