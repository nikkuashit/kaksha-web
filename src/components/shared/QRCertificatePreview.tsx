/**
 * QRCertificatePreview - Certificate preview with QR code verification
 *
 * Features:
 * - Certificate preview with details
 * - QR code for digital verification
 * - Download as PDF/Image
 * - Share functionality
 * - Verification status indicator
 * - Print-friendly layout
 */

import { useState, useRef, useCallback, useMemo } from 'react'
import {
  Download,
  Share2,
  Printer,
  QrCode,
  CheckCircle2,
  Shield,
  Calendar,
  User,
  Award,
  FileText,
  X,
  Copy,
  Check,
  ExternalLink,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { cn } from '../../lib/utils'

export type CertificateType =
  | 'transfer'
  | 'character'
  | 'bonafide'
  | 'migration'
  | 'achievement'
  | 'participation'
  | 'sports'
  | 'academic'

export type CertificateStatus = 'valid' | 'revoked' | 'expired' | 'pending'

export interface CertificateData {
  id: string
  certificateNumber: string
  type: CertificateType
  title: string
  recipientName: string
  recipientPhoto?: string | null
  recipientDetails?: {
    fatherName?: string
    grade?: string
    section?: string
    admissionNumber?: string
    dateOfBirth?: string
  }
  issuedDate: string
  expiryDate?: string
  issuedBy: string
  issuerDesignation?: string
  description?: string
  achievements?: string[]
  verificationUrl: string
  qrCodeData: string
  status: CertificateStatus
  schoolName: string
  schoolLogo?: string
  schoolAddress?: string
  digitalSignature?: string
}

export interface QRCertificatePreviewProps {
  certificate: CertificateData
  onDownload?: () => Promise<void>
  onShare?: () => Promise<void>
  onPrint?: () => void
  onVerify?: () => void
  showFullPreview?: boolean
  className?: string
}

function getCertificateTypeConfig(type: CertificateType) {
  switch (type) {
    case 'transfer':
      return { label: 'Transfer Certificate', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-100' }
    case 'character':
      return { label: 'Character Certificate', icon: Shield, color: 'text-green-600', bg: 'bg-green-100' }
    case 'bonafide':
      return { label: 'Bonafide Certificate', icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-100' }
    case 'migration':
      return { label: 'Migration Certificate', icon: FileText, color: 'text-orange-600', bg: 'bg-orange-100' }
    case 'achievement':
      return { label: 'Achievement Certificate', icon: Award, color: 'text-yellow-600', bg: 'bg-yellow-100' }
    case 'participation':
      return { label: 'Participation Certificate', icon: User, color: 'text-cyan-600', bg: 'bg-cyan-100' }
    case 'sports':
      return { label: 'Sports Certificate', icon: Award, color: 'text-red-600', bg: 'bg-red-100' }
    case 'academic':
      return { label: 'Academic Certificate', icon: Award, color: 'text-emerald-600', bg: 'bg-emerald-100' }
    default:
      return { label: 'Certificate', icon: FileText, color: 'text-gray-600', bg: 'bg-gray-100' }
  }
}

function getStatusConfig(status: CertificateStatus) {
  switch (status) {
    case 'valid':
      return { label: 'Valid', color: 'text-green-600', bg: 'bg-green-100', icon: CheckCircle2 }
    case 'revoked':
      return { label: 'Revoked', color: 'text-red-600', bg: 'bg-red-100', icon: X }
    case 'expired':
      return { label: 'Expired', color: 'text-yellow-600', bg: 'bg-yellow-100', icon: Calendar }
    case 'pending':
      return { label: 'Pending', color: 'text-blue-600', bg: 'bg-blue-100', icon: FileText }
    default:
      return { label: 'Unknown', color: 'text-gray-600', bg: 'bg-gray-100', icon: FileText }
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Simple QR Code component using SVG (no external dependencies)
function QRCodeSVG({ data, size = 120 }: { data: string; size?: number }) {
  // This creates a simple placeholder for QR code
  // In production, you'd use a library like qrcode.react
  const cellSize = size / 25
  const pattern = useMemo(() => {
    // Generate a simple pattern based on data hash
    const hash = data.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const cells: boolean[][] = []
    for (let i = 0; i < 25; i++) {
      cells[i] = []
      for (let j = 0; j < 25; j++) {
        // Create finder patterns (corners)
        const isFinderPattern =
          (i < 7 && j < 7) ||
          (i < 7 && j > 17) ||
          (i > 17 && j < 7)

        if (isFinderPattern) {
          // Finder pattern
          const isOuter = i === 0 || i === 6 || j === 0 || j === 6 ||
            (i >= 18 && (i === 18 || i === 24 || j === 0 || j === 6)) ||
            (j >= 18 && (i === 0 || i === 6 || j === 18 || j === 24))
          const isInner = (i === 2 || i === 3 || i === 4) && (j === 2 || j === 3 || j === 4) ||
            (i >= 20 && i <= 22 && j >= 2 && j <= 4) ||
            (i >= 2 && i <= 4 && j >= 20 && j <= 22)
          cells[i][j] = isOuter || isInner
        } else {
          // Data cells - pseudo-random based on hash
          cells[i][j] = ((hash * (i + 1) * (j + 1)) % 100) > 50
        }
      }
    }
    return cells
  }, [data])

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="bg-white"
    >
      <rect width={size} height={size} fill="white" />
      {pattern.map((row, i) =>
        row.map((cell, j) =>
          cell ? (
            <rect
              key={`${i}-${j}`}
              x={j * cellSize}
              y={i * cellSize}
              width={cellSize}
              height={cellSize}
              fill="black"
            />
          ) : null
        )
      )}
    </svg>
  )
}


export function QRCertificatePreview({
  certificate,
  onDownload,
  onShare,
  onPrint,
  onVerify,
  showFullPreview = false,
  className,
}: QRCertificatePreviewProps) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isFullScreen, setIsFullScreen] = useState(showFullPreview)
  const certificateRef = useRef<HTMLDivElement>(null)

  const typeConfig = getCertificateTypeConfig(certificate.type)
  const statusConfig = getStatusConfig(certificate.status)
  const TypeIcon = typeConfig.icon
  const StatusIcon = statusConfig.icon

  const handleDownload = async () => {
    if (!onDownload) return
    setIsDownloading(true)
    try {
      await onDownload()
    } finally {
      setIsDownloading(false)
    }
  }

  const handleShare = async () => {
    if (!onShare) return
    setIsSharing(true)
    try {
      await onShare()
    } finally {
      setIsSharing(false)
    }
  }

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(certificate.verificationUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [certificate.verificationUrl])

  const handlePrint = () => {
    if (onPrint) {
      onPrint()
    } else {
      window.print()
    }
  }

  // Compact card view
  if (!isFullScreen) {
    return (
      <div className={cn('bg-white rounded-lg border border-border overflow-hidden', className)}>
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-border">
          <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', typeConfig.bg)}>
            <TypeIcon className={cn('w-5 h-5', typeConfig.color)} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{certificate.title}</p>
            <p className="text-sm text-muted-foreground">{typeConfig.label}</p>
          </div>
          <div className={cn('px-2 py-1 rounded-full text-xs flex items-center gap-1', statusConfig.bg)}>
            <StatusIcon className={cn('w-3 h-3', statusConfig.color)} />
            <span className={statusConfig.color}>{statusConfig.label}</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex gap-4">
          {/* QR Code */}
          <div className="flex-shrink-0">
            <div className="p-2 bg-white border border-border rounded-lg">
              <QRCodeSVG data={certificate.qrCodeData} size={80} />
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Recipient</p>
              <p className="font-medium truncate">{certificate.recipientName}</p>
            </div>
            <div className="flex gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Certificate #</p>
                <p className="font-mono">{certificate.certificateNumber}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Issued</p>
                <p>{formatDate(certificate.issuedDate)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 p-3 bg-muted/30 border-t border-border">
          <button
            onClick={() => setIsFullScreen(true)}
            className="flex-1 px-3 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
          >
            <Maximize2 className="w-4 h-4" />
            View Full
          </button>
          {onDownload && (
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          {onShare && (
            <button
              onClick={handleShare}
              disabled={isSharing}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  // Full preview modal
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-auto">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        {/* Modal Header */}
        <div className="sticky top-0 bg-white border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-600" />
            <span className="font-medium">Certificate Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="p-2 hover:bg-muted rounded-lg transition-colors flex items-center gap-1 text-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="text-green-600">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">Copy Link</span>
                </>
              )}
            </button>
            <button
              onClick={() => setIsFullScreen(false)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Preview */}
        <div ref={certificateRef} className="p-6 print:p-0">
          {/* Certificate Card */}
          <div className="border-4 border-double border-emerald-700 rounded-lg p-6 bg-gradient-to-b from-emerald-50/50 to-white">
            {/* School Header */}
            <div className="text-center mb-6 pb-4 border-b border-emerald-200">
              {certificate.schoolLogo && (
                <img
                  src={certificate.schoolLogo}
                  alt={certificate.schoolName}
                  className="w-16 h-16 mx-auto mb-2 object-contain"
                />
              )}
              <h1 className="text-xl font-bold text-emerald-800">{certificate.schoolName}</h1>
              {certificate.schoolAddress && (
                <p className="text-sm text-muted-foreground">{certificate.schoolAddress}</p>
              )}
            </div>

            {/* Certificate Type Badge */}
            <div className="text-center mb-6">
              <span className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium',
                typeConfig.bg,
                typeConfig.color
              )}>
                <TypeIcon className="w-4 h-4" />
                {typeConfig.label}
              </span>
            </div>

            {/* Certificate Title */}
            <h2 className="text-2xl font-serif font-bold text-center text-gray-800 mb-6">
              {certificate.title}
            </h2>

            {/* Recipient Info */}
            <div className="text-center mb-6">
              {certificate.recipientPhoto && (
                <img
                  src={certificate.recipientPhoto}
                  alt={certificate.recipientName}
                  className="w-24 h-24 mx-auto mb-3 rounded-full object-cover border-4 border-emerald-200"
                />
              )}
              <p className="text-lg">This is to certify that</p>
              <p className="text-2xl font-bold text-emerald-700 my-2">{certificate.recipientName}</p>
              {certificate.recipientDetails && (
                <div className="text-sm text-muted-foreground space-y-1">
                  {certificate.recipientDetails.fatherName && (
                    <p>S/o or D/o {certificate.recipientDetails.fatherName}</p>
                  )}
                  {certificate.recipientDetails.grade && certificate.recipientDetails.section && (
                    <p>Class {certificate.recipientDetails.grade}-{certificate.recipientDetails.section}</p>
                  )}
                  {certificate.recipientDetails.admissionNumber && (
                    <p>Admission No: {certificate.recipientDetails.admissionNumber}</p>
                  )}
                </div>
              )}
            </div>

            {/* Description */}
            {certificate.description && (
              <p className="text-center text-gray-700 mb-6 max-w-lg mx-auto">
                {certificate.description}
              </p>
            )}

            {/* Achievements */}
            {certificate.achievements && certificate.achievements.length > 0 && (
              <div className="mb-6">
                <p className="text-center text-sm font-medium text-muted-foreground mb-2">Achievements</p>
                <ul className="space-y-1 text-center">
                  {certificate.achievements.map((achievement, index) => (
                    <li key={index} className="flex items-center justify-center gap-2">
                      <Award className="w-4 h-4 text-yellow-600" />
                      <span>{achievement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Issue Details & QR */}
            <div className="flex items-end justify-between mt-8 pt-6 border-t border-emerald-200">
              {/* Issue Info */}
              <div className="text-sm">
                <p className="text-muted-foreground">Certificate No:</p>
                <p className="font-mono font-medium">{certificate.certificateNumber}</p>
                <p className="text-muted-foreground mt-2">Date of Issue:</p>
                <p>{formatDate(certificate.issuedDate)}</p>
                {certificate.expiryDate && (
                  <>
                    <p className="text-muted-foreground mt-2">Valid Until:</p>
                    <p>{formatDate(certificate.expiryDate)}</p>
                  </>
                )}
              </div>

              {/* QR Code */}
              <div className="text-center">
                <div className="p-2 bg-white border border-emerald-200 rounded-lg inline-block">
                  <QRCodeSVG data={certificate.qrCodeData} size={100} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">Scan to verify</p>
              </div>

              {/* Signature */}
              <div className="text-center text-sm">
                {certificate.digitalSignature && (
                  <img
                    src={certificate.digitalSignature}
                    alt="Signature"
                    className="h-10 mx-auto mb-1"
                  />
                )}
                <div className="border-t border-gray-400 pt-1 min-w-[120px]">
                  <p className="font-medium">{certificate.issuedBy}</p>
                  {certificate.issuerDesignation && (
                    <p className="text-xs text-muted-foreground">{certificate.issuerDesignation}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Verification Status */}
          <div className={cn(
            'mt-4 p-3 rounded-lg flex items-center justify-center gap-2',
            statusConfig.bg
          )}>
            <StatusIcon className={cn('w-5 h-5', statusConfig.color)} />
            <span className={cn('font-medium', statusConfig.color)}>
              Certificate Status: {statusConfig.label}
            </span>
            {onVerify && (
              <button
                onClick={onVerify}
                className="ml-4 text-sm underline flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                Verify Online
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="sticky bottom-0 bg-white border-t border-border p-4 flex items-center justify-center gap-3">
          {onDownload && (
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {isDownloading ? 'Downloading...' : 'Download PDF'}
            </button>
          )}
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          {onShare && (
            <button
              onClick={handleShare}
              disabled={isSharing}
              className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              {isSharing ? 'Sharing...' : 'Share'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Certificate list card for dashboard
export interface CertificateListCardProps {
  certificates: CertificateData[]
  onViewCertificate?: (certificate: CertificateData) => void
  className?: string
}

export function CertificateListCard({
  certificates,
  onViewCertificate,
  className,
}: CertificateListCardProps) {
  return (
    <div className={cn('bg-white rounded-lg border border-border p-4', className)}>
      <div className="flex items-center gap-2 mb-4">
        <Award className="w-5 h-5 text-emerald-600" />
        <h3 className="font-medium">Certificates</h3>
        <span className="ml-auto text-sm text-muted-foreground">
          {certificates.length} total
        </span>
      </div>

      {certificates.length > 0 ? (
        <div className="space-y-2">
          {certificates.slice(0, 3).map((cert) => {
            const typeConfig = getCertificateTypeConfig(cert.type)
            const TypeIcon = typeConfig.icon

            return (
              <button
                key={cert.id}
                onClick={() => onViewCertificate?.(cert)}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:border-emerald-300 transition-colors text-left"
              >
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', typeConfig.bg)}>
                  <TypeIcon className={cn('w-4 h-4', typeConfig.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{cert.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(cert.issuedDate)}
                  </p>
                </div>
                <QrCode className="w-4 h-4 text-muted-foreground" />
              </button>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-6 text-muted-foreground text-sm">
          <Award className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p>No certificates yet</p>
        </div>
      )}
    </div>
  )
}
