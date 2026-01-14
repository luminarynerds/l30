import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
  Svg,
  Path,
  Rect,
  G,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    backgroundColor: "#FFFFFF",
    padding: 40,
  },
  border: {
    position: "absolute",
    top: 20,
    left: 20,
    right: 20,
    bottom: 20,
    borderWidth: 3,
    borderColor: "#1e40af",
    borderStyle: "solid",
  },
  innerBorder: {
    position: "absolute",
    top: 28,
    left: 28,
    right: 28,
    bottom: 28,
    borderWidth: 1,
    borderColor: "#3b82f6",
    borderStyle: "solid",
  },
  header: {
    marginTop: 40,
    alignItems: "center",
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    marginBottom: 20,
  },
  certificateTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#1e40af",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 30,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  content: {
    alignItems: "center",
    marginTop: 20,
  },
  presentedTo: {
    fontSize: 12,
    color: "#6b7280",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  recipientName: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 30,
    textAlign: "center",
  },
  completionText: {
    fontSize: 12,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e40af",
    marginBottom: 40,
    textAlign: "center",
    maxWidth: 400,
  },
  footer: {
    marginTop: "auto",
    alignItems: "center",
    paddingBottom: 40,
  },
  dateText: {
    fontSize: 12,
    color: "#6b7280",
    marginBottom: 20,
  },
  verificationSection: {
    alignItems: "center",
    marginTop: 20,
  },
  verificationLabel: {
    fontSize: 8,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  verificationCode: {
    fontSize: 12,
    color: "#374151",
    fontFamily: "Courier",
    letterSpacing: 2,
    marginBottom: 8,
  },
  verificationUrl: {
    fontSize: 8,
    color: "#6b7280",
  },
  qrCodeContainer: {
    marginTop: 15,
    alignItems: "center",
  },
  decorativeLine: {
    width: 100,
    height: 2,
    backgroundColor: "#3b82f6",
    marginVertical: 15,
  },
});

interface CertificateData {
  recipientName: string;
  courseTitle: string;
  completionDate: Date;
  verificationCode: string;
  verificationUrl: string;
}

function generateQRCodeSVG(url: string): React.ReactElement {
  // Simplified QR code visualization - creates a decorative pattern
  // For production, you would integrate a proper QR library
  const size = 60;
  const modules = 7;
  const moduleSize = size / modules;

  const pattern = [
    [1, 1, 1, 0, 1, 1, 1],
    [1, 0, 1, 0, 1, 0, 1],
    [1, 1, 1, 0, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 0, 1, 1, 1],
    [1, 0, 1, 0, 1, 0, 1],
    [1, 1, 1, 0, 1, 1, 1],
  ];

  const rects: React.ReactElement[] = [];
  pattern.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell === 1) {
        rects.push(
          React.createElement(Rect, {
            key: `${x}-${y}`,
            x: x * moduleSize,
            y: y * moduleSize,
            width: moduleSize - 1,
            height: moduleSize - 1,
            fill: "#1e40af",
          })
        );
      }
    });
  });

  return React.createElement(
    Svg,
    { width: size, height: size, viewBox: `0 0 ${size} ${size}` },
    React.createElement(
      G,
      null,
      ...rects
    )
  );
}

function LogoPlaceholder(): React.ReactElement {
  return React.createElement(
    Svg,
    { width: 80, height: 80, viewBox: "0 0 80 80" },
    React.createElement(
      G,
      null,
      React.createElement(Path, {
        d: "M40 10 L70 25 L70 55 L40 70 L10 55 L10 25 Z",
        fill: "#1e40af",
      }),
      React.createElement(Path, {
        d: "M40 20 L55 30 L55 50 L40 60 L25 50 L25 30 Z",
        fill: "#3b82f6",
      }),
      React.createElement(Path, {
        d: "M40 30 L47 35 L47 45 L40 50 L33 45 L33 35 Z",
        fill: "#FFFFFF",
      })
    )
  );
}

function CertificateDocument({ data }: { data: CertificateData }): React.ReactElement {
  const formattedDate = data.completionDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: "A4", orientation: "landscape", style: styles.page },
      React.createElement(View, { style: styles.border }),
      React.createElement(View, { style: styles.innerBorder }),
      React.createElement(
        View,
        { style: styles.header },
        React.createElement(
          View,
          { style: styles.logoPlaceholder },
          React.createElement(LogoPlaceholder, null)
        ),
        React.createElement(Text, { style: styles.certificateTitle }, "Certificate"),
        React.createElement(Text, { style: styles.subtitle }, "of Completion")
      ),
      React.createElement(
        View,
        { style: styles.content },
        React.createElement(Text, { style: styles.presentedTo }, "This is to certify that"),
        React.createElement(Text, { style: styles.recipientName }, data.recipientName),
        React.createElement(View, { style: styles.decorativeLine }),
        React.createElement(Text, { style: styles.completionText }, "has successfully completed the course"),
        React.createElement(Text, { style: styles.courseTitle }, data.courseTitle)
      ),
      React.createElement(
        View,
        { style: styles.footer },
        React.createElement(Text, { style: styles.dateText }, `Issued on ${formattedDate}`),
        React.createElement(
          View,
          { style: styles.verificationSection },
          React.createElement(Text, { style: styles.verificationLabel }, "Verification Code"),
          React.createElement(Text, { style: styles.verificationCode }, data.verificationCode),
          React.createElement(
            View,
            { style: styles.qrCodeContainer },
            generateQRCodeSVG(data.verificationUrl)
          ),
          React.createElement(Text, { style: styles.verificationUrl }, data.verificationUrl)
        )
      )
    )
  );
}

export async function generateCertificatePDF(data: CertificateData): Promise<Blob> {
  const doc = React.createElement(CertificateDocument, { data });
  // @ts-expect-error - react-pdf types are overly strict, runtime works fine
  const blob = await pdf(doc).toBlob();
  return blob;
}

export async function generateCertificateBase64(data: CertificateData): Promise<string> {
  const blob = await generateCertificatePDF(data);
  const arrayBuffer = await blob.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  return buffer.toString("base64");
}

export type { CertificateData };
