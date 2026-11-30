/**
 * Academic Types
 * Re-exports types from academicsApi for convenient importing
 */

// Re-export types from academicsApi
export type {
  AcademicYear,
  Grade,
  GradeCreatePayload,
  GradeUpdatePayload,
  Section,
  SectionCreatePayload,
  SectionUpdatePayload,
  Subject,
  Student,
  StudentCreatePayload,
  StudentUpdatePayload,
  StudentPhoto,
  StudentCredentials,
  PaginatedResponse,
  // Allocation types
  PoolStudent,
  PoolStudentsResponse,
  AllocationConstraints,
  AllocationAssignment,
  AllocationUnassigned,
  AllocationSectionStat,
  AllocationPreviewResponse,
  AllocationCommitPayload,
  AllocationCommitResponse,
  // Exam bulk create types
  ExamBulkCreatePayload,
  ExamBulkCreateResponse,
  // Subject override types
  SubjectOverride,
  SubjectOverridesResponse,
  SubjectOverrideCreatePayload,
} from '../services/api/academicsApi'
