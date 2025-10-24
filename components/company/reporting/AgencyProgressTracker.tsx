"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Target,
  Save,
  Eye,
  EyeOff
} from "lucide-react"
import Image from "next/image"
import { FieldMapping, AgencyProgress } from "./types"
import { unifiedSchema } from "@/lib/mockData/unifiedSchema"

interface AgencyProgressTrackerProps {
  fieldMapping: FieldMapping
  selectedAgencies: ('epa' | 'cdp' | 'ldeq')[]
  onAgencySelectionChange: (agencies: ('epa' | 'cdp' | 'ldeq')[]) => void
  onSaveDraft: () => void
}

export function AgencyProgressTracker({ 
  fieldMapping, 
  selectedAgencies, 
  onAgencySelectionChange,
  onSaveDraft 
}: AgencyProgressTrackerProps) {
  const [showDetails, setShowDetails] = useState(false)
  const [agencyProgress, setAgencyProgress] = useState<AgencyProgress[]>([])

  useEffect(() => {
    calculateProgress()
  }, [fieldMapping, selectedAgencies])

  const calculateProgress = () => {
    const progress: AgencyProgress[] = []
    
    selectedAgencies.forEach(agency => {
      const commonFields = unifiedSchema.filter(field => field.category === 'common')
      const agencyFields = unifiedSchema.filter(field => field.category === agency)
      const powerFields = unifiedSchema.filter(field => field.category === 'power')
      
      const allFields = [...commonFields, ...agencyFields, ...powerFields]
      const requiredFields = allFields.filter(field => field.required)
      
      const mappedFields = allFields.filter(field => fieldMapping[field.name])
      const mappedRequiredFields = requiredFields.filter(field => fieldMapping[field.name])
      const missingRequiredFields = requiredFields
        .filter(field => !fieldMapping[field.name])
        .map(field => field.label)
      
      const completionPercentage = requiredFields.length > 0 
        ? Math.round((mappedRequiredFields.length / requiredFields.length) * 100)
        : 100

      progress.push({
        agency,
        totalFields: allFields.length,
        mappedFields: mappedFields.length,
        requiredFields: requiredFields.length,
        mappedRequiredFields: mappedRequiredFields.length,
        missingRequiredFields,
        completionPercentage
      })
    })
    
    setAgencyProgress(progress)
  }

  const getAgencyInfo = (agency: 'epa' | 'cdp' | 'ldeq') => {
    const info = {
      epa: { 
        name: 'EPA GHGRP', 
        color: 'blue', 
        description: 'Environmental Protection Agency',
        logo: '/epa-logo.svg'
      },
      cdp: { 
        name: 'CDP', 
        color: 'green', 
        description: 'Climate Disclosure Project',
        logo: '/cdp-logo.svg'
      },
      ldeq: { 
        name: 'LDEQ', 
        color: 'orange', 
        description: 'Louisiana Department of Environmental Quality',
        logo: '/ldeq-logo.svg'
      }
    }
    return info[agency]
  }

  const getProgressColor = (percentage: number) => {
    if (percentage === 100) return 'text-green-600'
    if (percentage >= 75) return 'text-blue-600'
    if (percentage >= 50) return 'text-amber-600'
    return 'text-red-600'
  }

  const getProgressIcon = (percentage: number) => {
    if (percentage === 100) return <CheckCircle className="h-4 w-4 text-green-600" />
    if (percentage >= 75) return <Target className="h-4 w-4 text-blue-600" />
    if (percentage >= 50) return <Clock className="h-4 w-4 text-amber-600" />
    return <AlertCircle className="h-4 w-4 text-red-600" />
  }

  const handleAgencyToggle = (agency: 'epa' | 'cdp' | 'ldeq') => {
    const newSelection = selectedAgencies.includes(agency)
      ? selectedAgencies.filter(a => a !== agency)
      : [...selectedAgencies, agency]
    onAgencySelectionChange(newSelection)
  }

  const overallCompletion = agencyProgress.length > 0
    ? Math.round(agencyProgress.reduce((sum, p) => sum + p.completionPercentage, 0) / agencyProgress.length)
    : 0

  return (
    <div className="space-y-6">
      {/* Agency Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Agency Selection & Progress Tracking
          </CardTitle>
          <CardDescription>
            Select which agencies you want to report to and track your field mapping progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Agency Checkboxes */}
            <div className="flex gap-4 flex-wrap">
              {(['epa', 'cdp', 'ldeq'] as const).map(agency => {
                const info = getAgencyInfo(agency)
                const isSelected = selectedAgencies.includes(agency)
                const progress = agencyProgress.find(p => p.agency === agency)
                
                return (
                  <div key={agency} className="flex items-center space-x-2">
                    <Checkbox
                      id={agency}
                      checked={isSelected}
                      onCheckedChange={() => handleAgencyToggle(agency)}
                    />
                    <label htmlFor={agency} className="flex items-center gap-2 cursor-pointer">
                      <Badge variant="outline" className={`text-${info.color}-600 border-${info.color}-200 flex items-center gap-2`}>
                        <Image 
                          src={info.logo} 
                          alt={`${info.name} logo`}
                          width={16}
                          height={16}
                          className="flex-shrink-0"
                        />
                        {info.name}
                      </Badge>
                      {progress && (
                        <span className={`text-sm font-medium ${getProgressColor(progress.completionPercentage)}`}>
                          {progress.completionPercentage}%
                        </span>
                      )}
                    </label>
                  </div>
                )
              })}
            </div>

            {/* Overall Progress */}
            {selectedAgencies.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Overall Progress</span>
                  <span className={`text-sm font-bold ${getProgressColor(overallCompletion)}`}>
                    {overallCompletion}%
                  </span>
                </div>
                <Progress value={overallCompletion} className="h-2" />
                <div className="text-xs text-muted-foreground">
                  Based on required fields for selected agencies
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4">
              <Button
                onClick={onSaveDraft}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
              <Button
                onClick={() => setShowDetails(!showDetails)}
                variant="outline"
                className="flex items-center gap-2"
              >
                {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showDetails ? 'Hide' : 'Show'} Details
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Progress Table */}
      {showDetails && selectedAgencies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Field Mapping Progress by Agency</CardTitle>
            <CardDescription>
              Detailed breakdown of mapped and missing fields for each selected agency
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agency</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Mapped Fields</TableHead>
                    <TableHead>Required Fields</TableHead>
                    <TableHead>Missing Required</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agencyProgress.map((progress) => {
                    const info = getAgencyInfo(progress.agency)
                    return (
                      <TableRow key={progress.agency}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={`text-${info.color}-600 border-${info.color}-200 flex items-center gap-2`}>
                              <Image 
                                src={info.logo} 
                                alt={`${info.name} logo`}
                                width={14}
                                height={14}
                                className="flex-shrink-0"
                              />
                              {info.name}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{info.description}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              {getProgressIcon(progress.completionPercentage)}
                              <span className={`text-sm font-medium ${getProgressColor(progress.completionPercentage)}`}>
                                {progress.completionPercentage}%
                              </span>
                            </div>
                            <Progress value={progress.completionPercentage} className="h-1 w-20" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <span className="font-medium">{progress.mappedFields}</span>
                            <span className="text-muted-foreground"> / {progress.totalFields}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <span className="font-medium">{progress.mappedRequiredFields}</span>
                            <span className="text-muted-foreground"> / {progress.requiredFields}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {progress.missingRequiredFields.length > 0 ? (
                              <div className="space-y-1">
                                {progress.missingRequiredFields.slice(0, 2).map((field, index) => (
                                  <Badge key={index} variant="destructive" className="text-xs">
                                    {field}
                                  </Badge>
                                ))}
                                {progress.missingRequiredFields.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{progress.missingRequiredFields.length - 2} more
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <Badge variant="default" className="bg-green-100 text-green-800 text-xs">
                                Complete
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {progress.completionPercentage === 100 ? (
                            <Badge variant="default" className="bg-green-100 text-green-800">
                              Ready
                            </Badge>
                          ) : progress.completionPercentage >= 75 ? (
                            <Badge variant="default" className="bg-blue-100 text-blue-800">
                              Almost Ready
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-600">
                              In Progress
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
