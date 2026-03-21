/**
 * Shared Components Index
 * Export all reusable components from a single entry point
 */

// Modal Components
export { BaseModal } from './BaseModal'
export type { BaseModalProps } from './BaseModal'

export { ConfirmDialog } from './ConfirmDialog'
export type { ConfirmDialogProps } from './ConfirmDialog'

// Table Components
export { DataTable } from './DataTable'
export type { DataTableProps, Column } from './DataTable'

// Layout Components
export { PageHeader } from './PageHeader'
export type { PageHeaderProps } from './PageHeader'

export { StatsCard, StatsGrid } from './StatsCard'
export type { StatsCardProps, StatsGridProps } from './StatsCard'

export { TabNav } from './TabNav'
export type { TabNavProps, Tab } from './TabNav'

export { EmptyState } from './EmptyState'
export type { EmptyStateProps } from './EmptyState'

// Form Components
export {
  Label,
  InputField,
  SelectField,
  TextareaField,
  CheckboxField,
  FormSection,
  FormGrid,
} from './FormFields'
export type {
  LabelProps,
  InputFieldProps,
  SelectFieldProps,
  TextareaFieldProps,
  CheckboxFieldProps,
  FormSectionProps,
  FormGridProps,
} from './FormFields'

export { SearchBar } from './SearchBar'
export type { SearchBarProps } from './SearchBar'

// Button Components
export {
  Button,
  IconButton,
  RefreshButton,
  AddButton,
  EditButton,
  DeleteButton,
  ViewButton,
  SubmitButton,
  DownloadButton,
  UploadButton,
} from './ActionButtons'
export type { ButtonProps, IconButtonProps, ActionButtonProps } from './ActionButtons'

// Status Components
export {
  StatusBadge,
  ActiveBadge,
  InactiveBadge,
  PendingBadge,
  ApprovedBadge,
  RejectedBadge,
  DraftBadge,
} from './StatusBadge'
export type { StatusBadgeProps, StatusVariant, PresetBadgeProps } from './StatusBadge'

// Workflow Components
export { ApprovalChain, ApprovalStatusInline, mapApprovalToStep } from './ApprovalChain'
export type { ApprovalChainProps, ApprovalStep, ApprovalStatus, ApprovalStatusInlineProps } from './ApprovalChain'

// Certificate Components
export { QRCertificatePreview, CertificateListCard } from './QRCertificatePreview'
export type {
  QRCertificatePreviewProps,
  CertificateListCardProps,
  CertificateData,
  CertificateType,
  CertificateStatus,
} from './QRCertificatePreview'
