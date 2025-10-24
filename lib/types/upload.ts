import { EmissionsComparisonResult } from '@/lib/types/emissions'

export interface ComparisonSummary {
  totalFacilities: number
  verified: number
  minorDiscrepancy: number
  majorDiscrepancy: number
  notFound: number
}

export interface UploadResponse {
  status: 'success' | 'error'
  results: EmissionsComparisonResult[]
  summary: ComparisonSummary
  error?: string
}