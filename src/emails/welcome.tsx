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

interface WelcomeEmailProps {
  userName?: string;
  appUrl?: string;
}

export default function WelcomeEmail({
  userName = "there",
  appUrl = "https://liblearn.app",
}: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to LibLearn - Start your learning journey</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>LibLearn</Heading>
          <Heading style={heading}>Welcome to LibLearn!</Heading>
          <Text style={paragraph}>Hi {userName},</Text>
          <Text style={paragraph}>
            We are excited to have you join LibLearn. You now have access to our
            library of courses designed to help you learn new skills at your own
            pace.
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={`${appUrl}/courses`}>
              Browse Courses
            </Button>
          </Section>
          <Text style={paragraph}>Here is what you can do next:</Text>
          <Text style={listItem}>
            <strong>Explore courses</strong> - Find topics that interest you
          </Text>
          <Text style={listItem}>
            <strong>Track your progress</strong> - Pick up where you left off
          </Text>
          <Text style={listItem}>
            <strong>Earn certificates</strong> - Complete courses to showcase
            your achievements
          </Text>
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

const listItem = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "8px 0",
  paddingLeft: "16px",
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
