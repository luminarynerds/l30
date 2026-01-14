"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import type { CertificateData } from "@/lib/certificate-generator";

interface CertificateDownloadButtonProps {
  certificateId: string;
  recipientName: string;
  courseTitle: string;
  completionDate: Date;
  verificationCode: string;
}

export function CertificateDownloadButton({
  recipientName,
  courseTitle,
  completionDate,
  verificationCode,
}: CertificateDownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDownload = async () => {
    setIsLoading(true);
    try {
      const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
      const verificationUrl = `${baseUrl}/verify/${verificationCode}`;

      const data: CertificateData = {
        recipientName,
        courseTitle,
        completionDate,
        verificationCode,
        verificationUrl,
      };

      const { generateCertificatePDF } = await import("@/lib/certificate-generator");
      const blob = await generateCertificatePDF(data);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `certificate-${courseTitle.toLowerCase().replace(/\s+/g, "-")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button onClick={handleDownload} disabled={isLoading} className="flex-1">
      {isLoading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Download className="h-4 w-4 mr-2" />
      )}
      Download PDF
    </Button>
  );
}
