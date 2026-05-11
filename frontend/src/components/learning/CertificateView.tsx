/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import { learningAPI } from '@/api/learning-api';
import { useBranding } from '@/contexts/BrandingContext';

interface CertificateResponse {
  certificate_url: string;
  certificate_number: string;
  issued_at: string;
  course_title: string;
  course_id: number;
}
import { Download, Share2, Eye, Copy, CheckCircle, Printer } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts';
import { API_BASE } from '@/api/types'
import { getAccessToken } from '@/utils/tokenStore'
import { useTranslation} from '@/i18n'

interface CertificateViewProps {
  courseId: number;
  userName: string;
}


const configuredApiBaseUrl = import.meta.env.VITE_PUBLIC_API_BASE_URL || import.meta.env.VITE_API_BASE || `${API_BASE}`;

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
  const branding = useBranding()
  const { t } = useTranslation()
  const [certificate, setCertificate] = useState<CertificateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadCertificate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const loadCertificate = async () => {
    setLoading(true);
    try {
      const certificates = await learningAPI.getCertificates();
      const cert = certificates.find((c: CertificateResponse) => c.course_id === courseId);
      if (cert) {
        setCertificate(cert);
      }
    } catch {
      // Certificate might not exist yet
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const apiBase = import.meta.env.VITE_API_BASE || '/api/v1';
      const token = getAccessToken();
      const res = await fetch(`${apiBase}/learning/courses/${courseId}/certificate/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to download certificate');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${certificate?.certificate_number || courseId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(t('components.learning.certificateView.yourCertificatePdfIsDownloading'));
    } catch {
      handlePrintFallback();
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintFallback = () => {
    if (!certificate) {
      toast.error(t('toast.learning.failedToDownloadCertificate'));
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error(t('toast.learning.failedToDownloadCertificate'));
      return;
    }
    const completionDate = new Date(certificate.issued_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    printWindow.document.write(`
      <html>
      <head><title>Certificate - ${certificate.course_title}</title>
      <style>
        body { font-family: Georgia, serif; text-align: center; padding: 60px; margin: 0; }
        .cert-border { border: 3px double #333; padding: 40px; max-width: 700px; margin: 0 auto; }
        h1 { font-size: 28px; margin-bottom: 20px; }
        .name { font-size: 24px; font-weight: bold; margin: 20px 0; }
        .course { font-size: 18px; margin: 10px 0; }
        .date { font-size: 14px; color: #666; margin-top: 30px; }
        .cert-number { font-size: 12px; color: #999; margin-top: 10px; }
        @media print { body { padding: 40px; } }
      </style></head>
      <body onload="window.print()">
      <div class="cert-border">
        <h1>Certificate of Completion</h1>
        <p class="name">${userName}</p>
        <p class="course">has successfully completed</p>
        <p class="course"><strong>${certificate.course_title}</strong></p>
        <p class="date">Completed on ${completionDate}</p>
        <p class="cert-number">Certificate #${certificate.certificate_number}</p>
      </div>
      </body></html>
    `);
    printWindow.document.close();
  };

  const handleCopyNumber = () => {
    if (certificate) {
      navigator.clipboard.writeText(certificate.certificate_number);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    }
  };

  const handleShare = (platform: 'bluesky' | 'mastodon') => {
    if (!certificate) return;

    const verifyUrl = `${getPublicApiBaseUrl()}/learning/certificates/${certificate.certificate_number}/verify`;
    const text = `I just completed the ${certificate.course_title} course on ${branding.library_short_name} Learning Center!`;

    const urls: Record<string, string> = {
      bluesky: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text}\n${verifyUrl}`)}`,
      mastodon: `https://mastodon.social/share?text=${encodeURIComponent(`${text}\n${verifyUrl}`)}`,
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
      <Alert className="bg-status-warning-50 dark:bg-status-warning-900/20 border-status-warning-200 dark:border-status-warning-800">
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
      <Card className="border-2 border-status-success-200 dark:border-status-success-800 bg-status-success-50 dark:bg-status-success-900/20">
        <CardHeader>
          <CardTitle className="text-center text-status-success-900 dark:text-status-success-300">Certificate Earned!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Certificate Preview */}
          <div className="bg-lsc-white dark:bg-earth-800 border-2 border-lsc-border dark:border-earth-700 p-8 rounded-lg text-center space-y-4 shadow-sm">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Certificate of Completion</p>
            <h2 className="text-2xl font-serif font-bold text-earth-900 dark:text-lsc-rose-light">{userName}</h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">has successfully completed</p>
            <p className="text-xl font-semibold text-earth-900 dark:text-lsc-rose-light">{certificate.course_title}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Issued: {issuedDate}</p>
            <div className="pt-4 border-t dark:border-earth-700">
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Certificate ID: {certificate.certificate_number}</p>
            </div>
          </div>

          {/* Certificate Details */}
          <div className="bg-earth-50 dark:bg-earth-800/20 p-4 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Certificate Number</p>
                <p className="font-mono font-semibold text-sm">{certificate.certificate_number}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyNumber}
              >
                {copied ? (
                  <CheckCircle className="w-4 h-4 text-status-success-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Issued Date</p>
              <p className="font-semibold text-sm">{issuedDate}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleDownload}
              disabled={downloading}
              className="w-full bg-status-success-600 hover:bg-status-success-700"
            >
              <Download className="w-4 h-4 mr-2" />
              {downloading ? 'Downloading...' : 'Download as PDF'}
            </Button>

            <Button
              onClick={handlePrintFallback}
              variant="outline"
              className="w-full"
            >
              <Printer className="w-4 h-4 mr-2" />
              Print Certificate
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
                <div className="absolute top-full left-0 right-0 mt-2 bg-lsc-white dark:bg-earth-800 border dark:border-earth-700 rounded-lg shadow-lg p-2 z-10">
                  <button
                    onClick={() => handleShare('bluesky')}
                    className="w-full px-4 py-2 text-left hover:bg-earth-100 dark:hover:bg-earth-700 rounded text-sm"
                  >
                    Share on Bluesky
                  </button>
                  <button
                    onClick={() => handleShare('mastodon')}
                    className="w-full px-4 py-2 text-left hover:bg-earth-100 dark:hover:bg-earth-700 rounded text-sm"
                  >
                    Share on Mastodon
                  </button>
                </div>
              )}
            </div>

            <Button variant="outline" className="w-full">
              <Eye className="w-4 h-4 mr-2" />
              View in Full Screen
            </Button>
          </div>

          <Alert className="bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700">
            <AlertDescription className="text-sm text-earth-900 dark:text-lsc-rose-light">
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
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            This certificate can be verified using the certificate number below:
          </p>
          <p className="font-mono bg-earth-100 dark:bg-earth-700 p-2 rounded text-center font-semibold">
            {certificate.certificate_number}
          </p>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
            Certificate verification link: <br />
            {`${getPublicApiBaseUrl()}/learning/certificates/${certificate.certificate_number}/verify`}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
