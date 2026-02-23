'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { parseOrderQR } from '@/lib/utils/qrcode-utils';

interface QRScannerProps {
  onScan: (data: { order_id: string; order_number: string }) => void;
  onClose: () => void;
  className?: string;
}

export default function QRScanner({ onScan, onClose, className }: QRScannerProps) {
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScan);
  const containerId = 'qr-scanner-container';

  onScanRef.current = onScan;

  useEffect(() => {
    const scanner = new Html5Qrcode(containerId);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          const parsed = parseOrderQR(decodedText);
          if (parsed) {
            scanner.stop().catch(console.error);
            onScanRef.current(parsed);
          }
        },
        () => {
          // Ignore scan failures (no QR found in frame)
        }
      )
      .then(() => setIsStarting(false))
      .catch((err) => {
        setIsStarting(false);
        if (String(err).includes('Permission')) {
          setError('Izin kamera diperlukan untuk memindai QR code');
        } else {
          setError('Gagal memulai kamera. Pastikan perangkat memiliki kamera.');
        }
      });

    return () => {
      scanner.stop().catch(() => {});
    };
  }, []);

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90',
        className
      )}
    >
      <div className="relative w-full max-w-md">
        <button
          onClick={onClose}
          className="absolute -top-12 right-4 z-10 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
          aria-label="Tutup"
        >
          <X className="h-6 w-6" />
        </button>

        {isStarting && !error && (
          <div className="flex flex-col items-center gap-3 text-white">
            <Camera className="h-10 w-10 animate-pulse" />
            <p>Memulai kamera...</p>
          </div>
        )}

        {error && (
          <div className="mx-4 flex flex-col items-center gap-3 rounded-lg bg-destructive/20 p-6 text-white">
            <AlertCircle className="h-10 w-10" />
            <p className="text-center">{error}</p>
            <button
              onClick={onClose}
              className="rounded-md bg-white/20 px-4 py-2 text-sm hover:bg-white/30"
            >
              Tutup
            </button>
          </div>
        )}

        <div id={containerId} className="overflow-hidden rounded-lg" />

        <p className="mt-4 text-center text-sm text-white/70">
          Arahkan kamera ke QR code order
        </p>
      </div>
    </div>
  );
}
