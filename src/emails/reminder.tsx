import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface ReminderEmailProps {
  userName?: string;
  courseName?: string;
  progress?: number;
  lastLesson?: string;
  appUrl?: string;
  courseUrl?: string;
}

export default function ReminderEmail({
  userName = "there",
  courseName = "Your Course",
  progress = 45,
  lastLesson = "Getting Started",
  appUrl = "https://liblearn.app",
  courseUrl = "https://liblearn.app/courses/abc123",
}: ReminderEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Continue your progress in {courseName}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>LibLearn</Heading>
          <Heading style={heading}>Ready to continue learning?</Heading>
          <Text style={paragraph}>Hi {userName},</Text>
          <Text style={paragraph}>
            You are making great progress in <strong>{courseName}</strong>!
            Do not let your momentum slip away.
          </Text>
          <Section style={progressContainer}>
            <Text style={progressLabel}>Your progress</Text>
            <Section style={progressBarOuter}>
              <Section
                style={{
                  ...progressBarInner,
                  width: `${progress}%`,
                }}
              />
            </Section>
            <Text style={progressText}>{progress}% complete</Text>
          </Section>
          <Text style={paragraph}>
            You left off at: <strong>{lastLesson}</strong>
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={courseUrl}>
              Continue Learning
            </Button>
          </Section>
          <Text style={tipText}>
            Tip: Even 10 minutes of learning a day can lead to significant
            progress over time.
          </Text>
          <Hr style={hr} />
          <Text style={footer}>
            <Link href={appUrl} style={link}>
              LibLearn
            </Link>{" "}
            - Learning made simple
          </Text>
          <Text style={unsubscribe}>
            <Link href={`${appUrl}/settings/notifications`} style={link}>
              Manage email preferences
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "560px",
  borderRadius: "8px",
};

const logo = {
  color: "#1e40af",
  fontSize: "24px",
  fontWeight: "700" as const,
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const heading = {
  color: "#1f2937",
  fontSize: "24px",
  fontWeight: "600" as const,
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const paragraph = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "16px 0",
};

const progressContainer = {
  margin: "32px 0",
  padding: "24px",
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
};

const progressLabel = {
  color: "#374151",
  fontSize: "14px",
  fontWeight: "600" as const,
  margin: "0 0 12px",
};

const progressBarOuter = {
  backgroundColor: "#e5e7eb",
  borderRadius: "9999px",
  height: "8px",
  overflow: "hidden" as const,
};

const progressBarInner = {
  backgroundColor: "#1e40af",
  height: "8px",
  borderRadius: "9999px",
};

const progressText = {
  color: "#1e40af",
  fontSize: "14px",
  fontWeight: "600" as const,
  margin: "12px 0 0",
  textAlign: "right" as const,
};

const buttonContainer = {
  textAlign: "center" as const,
  margin: "32px 0",
};

const button = {
  backgroundColor: "#1e40af",
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  padding: "12px 24px",
  display: "inline-block",
};

const tipText = {
  color: "#6b7280",
  fontSize: "14px",
  fontStyle: "italic" as const,
  textAlign: "center" as const,
  margin: "16px 0",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "32px 0",
};

const footer = {
  color: "#6b7280",
  fontSize: "14px",
  textAlign: "center" as const,
};

const unsubscribe = {
  color: "#9ca3af",
  fontSize: "12px",
  textAlign: "center" as const,
  marginTop: "8px",
};

const link = {
  color: "#1e40af",
  textDecoration: "none",
};
