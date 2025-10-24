"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, AlertCircle, XCircle, Loader2 } from "lucide-react"
import { CSVData, FieldMapping, ValidationResult } from "./types"
import { unifiedSchema } from "@/lib/mockData/unifiedSchema"

interface ValidationPanelProps {
  csvData: CSVData
  fieldMapping: FieldMapping
  onValidationComplete: (result: ValidationResult) => void
}

interface ValidationIssue {
  type: 'error' | 'warning'
  field: string
  message: string
  row?: number
}

export function ValidationPanel({ csvData, fieldMapping, onValidationComplete }: ValidationPanelProps) {
  const [isValidating, setIsValidating] = useState(false)
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([])
  const [validationStats, setValidationStats] = useState({
    totalRows: 0,
    validRows: 0,
    invalidRows: 0,
    warnings: 0,
    errors: 0
  })

  const validateData = async () => {
    setIsValidating(true)
    setValidationIssues([])

    // Simulate validation delay
    await new Promise(resolve => setTimeout(resolve, 2000))

    const issues: ValidationIssue[] = []
    const mappedFields = Object.entries(fieldMapping).filter(([_, csvHeader]) => csvHeader)

    // Validate each row
    csvData.rows.forEach((row, rowIndex) => {
      mappedFields.forEach(([schemaField, csvHeader]) => {
        const value = row[csvHeader]
        const fieldDef = unifiedSchema.find(f => f.name === schemaField)

        if (!fieldDef) return

        // Required field validation
        if (fieldDef.required && (!value || value.toString().trim() === '')) {
          issues.push({
            type: 'error',
            field: fieldDef.label,
            message: 'Required field is empty',
            row: rowIndex + 1
          })
        }

        // Type validation
        if (value && value.toString().trim() !== '') {
          switch (fieldDef.type) {
            case 'number':
              if (isNaN(Number(value))) {
                issues.push({
                  type: 'error',
                  field: fieldDef.label,
                  message: 'Value must be a number',
                  row: rowIndex + 1
                })
              }
              break
            case 'date':
              const dateValue = new Date(value)
              if (isNaN(dateValue.getTime())) {
                issues.push({
                  type: 'error',
                  field: fieldDef.label,
                  message: 'Value must be a valid date',
                  row: rowIndex + 1
                })
              }
              break
          }
        }

        // Business logic validation
        if (fieldDef.name === 'reporting_year' && value) {
          const year = Number(value)
          const currentYear = new Date().getFullYear()
          if (year < 2000 || year > currentYear + 1) {
            issues.push({
              type: 'warning',
              field: fieldDef.label,
              message: `Reporting year ${year} seems unusual`,
              row: rowIndex + 1
            })
          }
        }

        if (fieldDef.name === 'emissions_CO2e_metric_tons' && value) {
          const emissions = Number(value)
          if (emissions < 0) {
            issues.push({
              type: 'error',
              field: fieldDef.label,
              message: 'Emissions cannot be negative',
              row: rowIndex + 1
            })
          } else if (emissions > 10000000) {
            issues.push({
              type: 'warning',
              field: fieldDef.label,
              message: 'Emissions value seems unusually high',
              row: rowIndex + 1
            })
          }
        }
      })
    })

    // Calculate validation statistics
    const errors = issues.filter(issue => issue.type === 'error')
    const warnings = issues.filter(issue => issue.type === 'warning')
    const invalidRows = new Set(issues.filter(issue => issue.type === 'error').map(issue => issue.row)).size

    setValidationStats({
      totalRows: csvData.rows.length,
      validRows: csvData.rows.length - invalidRows,
      invalidRows,
      warnings: warnings.length,
      errors: errors.length
    })

    setValidationIssues(issues)
    setIsValidating(false)

    // Notify parent component
    const result: ValidationResult = {
      isValid: errors.length === 0,
      errors: errors.map(error => `${error.field}: ${error.message}${error.row ? ` (Row ${error.row})` : ''}`),
      warnings: warnings.map(warning => `${warning.field}: ${warning.message}${warning.row ? ` (Row ${warning.row})` : ''}`)
    }

    onValidationComplete(result)
  }

  useEffect(() => {
    validateData()
  }, [])

  const getValidationStatus = () => {
    if (isValidating) return 'validating'
    if (validationStats.errors > 0) return 'error'
    if (validationStats.warnings > 0) return 'warning'
    return 'success'
  }

  const getStatusIcon = () => {
    const status = getValidationStatus()
    switch (status) {
      case 'validating':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600" />
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-amber-600" />
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />
    }
  }

  const getStatusMessage = () => {
    const status = getValidationStatus()
    switch (status) {
      case 'validating':
        return 'Validating your data...'
      case 'error':
        return `Found ${validationStats.errors} errors that must be fixed`
      case 'warning':
        return `Validation complete with ${validationStats.warnings} warnings`
      case 'success':
        return 'All data validated successfully'
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Data Validation</CardTitle>
          <CardDescription>
            Validating your mapped data against the unified reporting schema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Validation Status */}
          <div className="flex items-center gap-3 mb-6">
            {getStatusIcon()}
            <span className="font-medium">{getStatusMessage()}</span>
          </div>

          {/* Validation Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{validationStats.totalRows}</div>
              <div className="text-sm text-muted-foreground">Total Rows</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">{validationStats.validRows}</div>
              <div className="text-sm text-muted-foreground">Valid Rows</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-red-600">{validationStats.errors}</div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-amber-600">{validationStats.warnings}</div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </div>
          </div>

          {/* Validation Issues */}
          {validationIssues.length > 0 && (
            <div className="space-y-4">
              <h4 className="font-semibold">Validation Issues</h4>
              
              {/* Errors */}
              {validationIssues.filter(issue => issue.type === 'error').length > 0 && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="font-medium">Errors (must be fixed):</div>
                      <ul className="list-disc list-inside space-y-1">
                        {validationIssues
                          .filter(issue => issue.type === 'error')
                          .slice(0, 5)
                          .map((issue, index) => (
                            <li key={index} className="text-sm">
                              {issue.field}: {issue.message}
                              {issue.row && ` (Row ${issue.row})`}
                            </li>
                          ))}
                        {validationIssues.filter(issue => issue.type === 'error').length > 5 && (
                          <li className="text-sm font-medium">
                            ... and {validationIssues.filter(issue => issue.type === 'error').length - 5} more errors
                          </li>
                        )}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Warnings */}
              {validationIssues.filter(issue => issue.type === 'warning').length > 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="font-medium">Warnings (recommended to review):</div>
                      <ul className="list-disc list-inside space-y-1">
                        {validationIssues
                          .filter(issue => issue.type === 'warning')
                          .slice(0, 5)
                          .map((issue, index) => (
                            <li key={index} className="text-sm">
                              {issue.field}: {issue.message}
                              {issue.row && ` (Row ${issue.row})`}
                            </li>
                          ))}
                        {validationIssues.filter(issue => issue.type === 'warning').length > 5 && (
                          <li className="text-sm font-medium">
                            ... and {validationIssues.filter(issue => issue.type === 'warning').length - 5} more warnings
                          </li>
                        )}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Validation Summary */}
          {!isValidating && validationIssues.length === 0 && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                All data has been validated successfully! No issues found.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2 mt-6">
            <Button
              onClick={validateData}
              disabled={isValidating}
              variant="outline"
            >
              {isValidating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Validating...
                </>
              ) : (
                'Re-validate Data'
              )}
            </Button>
            <Button
              onClick={() => onValidationComplete({
                isValid: validationStats.errors === 0,
                errors: validationIssues.filter(issue => issue.type === 'error').map(error => `${error.field}: ${error.message}${error.row ? ` (Row ${error.row})` : ''}`),
                warnings: validationIssues.filter(issue => issue.type === 'warning').map(warning => `${warning.field}: ${warning.message}${warning.row ? ` (Row ${warning.row})` : ''}`)
              })}
              disabled={isValidating || validationStats.errors > 0}
              className="flex-1"
            >
              Continue to Submission Preview
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
