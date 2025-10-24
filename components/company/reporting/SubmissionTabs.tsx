"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, Upload, ExternalLink, FileText } from "lucide-react"
import { CSVData, FieldMapping } from "./types"
import { unifiedSchema } from "@/lib/mockData/unifiedSchema"

interface SubmissionTabsProps {
  csvData: CSVData
  fieldMapping: FieldMapping
  onSubmissionComplete: () => void
}

export function SubmissionTabs({ csvData, fieldMapping, onSubmissionComplete }: SubmissionTabsProps) {
  const [submissionStatus, setSubmissionStatus] = useState<{
    epa: 'pending' | 'submitting' | 'success' | 'error'
    cdp: 'pending' | 'submitting' | 'success' | 'error'
    ldeq: 'pending' | 'submitting' | 'success' | 'error'
  }>({
    epa: 'pending',
    cdp: 'pending',
    ldeq: 'pending'
  })

  const getFieldsForAgency = (agency: 'epa' | 'cdp' | 'ldeq') => {
    const commonFields = unifiedSchema.filter(field => field.category === 'common')
    const agencyFields = unifiedSchema.filter(field => field.category === agency)
    const powerFields = unifiedSchema.filter(field => field.category === 'power')
    
    return [...commonFields, ...agencyFields, ...powerFields]
  }

  const getMappedDataForAgency = (agency: 'epa' | 'cdp' | 'ldeq') => {
    const fields = getFieldsForAgency(agency)
    const mappedFields = fields.filter(field => fieldMapping[field.name])
    
    return csvData.rows.map((row: any) => {
      const mappedRow: any = {}
      mappedFields.forEach(field => {
        const csvHeader = fieldMapping[field.name]
        if (csvHeader && row[csvHeader]) {
          mappedRow[field.name] = row[csvHeader]
        }
      })
      return mappedRow
    })
  }

  const handleSubmitToAgency = async (agency: 'epa' | 'cdp' | 'ldeq') => {
    setSubmissionStatus(prev => ({ ...prev, [agency]: 'submitting' }))
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Simulate success (in real implementation, this would be based on API response)
    setSubmissionStatus(prev => ({ ...prev, [agency]: 'success' }))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitting':
        return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'error':
        return <div className="h-4 w-4 rounded-full bg-red-600"></div>
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300"></div>
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'submitting':
        return 'Submitting...'
      case 'success':
        return 'Submitted Successfully'
      case 'error':
        return 'Submission Failed'
      default:
        return 'Ready to Submit'
    }
  }

  const getBadgeColorClass = (color: string) => {
    switch (color) {
      case 'blue':
        return 'text-blue-600 border-blue-200'
      case 'green':
        return 'text-green-600 border-green-200'
      case 'orange':
        return 'text-orange-600 border-orange-200'
      default:
        return 'text-gray-600 border-gray-200'
    }
  }

  const AgencySubmissionCard = ({ 
    agency, 
    title, 
    description, 
    color 
  }: { 
    agency: 'epa' | 'cdp' | 'ldeq'
    title: string
    description: string
    color: string
  }) => {
    const mappedData = getMappedDataForAgency(agency)
    const fields = getFieldsForAgency(agency)
    const mappedFields = fields.filter(field => fieldMapping[field.name])
    const status = submissionStatus[agency]

    return (
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                {title}
                <Badge variant="outline" className={getBadgeColorClass(color)}>
                  {mappedFields.length} fields mapped
                </Badge>
              </CardTitle>
              <CardDescription className="mt-2">{description}</CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {getStatusIcon(status)}
              <span className="text-sm font-medium">{getStatusText(status)}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Data Preview */}
          <div>
            <h4 className="font-semibold mb-2">Data Preview</h4>
            <div className="text-sm text-muted-foreground mb-2">
              {mappedData.length} records ready for submission
            </div>
            <div className="border rounded-lg overflow-hidden overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {mappedFields.slice(0, 5).map(field => (
                      <TableHead key={field.name} className="min-w-[120px] text-sm font-medium">
                        {field.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mappedData.slice(0, 3).map((row: any, index: number) => (
                    <TableRow key={index}>
                      {mappedFields.slice(0, 5).map(field => (
                        <TableCell key={field.name} className="max-w-[200px] truncate text-sm">
                          {row[field.name] || '-'}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Submission Actions */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleSubmitToAgency(agency)}
              disabled={status === 'submitting' || status === 'success'}
              className="flex-1"
            >
              {status === 'submitting' ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Submitting...
                </>
              ) : status === 'success' ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Submitted
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Submit Mock Data
                </>
              )}
            </Button>
            <Button variant="outline" size="sm">
              <ExternalLink className="mr-2 h-4 w-4" />
              View Schema
            </Button>
          </div>

          {/* Success Message */}
          {status === 'success' && (
            <div className="border-green-200 bg-green-50 border rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
              <div className="text-green-800 text-sm">
                Data successfully submitted to {title}. In a real implementation, this would be sent to the actual API endpoint.
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  const allSubmitted = Object.values(submissionStatus).every(status => status === 'success')

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Submission Preview</CardTitle>
          <CardDescription>
            Review your mapped data and submit to regulatory agencies
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{csvData.rows.length}</div>
              <div className="text-sm text-muted-foreground">Total Records</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {Object.values(fieldMapping).filter(Boolean).length}
              </div>
              <div className="text-sm text-muted-foreground">Mapped Fields</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">3</div>
              <div className="text-sm text-muted-foreground">Agencies</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="epa" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="epa">EPA GHGRP</TabsTrigger>
          <TabsTrigger value="cdp">CDP</TabsTrigger>
          <TabsTrigger value="ldeq">LDEQ</TabsTrigger>
        </TabsList>

        <TabsContent value="epa">
          <AgencySubmissionCard
            agency="epa"
            title="EPA Greenhouse Gas Reporting Program"
            description="Submit greenhouse gas emissions data to the Environmental Protection Agency"
            color="blue"
          />
        </TabsContent>

        <TabsContent value="cdp">
          <AgencySubmissionCard
            agency="cdp"
            title="Climate Disclosure Project"
            description="Report climate data for investor transparency and sustainability reporting"
            color="green"
          />
        </TabsContent>

        <TabsContent value="ldeq">
          <AgencySubmissionCard
            agency="ldeq"
            title="Louisiana Department of Environmental Quality"
            description="Submit air emissions inventory data for Louisiana regulatory compliance"
            color="orange"
          />
        </TabsContent>
      </Tabs>

      {/* Summary Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                All submissions are mock demonstrations. In production, data would be sent to actual regulatory APIs.
              </span>
            </div>
            <Button
              onClick={onSubmissionComplete}
              disabled={!allSubmitted}
              className="min-w-[200px]"
            >
              {allSubmitted ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  View Submission History
                </>
              ) : (
                'Complete All Submissions First'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}