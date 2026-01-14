import { getCertificate } from "@/app/actions/certificates";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Award, Download, Share2, ExternalLink, Calendar, CheckCircle } from "lucide-react";
import Link from "next/link";
import { CertificateDownloadButton } from "./certificate-download-button";

interface CertificatePageProps {
  params: Promise<{ id: string }>;
}

export default async function CertificatePage({ params }: CertificatePageProps) {
  const { id } = await params;
  const certificate = await getCertificate(id);

  if (!certificate) {
    notFound();
  }

  const verifyUrl = `/verify/${certificate.verificationCode}`;
  const fullVerifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || ""}${verifyUrl}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/certificates">
          <Button variant="ghost" size="sm">
            Back to Certificates
          </Button>
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-8 text-center">
          <div className="mx-auto w-fit rounded-full bg-primary/10 p-4 mb-4">
            <Award className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Certificate of Completion</h1>
          <p className="text-muted-foreground">Awarded to</p>
          <p className="text-2xl font-semibold mt-1">
            {certificate.user.name || certificate.user.email}
          </p>
        </div>

        <CardContent className="p-8 space-y-6">
          <div className="text-center">
            <p className="text-muted-foreground mb-2">
              For successfully completing the course
            </p>
            <h2 className="text-xl font-bold text-primary">
              {certificate.course.title}
            </h2>
          </div>

          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              Issued on{" "}
              {certificate.issuedAt
                ? new Date(certificate.issuedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "N/A"}
            </span>
          </div>

          <div className="border rounded-lg p-4 bg-muted/50">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="font-medium">Verification</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <code className="bg-background px-3 py-2 rounded text-sm flex-1 font-mono">
                {certificate.verificationCode}
              </code>
              <Link href={verifyUrl} target="_blank">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Verify
                </Button>
              </Link>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Share this code or link to verify the authenticity of this certificate.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <CertificateDownloadButton
              certificateId={certificate.id}
              recipientName={certificate.user.name || certificate.user.email}
              courseTitle={certificate.course.title}
              completionDate={certificate.issuedAt ? new Date(certificate.issuedAt) : new Date()}
              verificationCode={certificate.verificationCode || ""}
            />
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.share) {
                  navigator.share({
                    title: `Certificate: ${certificate.course.title}`,
                    text: `I earned a certificate for completing ${certificate.course.title}!`,
                    url: fullVerifyUrl,
                  });
                }
              }}
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share Certificate
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
