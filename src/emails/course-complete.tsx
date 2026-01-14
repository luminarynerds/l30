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

interface CourseCompleteEmailProps {
  userName?: string;
  courseName?: string;
  lessonsCompleted?: number;
  timeSpent?: string;
  appUrl?: string;
}

export default function CourseCompleteEmail({
  userName = "there",
  courseName = "Your Course",
  lessonsCompleted = 10,
  timeSpent = "3 hours",
  appUrl = "https://liblearn.app",
}: CourseCompleteEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>You completed {courseName} - Great work!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>LibLearn</Heading>
          <Section style={celebrationContainer}>
            <Text style={celebration}>You did it!</Text>
          </Section>
          <Heading style={heading}>Course Completed</Heading>
          <Text style={paragraph}>Hi {userName},</Text>
          <Text style={paragraph}>
            Congratulations on completing <strong>{courseName}</strong>! Your
            commitment to learning is truly inspiring.
          </Text>
          <Section style={statsContainer}>
            <Section style={statBox}>
              <Text style={statNumber}>{lessonsCompleted}</Text>
              <Text style={statLabel}>Lessons</Text>
            </Section>
            <Section style={statBox}>
              <Text style={statNumber}>{timeSpent}</Text>
              <Text style={statLabel}>Time Spent</Text>
            </Section>
          </Section>
          <Text style={paragraph}>
            Your knowledge has grown, and you are now better equipped to apply
            what you have learned. Keep the momentum going!
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={`${appUrl}/courses`}>
              Find Your Next Course
            </Button>
          </Section>
          <Hr style={hr} />
          <Text style={footer}>
            <Link href={appUrl} style={link}>
              LibLearn
            </Link>{" "}
            - Learning made simple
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

const celebrationContainer = {
  textAlign: "center" as const,
  margin: "0 0 16px",
};

const celebration = {
  fontSize: "48px",
  margin: "0",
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

const statsContainer = {
  display: "flex",
  justifyContent: "center",
  gap: "24px",
  margin: "32px 0",
  textAlign: "center" as const,
};

const statBox = {
  display: "inline-block",
  padding: "16px 32px",
  backgroundColor: "#f3f4f6",
  borderRadius: "8px",
  margin: "0 8px",
};

const statNumber = {
  color: "#1e40af",
  fontSize: "24px",
  fontWeight: "700" as const,
  margin: "0",
};

const statLabel = {
  color: "#6b7280",
  fontSize: "14px",
  margin: "4px 0 0",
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

const hr = {
  borderColor: "#e5e7eb",
  margin: "32px 0",
};

const footer = {
  color: "#6b7280",
  fontSize: "14px",
  textAlign: "center" as const,
};

const link = {
  color: "#1e40af",
  textDecoration: "none",
};
