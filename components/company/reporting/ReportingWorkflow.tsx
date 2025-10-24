"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText } from "lucide-react"
import { 
  Stepper, 
  StepperItem, 
  StepperTrigger, 
  StepperIndicator, 
  StepperSeparator, 
  StepperTitle, 
  StepperDescription, 
  StepperNav, 
  StepperContent 
} from "@/components/ui/stepper"
import { CSVData, FieldMapping, ValidationResult, ReportingDraft } from "./types"
import { FileUploader } from "./FileUploader"
import { SchemaMapper } from "./SchemaMapper"
import { ValidationPanel } from "./ValidationPanel"
import { SubmissionTabs } from "./SubmissionTabs"
import { DraftManager } from "./DraftManager"

export function ReportingWorkflow() {
  const [currentStep, setCurrentStep] = useState(1)
  const [csvData, setCsvData] = useState<CSVData | null>(null)
  const [fieldMapping, setFieldMapping] = useState<FieldMapping>({})
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [drafts, setDrafts] = useState<ReportingDraft[]>([])

  const steps = [
    { id: 1, title: "Instructions", description: "Learn about the upload process" },
    { id: 2, title: "File Upload", description: "Upload your CSV file" },
    { id: 3, title: "Field Mapping", description: "Map CSV columns to schema fields" },
    { id: 4, title: "Validation", description: "Validate your data" },
    { id: 5, title: "Submission Preview", description: "Preview submissions for each agency" },
    { id: 6, title: "Draft Manager", description: "Manage saved drafts" }
  ]

  const handleFileUpload = (data: CSVData) => {
    setCsvData(data)
    setCurrentStep(2)
  }

  const handleMappingComplete = (mapping: FieldMapping) => {
    setFieldMapping(mapping)
    setCurrentStep(3)
  }

  const handleValidationComplete = (result: ValidationResult) => {
    setValidationResult(result)
    if (result.isValid) {
      setCurrentStep(4)
    }
  }

  const handleSubmissionComplete = () => {
    setCurrentStep(5)
  }

  const handleLoadDraft = (draft: ReportingDraft) => {
    setCsvData(draft.csvData)
    setFieldMapping(draft.fieldMapping)
    setValidationResult(draft.validationResult)
    setCurrentStep(draft.currentStep)
  }

  const handleDeleteDraft = (draftId: string) => {
    setDrafts(drafts.filter(draft => draft.id !== draftId))
  }

  const handleExportDraft = (draft: ReportingDraft) => {
    // Export draft functionality
    console.log('Exporting draft:', draft.fileName)
  }

  return (
    <div className="space-y-6 px-4 lg:px-6">
      <Stepper value={currentStep} onValueChange={setCurrentStep} className="w-full">
        <StepperNav className="mb-8">
          <StepperItem step={1} completed={currentStep > 1}>
            <StepperTrigger>
              <StepperIndicator className="data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-gray-500">
                {currentStep > 1 ? "✓" : "1"}
              </StepperIndicator>
              <div className="text-left">
                <StepperTitle>File Upload</StepperTitle>
                <StepperDescription>Upload your CSV file</StepperDescription>
              </div>
            </StepperTrigger>
            <StepperSeparator className="group-data-[state=completed]/step:bg-green-500" />
          </StepperItem>
          
          <StepperItem step={2} completed={currentStep > 2}>
            <StepperTrigger>
              <StepperIndicator className="data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-gray-500">
                {currentStep > 2 ? "✓" : "2"}
              </StepperIndicator>
              <div className="text-left">
                <StepperTitle>Field Mapping</StepperTitle>
                <StepperDescription>Map CSV to schema</StepperDescription>
              </div>
            </StepperTrigger>
            <StepperSeparator className="group-data-[state=completed]/step:bg-green-500" />
          </StepperItem>
          
          <StepperItem step={3} completed={currentStep > 3}>
            <StepperTrigger>
              <StepperIndicator className="data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-gray-500">
                {currentStep > 3 ? "✓" : "3"}
              </StepperIndicator>
              <div className="text-left">
                <StepperTitle>Validation</StepperTitle>
                <StepperDescription>Validate your data</StepperDescription>
              </div>
            </StepperTrigger>
            <StepperSeparator className="group-data-[state=completed]/step:bg-green-500" />
          </StepperItem>
          
          <StepperItem step={4} completed={currentStep > 4}>
            <StepperTrigger>
              <StepperIndicator className="data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-gray-500">
                {currentStep > 4 ? "✓" : "4"}
              </StepperIndicator>
              <div className="text-left">
                <StepperTitle>Submission Preview</StepperTitle>
                <StepperDescription>Preview submissions</StepperDescription>
              </div>
            </StepperTrigger>
            <StepperSeparator className="group-data-[state=completed]/step:bg-green-500" />
          </StepperItem>
          
          <StepperItem step={5} completed={currentStep > 5}>
            <StepperTrigger>
              <StepperIndicator className="data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-gray-500">
                {currentStep > 5 ? "✓" : "5"}
              </StepperIndicator>
              <div className="text-left">
                <StepperTitle>Draft Manager</StepperTitle>
                <StepperDescription>Manage saved drafts</StepperDescription>
              </div>
            </StepperTrigger>
          </StepperItem>
        </StepperNav>

        <StepperContent value={1}>
          <FileUploader onUpload={handleFileUpload} />
        </StepperContent>

        <StepperContent value={2}>
          {csvData && (
            <SchemaMapper
              csvData={csvData}
              onMappingComplete={handleMappingComplete}
            />
          )}
        </StepperContent>

        <StepperContent value={3}>
          {csvData && fieldMapping && (
            <ValidationPanel
              csvData={csvData}
              fieldMapping={fieldMapping}
              onValidationComplete={handleValidationComplete}
            />
          )}
        </StepperContent>

        <StepperContent value={4}>
          {csvData && fieldMapping && validationResult && (
            <SubmissionTabs
              csvData={csvData}
              fieldMapping={fieldMapping}
              onSubmissionComplete={handleSubmissionComplete}
            />
          )}
        </StepperContent>

        <StepperContent value={5}>
          <DraftManager
            drafts={drafts}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            onExportDraft={handleExportDraft}
          />
        </StepperContent>
      </Stepper>

      {/* Action Buttons */}
      <div className="flex gap-4 justify-center">
        <Button
          variant="outline"
          onClick={() => setCurrentStep(0)}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          View Instructions
        </Button>
        <Button
          variant="outline"
          onClick={() => setCurrentStep(5)}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          Draft Manager
        </Button>
      </div>

      {/* Instructions Modal/Content */}
      {currentStep === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Welcome to Vera's Data Reporting System</CardTitle>
            <CardDescription>
              Upload your emissions data and map it to our unified reporting schema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <h4 className="font-semibold">EPA GHGRP</h4>
                <p className="text-sm text-muted-foreground">
                  Submit greenhouse gas emissions data to the EPA's Greenhouse Gas Reporting Program
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold">CDP</h4>
                <p className="text-sm text-muted-foreground">
                  Report climate data to the Climate Disclosure Project for investor transparency
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold">LDEQ</h4>
                <p className="text-sm text-muted-foreground">
                  Submit air emissions inventory data to Louisiana Department of Environmental Quality
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Supported Format: CSV</Badge>
              <Badge variant="outline">Power Company Schema</Badge>
              <Badge variant="outline">Unified Reporting</Badge>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
              >
                Start Upload Process
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  )
}