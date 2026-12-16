/**
 * Public Certificate Verification Page
 *
 * Verify certificate authenticity using verification code or QR scan
 * No authentication required
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useVerifyOnDemand } from '../../hooks/useCertificates'
import { QRScanner, VerificationResult } from '../../components/certificates'
import { Search, QrCode, Shield, Award } from 'lucide-react'
import { type VerificationResult as VerificationResultType } from '@/types/certificate.types'

export const Route = createFileRoute('/verify/')({
  component: VerifyPage,
})

function VerifyPage() {
  const [verificationCode, setVerificationCode] = useState('')
  const [scannerOpen, setScannerOpen] = useState(false)
  const [result, setResult] = useState<VerificationResultType | null>(null)

  const verifyMutation = useVerifyOnDemand()

  const handleVerify = async (code?: string) => {
    const codeToVerify = code || verificationCode.trim()

    if (!codeToVerify) {
      return
    }

    try {
      const verificationResult = await verifyMutation.mutateAsync(codeToVerify)
      setResult(verificationResult)
    } catch (error) {
      console.error('Verification error:', error)
      setResult({
        is_valid: false,
        error: 'Failed to verify certificate. Please try again.',
      })
    }
  }

  const handleScan = (code: string) => {
    setScannerOpen(false)
    setVerificationCode(code)
    handleVerify(code)
  }

  const handleReset = () => {
    setVerificationCode('')
    setResult(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">Certificate Verification</h1>
              <p className="text-sm text-muted-foreground">
                Verify the authenticity of certificates issued by our institution
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {!result ? (
          <div className="space-y-8">
            {/* Verification Input */}
            <div className="bg-white rounded-lg border border-border p-8 shadow-sm">
              <div className="text-center mb-6">
                <Award className="w-16 h-16 text-primary mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-foreground mb-2">Verify Certificate</h2>
                <p className="text-muted-foreground">
                  Enter the verification code or scan the QR code on the certificate
                </p>
              </div>

              {/* Input Form */}
              <div className="max-w-md mx-auto space-y-4">
                <div>
                  <label htmlFor="code" className="block text-sm font-medium text-foreground mb-2">
                    Verification Code
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="code"
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleVerify()
                        }
                      }}
                      placeholder="Enter verification code"
                      className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-lg"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleVerify()}
                  disabled={verifyMutation.isPending || !verificationCode.trim()}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Shield className="w-5 h-5" />
                  {verifyMutation.isPending ? 'Verifying...' : 'Verify Certificate'}
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-muted-foreground">OR</span>
                  </div>
                </div>

                <button
                  onClick={() => setScannerOpen(true)}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors font-medium"
                >
                  <QrCode className="w-5 h-5" />
                  Scan QR Code
                </button>
              </div>
            </div>

            {/* Information */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg border border-border p-6">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Secure Verification</h3>
                <p className="text-sm text-muted-foreground">
                  All certificates are verified against our secure database
                </p>
              </div>

              <div className="bg-white rounded-lg border border-border p-6">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <QrCode className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">QR Code Support</h3>
                <p className="text-sm text-muted-foreground">
                  Scan QR codes directly from physical certificates
                </p>
              </div>

              <div className="bg-white rounded-lg border border-border p-6">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <Award className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Instant Results</h3>
                <p className="text-sm text-muted-foreground">
                  Get immediate verification status and details
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Verification Result */}
            <VerificationResult result={result} loading={verifyMutation.isPending} />

            {/* Actions */}
            <div className="text-center">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                Verify Another Certificate
              </button>
            </div>
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      <QRScanner
        isOpen={scannerOpen}
        onScan={handleScan}
        onClose={() => setScannerOpen(false)}
      />

      {/* Footer */}
      <div className="max-w-7xl mx-auto px-4 py-8 border-t border-border">
        <div className="text-center text-sm text-muted-foreground">
          <p>
            If you have questions about certificate verification, please contact our administration.
          </p>
          <p className="mt-2">
            This verification system is provided for public use and does not require authentication.
          </p>
        </div>
      </div>
    </div>
  )
}
