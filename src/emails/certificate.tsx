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

interface CertificateEmailProps {
  userName?: string;
  courseName?: string;
  certificateUrl?: string;
  appUrl?: string;
}

export default function CertificateEmail({
  userName = "there",
  courseName = "Your Course",
  certificateUrl = "https://liblearn.app/certificates/abc123",
  appUrl = "https://liblearn.app",
}: CertificateEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Your certificate for {courseName} is ready!
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>LibLearn</Heading>
          <Section style={badgeContainer}>
            <Text style={badge}>Certificate Earned</Text>
          </Section>
          <Heading style={heading}>Congratulations, {userName}!</Heading>
          <Text style={paragraph}>
            You have earned a certificate for completing{" "}
            <strong>{courseName}</strong>. This is a great achievement and a
            testament to your dedication to learning.
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={certificateUrl}>
              View Certificate
            </Button>
          </Section>
          <Text style={paragraph}>
            You can download your certificate, share it on LinkedIn, or add it
            to your portfolio. Your certificate will always be available in
            your LibLearn account.
          </Text>
          <Hr style={hr} />
          <Text style={paragraph}>
            Ready for your next challenge?
          </Text>
          <Section style={buttonContainer}>
            <Button style={secondaryButton} href={`${appUrl}/courses`}>
              Explore More Courses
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

const badgeContainer = {
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const badge = {
  backgroundColor: "#fef3c7",
  color: "#92400e",
  fontSize: "14px",
  fontWeight: "600" as const,
  padding: "8px 16px",
  borderRadius: "9999px",
  display: "inline-block",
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

const secondaryButton = {
  backgroundColor: "#ffffff",
  border: "2px solid #1e40af",
  borderRadius: "6px",
  color: "#1e40af",
  fontSize: "16px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  padding: "10px 22px",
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
