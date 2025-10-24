export interface CSVData {
  headers: string[]
  rows: any[]
}

export interface FieldMapping {
  [schemaField: string]: string // maps schema field to CSV header
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export interface ReportingDraft {
  id: string
  fileName: string
  uploadDate: string
  lastModified: string
  csvData: CSVData
  fieldMapping: FieldMapping
  selectedAgencies: ('epa' | 'cdp' | 'ldeq')[]
  currentStep: number
  validationResult?: ValidationResult
}

export interface AgencyProgress {
  agency: 'epa' | 'cdp' | 'ldeq'
  totalFields: number
  mappedFields: number
  requiredFields: number
  mappedRequiredFields: number
  missingRequiredFields: string[]
  completionPercentage: number
}
