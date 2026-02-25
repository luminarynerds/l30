import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
import { learningApi, CertificateResponse } from '@/api/learning-api';
import { Download, Share2, Eye, Copy, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts';

interface CertificateViewProps {
  courseId: number;
  userName: string;
}


const configuredApiBaseUrl = import.meta.env.VITE_PUBLIC_API_BASE_URL || import.meta.env.VITE_API_BASE || '/api/v1';

const getPublicApiBaseUrl = (): string => {
  if (configuredApiBaseUrl.startsWith('http://') || configuredApiBaseUrl.startsWith('https://')) {
    return configuredApiBaseUrl.replace(/\/$/, '');
  }

  const normalizedApiPath = configuredApiBaseUrl.startsWith('/')
    ? configuredApiBaseUrl
    : `/${configuredApiBaseUrl}`;

  return `${window.location.origin}${normalizedApiPath}`.replace(/\/$/, '');
};

export const CertificateView: React.FC<CertificateViewProps> = ({ courseId, userName }) => {
  const [certificate, setCertificate] = useState<CertificateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadCertificate();
  }, [courseId]);

  const loadCertificate = async () => {
    setLoading(true);
    try {
      const certificates = await learningApi.listCertificates();
      const cert = certificates.find((c) => c.course_id === courseId);
      if (cert) {
        setCertificate(cert);
      }
    } catch (error: any) {
      // Certificate might not exist yet
      console.log('Certificate not yet issued');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await learningApi.downloadCertificatePDF(courseId);
      toast.success('Your certificate PDF is downloading');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to download certificate');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyNumber = () => {
    if (certificate) {
      navigator.clipboard.writeText(certificate.certificate_number);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    }
  };

  const handleShare = (platform: 'twitter' | 'linkedin' | 'facebook') => {
    if (!certificate) return;

    const verifyUrl = `${getPublicApiBaseUrl()}/learning/certificates/${certificate.certificate_number}/verify`;
    const text = `I just completed the ${certificate.course_title} course on Little Schitt Creek Library Learning Center!`;

    const urls: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(verifyUrl)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verifyUrl)}`,
    };

    window.open(urls[platform], '_blank', 'width=600,height=400');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p>Loading certificate...</p>
        </CardContent>
      </Card>
    );
  }

  if (!certificate) {
    return (
      <Alert className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
        <AlertDescription>
          Certificate not yet issued. Complete all lessons in the course to earn your certificate.
        </AlertDescription>
      </Alert>
    );
  }

  const issuedDate = new Date(certificate.issued_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="space-y-6">
      <Card className="border-2 border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
        <CardHeader>
          <CardTitle className="text-center text-green-900 dark:text-green-300">Certificate Earned!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Certificate Preview */}
          <div className="bg-white dark:bg-earth-800 border-2 border-earth-200 dark:border-earth-700 p-8 rounded-lg text-center space-y-4 shadow-sm">
            <p className="text-sm text-earth-600 dark:text-earth-400">Certificate of Completion</p>
            <h2 className="text-3xl font-bold text-blue-900 dark:text-blue-300">{userName}</h2>
            <p className="text-earth-700 dark:text-earth-200">has successfully completed</p>
            <p className="text-xl font-semibold text-blue-900 dark:text-blue-300">{certificate.course_title}</p>
            <p className="text-sm text-earth-600 dark:text-earth-400">Issued: {issuedDate}</p>
            <div className="pt-4 border-t dark:border-earth-700">
              <p className="text-xs text-earth-600 dark:text-earth-400">Certificate ID: {certificate.certificate_number}</p>
            </div>
          </div>

          {/* Certificate Details */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-earth-600 dark:text-earth-400">Certificate Number</p>
                <p className="font-mono font-semibold text-sm">{certificate.certificate_number}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyNumber}
              >
                {copied ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
            </div>
            <div>
              <p className="text-sm text-earth-600 dark:text-earth-400">Issued Date</p>
              <p className="font-semibold text-sm">{issuedDate}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleDownload}
              disabled={downloading}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <Download className="w-4 h-4 mr-2" />
              {downloading ? 'Downloading...' : 'Download as PDF'}
            </Button>

            <div className="relative">
              <Button
                onClick={() => setShowShareOptions(!showShareOptions)}
                variant="outline"
                className="w-full"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Certificate
              </Button>

              {showShareOptions && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-earth-800 border dark:border-earth-700 rounded-lg shadow-lg p-2 z-10">
                  <button
                    onClick={() => handleShare('twitter')}
                    className="w-full px-4 py-2 text-left hover:bg-earth-100 dark:hover:bg-earth-700 rounded text-sm"
                  >
                    Share on X (Twitter)
                  </button>
                  <button
                    onClick={() => handleShare('linkedin')}
                    className="w-full px-4 py-2 text-left hover:bg-earth-100 dark:hover:bg-earth-700 rounded text-sm"
                  >
                    Share on LinkedIn
                  </button>
                  <button
                    onClick={() => handleShare('facebook')}
                    className="w-full px-4 py-2 text-left hover:bg-earth-100 dark:hover:bg-earth-700 rounded text-sm"
                  >
                    Share on Facebook
                  </button>
                </div>
              )}
            </div>

            <Button variant="outline" className="w-full">
              <Eye className="w-4 h-4 mr-2" />
              View in Full Screen
            </Button>
          </div>

          <Alert className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <AlertDescription className="text-sm text-blue-900 dark:text-blue-300">
              This certificate verifies your completion of the course. Keep it for your records and share it with others to showcase your learning achievement.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Verification Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Verify Certificate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-earth-600 dark:text-earth-400">
            This certificate can be verified using the certificate number below:
          </p>
          <p className="font-mono bg-earth-100 dark:bg-earth-700 p-2 rounded text-center font-semibold">
            {certificate.certificate_number}
          </p>
          <p className="text-earth-600 dark:text-earth-400 text-xs">
            Certificate verification link: <br />
            {`${getPublicApiBaseUrl()}/learning/certificates/${certificate.certificate_number}/verify`}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
