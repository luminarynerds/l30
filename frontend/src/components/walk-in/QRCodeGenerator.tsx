import { useRef } from 'react';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import { Download, Copy } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface QRCodeGeneratorProps {
  reservationId: number;
  roomName: string;
}

/**
 * QR code generator for instant walk-in room booking
 * Can be scanned to check in or bookmarked for later
 */
export default function QRCodeGenerator({ reservationId, roomName }: QRCodeGeneratorProps) {
  const { t } = useTranslation()
  const qrRef = useRef<HTMLDivElement>(null);

  const qrValue = `${window.location.origin}/walk-in/booking/${reservationId}`;

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas') as HTMLCanvasElement;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `${roomName}-booking-${reservationId}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(qrValue);
    alert('Booking link copied to clipboard!');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-center p-6 bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg">
        <div ref={qrRef}>
          <QRCode
            value={qrValue}
            size={256}
            level="H"
            includeMargin={true}
            renderAs="canvas"
          />
        </div>
      </div>

      <div className="text-center text-sm text-earth-600 dark:text-earth-300">
        <p className="mb-2">{t('components.walkIn.qRCodeGenerator.scanWithPhoneCameraOr')}</p>
        <p className="text-xs text-earth-600 dark:text-earth-300">Reservation ID: {reservationId}</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={downloadQR}
          className="flex-1 flex items-center justify-center gap-2 bg-earth-100 dark:bg-earth-800/30 hover:bg-earth-200 text-lsc-orange dark:text-lsc-orange-light font-medium py-2 px-4 rounded-lg transition"
        >
          <Download className="w-4 h-4" />
          Download
        </button>
        <button
          onClick={copyToClipboard}
          className="flex-1 flex items-center justify-center gap-2 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 text-earth-700 dark:text-earth-200 font-medium py-2 px-4 rounded-lg transition"
        >
          <Copy className="w-4 h-4" />
          Copy Link
        </button>
      </div>
    </div>
  );
}
