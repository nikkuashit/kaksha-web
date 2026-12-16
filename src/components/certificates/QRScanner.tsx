/**
 * QR Scanner Component
 *
 * Scans QR codes using device camera for certificate verification
 * Uses html5-qrcode library for QR code detection
 */

import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { Camera, X, CheckCircle } from 'lucide-react'

interface QRScannerProps {
  onScan: (code: string) => void
  onClose: () => void
  isOpen: boolean
}

export function QRScanner({ onScan, onClose, isOpen }: QRScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scannerElementRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [scanned, setScanned] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      stopScanner()
      return
    }

    startScanner()

    return () => {
      stopScanner()
    }
  }, [isOpen])

  const startScanner = async () => {
    if (!scannerElementRef.current) return

    try {
      // Create scanner instance
      const scanner = new Html5Qrcode('qr-reader')
      scannerRef.current = scanner

      // Start scanning
      await scanner.start(
        { facingMode: 'environment' }, // Use back camera
        {
          fps: 10, // Frames per second for scanning
          qrbox: { width: 250, height: 250 }, // Scanning box size
        },
        (decodedText) => {
          // Success callback when QR code is scanned
          handleScanSuccess(decodedText)
        },
        (errorMessage) => {
          // Error callback (we can ignore most of these as they're just "no QR found")
          // Only log if it's a real error
          if (!errorMessage.includes('No MultiFormat Readers')) {
            console.debug('QR scan error:', errorMessage)
          }
        }
      )

      setScanning(true)
      setError(null)
    } catch (err) {
      console.error('Error starting scanner:', err)
      setError('Unable to access camera. Please check permissions and try again.')
      setScanning(false)
    }
  }

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState()
        if (state === Html5QrcodeScannerState.SCANNING) {
          await scannerRef.current.stop()
        }
        scannerRef.current.clear()
      } catch (err) {
        console.error('Error stopping scanner:', err)
      }
      scannerRef.current = null
    }
    setScanning(false)
    setScanned(false)
  }

  const handleScanSuccess = (decodedText: string) => {
    // Extract verification code from URL or use as-is
    let verificationCode = decodedText

    // If it's a URL, extract the verification code from it
    // Expected format: https://domain.com/verify/{verification_code}
    if (decodedText.includes('/verify/')) {
      const parts = decodedText.split('/verify/')
      if (parts.length > 1) {
        verificationCode = parts[1].replace(/\/$/, '') // Remove trailing slash
      }
    }

    setScanned(true)

    // Give user visual feedback before closing
    setTimeout(() => {
      onScan(verificationCode)
    }, 500)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Scan QR Code</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title="Close"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Camera View */}
        <div className="p-4">
          {error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <Camera className="w-12 h-12 text-red-400 mx-auto mb-3" />
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={startScanner}
                className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              <div className="relative aspect-square bg-black rounded-lg overflow-hidden">
                {/* QR Scanner Element */}
                <div id="qr-reader" ref={scannerElementRef} className="w-full" />

                {/* Success Overlay */}
                {scanned && (
                  <div className="absolute inset-0 bg-green-500/90 flex items-center justify-center">
                    <div className="text-center text-white">
                      <CheckCircle className="w-16 h-16 mx-auto mb-2" />
                      <p className="font-semibold">QR Code Scanned!</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-4 text-sm text-center text-muted-foreground">
                {scanning
                  ? 'Point your camera at the QR code on the certificate'
                  : 'Initializing camera...'}
              </p>

              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span>Scanner active</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
