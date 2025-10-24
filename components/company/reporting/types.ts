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
