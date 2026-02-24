import React, { useRef } from 'react';
import QRCode from 'qrcode.react';
import { Download, Copy } from 'lucide-react';

interface QRCodeGeneratorProps {
  reservationId: number;
  roomName: string;
}

/**
 * QR code generator for instant walk-in room booking
 * Can be scanned to check in or bookmarked for later
 */
export default function QRCodeGenerator({ reservationId, roomName }: QRCodeGeneratorProps) {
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
      <div className="flex justify-center p-6 bg-white border border-earth-200 rounded-lg">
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

      <div className="text-center text-sm text-earth-600">
        <p className="mb-2">Scan with phone camera or show at entrance</p>
        <p className="text-xs text-earth-600">Reservation ID: {reservationId}</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={downloadQR}
          className="flex-1 flex items-center justify-center gap-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium py-2 px-4 rounded-lg transition"
        >
          <Download className="w-4 h-4" />
          Download
        </button>
        <button
          onClick={copyToClipboard}
          className="flex-1 flex items-center justify-center gap-2 bg-earth-100 hover:bg-earth-200 text-earth-700 font-medium py-2 px-4 rounded-lg transition"
        >
          <Copy className="w-4 h-4" />
          Copy Link
        </button>
      </div>
    </div>
  );
}
