import { translations, type Language } from '@/lib/translations';
import QRCodeLib from 'qrcode';
import { useEffect, useRef } from 'react';

interface QRCodeProps {
  value: string;
  size?: number;
  language?: Language;
  className?: string;
  showLabel?: boolean;
}

export function QRCode({
  value,
  size = 200,
  language = 'en',
  className = '',
  showLabel = false,
}: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t = translations[language];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Generate QR code using qrcode library
    QRCodeLib.toCanvas(canvas, value, {
      width: size,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    }).catch((error) => {
      console.error('Error generating QR code:', error);
    });
  }, [value, size]);

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {showLabel && <p className="text-sm font-medium text-gray-700">{t.scanQrCode}</p>}
      <canvas
        ref={canvasRef}
        className="border border-gray-200 rounded"
        aria-label={`QR code for ${value}`}
      />
      <p className="text-xs text-gray-500 font-mono max-w-full break-all px-2">{value}</p>
    </div>
  );
}
