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
} from '../services/api/academicsApi'
