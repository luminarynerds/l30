import { verifyCertificate } from "@/app/actions/certificates";
import { CheckCircle, XCircle, Award, Calendar } from "lucide-react";

interface VerifyPageProps {
  params: Promise<{ code: string }>;
}

export default async function VerifyPage({ params }: VerifyPageProps) {
  const { code } = await params;
  const result = await verifyCertificate(code);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl overflow-hidden">
          {result.valid && result.certificate ? (
            <>
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center text-white">
                <div className="mx-auto w-fit rounded-full bg-white/20 p-4 mb-4">
                  <CheckCircle className="h-12 w-12" />
                </div>
                <h1 className="text-2xl font-bold">Certificate Verified</h1>
                <p className="mt-2 text-white/80">
                  This certificate is authentic and valid
                </p>
              </div>

              <div className="p-8 space-y-6">
                <div className="text-center">
                  <div className="mx-auto w-fit rounded-full bg-primary/10 p-3 mb-3">
                    <Award className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="text-sm text-muted-foreground uppercase tracking-wide">
                    Certificate of Completion
                  </h2>
                </div>

                <div className="space-y-4">
                  <div className="border-b pb-4">
                    <p className="text-sm text-muted-foreground">Awarded to</p>
                    <p className="text-xl font-semibold">
                      {result.certificate.recipientName}
                    </p>
                  </div>

                  <div className="border-b pb-4">
                    <p className="text-sm text-muted-foreground">For completing</p>
                    <p className="text-lg font-medium text-primary">
                      {result.certificate.courseTitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Issued on{" "}
                      {result.certificate.issuedAt
                        ? new Date(result.certificate.issuedAt).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            }
                          )
                        : "N/A"}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                    Verification Code
                  </p>
                  <code className="text-sm font-mono font-medium">
                    {result.certificate.verificationCode}
                  </code>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="bg-gradient-to-r from-red-500 to-rose-600 p-8 text-center text-white">
                <div className="mx-auto w-fit rounded-full bg-white/20 p-4 mb-4">
                  <XCircle className="h-12 w-12" />
                </div>
                <h1 className="text-2xl font-bold">Invalid Certificate</h1>
                <p className="mt-2 text-white/80">
                  This verification code is not valid
                </p>
              </div>

              <div className="p-8 text-center">
                <p className="text-muted-foreground">
                  The verification code <code className="font-mono bg-muted px-2 py-1 rounded">{code}</code> does not match any certificate in our records.
                </p>
                <p className="mt-4 text-sm text-muted-foreground">
                  Please check the code and try again, or contact the certificate holder for the correct verification code.
                </p>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Powered by LibLearn Certificate Verification
        </p>
      </div>
    </div>
  );
}
