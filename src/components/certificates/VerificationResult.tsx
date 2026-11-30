/**
 * Verification Result Component
 *
 * Displays certificate verification result (valid/invalid)
 */

import { type VerificationResult as VerificationResultType } from '@/types/certificate.types'
import { CheckCircle, XCircle, AlertCircle, Award, Calendar, User } from 'lucide-react'
import { format } from 'date-fns'

interface VerificationResultProps {
  result: VerificationResultType
  loading?: boolean
}

export function VerificationResult({ result, loading }: VerificationResultProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-border p-8 text-center">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Verifying certificate...</p>
      </div>
    )
  }

  if (!result.is_valid) {
    return (
      <div className="bg-white rounded-lg border border-red-200 p-8">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            {result.is_revoked ? (
              <AlertCircle className="w-8 h-8 text-red-600" />
            ) : (
              <XCircle className="w-8 h-8 text-red-600" />
            )}
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">
            {result.is_revoked ? 'Certificate Revoked' : 'Invalid Certificate'}
          </h3>
          <p className="text-muted-foreground mb-4">
            {result.message || result.error || 'This certificate could not be verified.'}
          </p>
          {result.is_revoked && result.revocation_reason && (
            <div className="w-full mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">
                <span className="font-semibold">Reason:</span> {result.revocation_reason}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-green-200 p-8">
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">Valid Certificate</h3>
        <p className="text-muted-foreground">
          This certificate has been verified and is authentic
        </p>
      </div>

      {/* Certificate Details */}
      <div className="space-y-4 border-t border-border pt-6">
        <div className="grid md:grid-cols-2 gap-4">
          {result.certificate_number && (
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Certificate Number</p>
                <p className="font-semibold text-foreground">{result.certificate_number}</p>
              </div>
            </div>
          )}

          {result.certificate_type_display && (
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Certificate Type</p>
                <p className="font-semibold text-foreground">{result.certificate_type_display}</p>
              </div>
            </div>
          )}

          {result.student_name && (
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Student Name</p>
                <p className="font-semibold text-foreground">{result.student_name}</p>
              </div>
            </div>
          )}

          {result.issued_date && (
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Issued Date</p>
                <p className="font-semibold text-foreground">
                  {format(new Date(result.issued_date), 'MMMM dd, yyyy')}
                </p>
              </div>
            </div>
          )}

          {result.valid_until && (
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Valid Until</p>
                <p className={`font-semibold ${result.is_expired ? 'text-red-600' : 'text-foreground'}`}>
                  {format(new Date(result.valid_until), 'MMMM dd, yyyy')}
                  {result.is_expired && ' (Expired)'}
                </p>
              </div>
            </div>
          )}

          {result.school_name && (
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Issued By</p>
                <p className="font-semibold text-foreground">{result.school_name}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
