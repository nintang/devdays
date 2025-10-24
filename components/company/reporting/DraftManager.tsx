"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  FileText, 
  Calendar, 
  Clock, 
  Trash2, 
  Download,
  Play,
  AlertCircle,
  CheckCircle
} from "lucide-react"
import { ReportingDraft } from "./types"

interface DraftManagerProps {
  drafts: ReportingDraft[]
  onLoadDraft: (draft: ReportingDraft) => void
  onDeleteDraft: (draftId: string) => void
  onExportDraft: (draft: ReportingDraft) => void
}

export function DraftManager({ 
  drafts, 
  onLoadDraft, 
  onDeleteDraft, 
  onExportDraft 
}: DraftManagerProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const getStatusBadge = (draft: ReportingDraft) => {
    if (draft.currentStep >= 4) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Ready to Submit</Badge>
    } else if (draft.currentStep >= 3) {
      return <Badge variant="default" className="bg-blue-100 text-blue-800">Validated</Badge>
    } else if (draft.currentStep >= 2) {
      return <Badge variant="default" className="bg-amber-100 text-amber-800">Mapped</Badge>
    } else {
      return <Badge variant="outline">Uploaded</Badge>
    }
  }

  const getStatusIcon = (draft: ReportingDraft) => {
    if (draft.currentStep >= 4) {
      return <CheckCircle className="h-4 w-4 text-green-600" />
    } else if (draft.currentStep >= 3) {
      return <CheckCircle className="h-4 w-4 text-blue-600" />
    } else if (draft.currentStep >= 2) {
      return <Clock className="h-4 w-4 text-amber-600" />
    } else {
      return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  const getAgencyBadges = (agencies: ('epa' | 'cdp' | 'ldeq')[]) => {
    const agencyColors: { [key: string]: string } = {
      'epa': 'bg-blue-100 text-blue-800',
      'cdp': 'bg-green-100 text-green-800',
      'ldeq': 'bg-orange-100 text-orange-800'
    }

    return agencies.map(agency => (
      <Badge key={agency} variant="outline" className={agencyColors[agency] || 'bg-gray-100 text-gray-800'}>
        {agency.toUpperCase()}
      </Badge>
    ))
  }

  const getStepDescription = (step: number) => {
    const steps = [
      'Instructions',
      'File Upload',
      'Field Mapping', 
      'Validation',
      'Submission Preview',
      'Submission History'
    ]
    return steps[step] || 'Unknown'
  }

  const filteredDrafts = drafts.filter(draft => {
    if (filterStatus === 'all') return true
    if (filterStatus === 'ready' && draft.currentStep >= 4) return true
    if (filterStatus === 'in_progress' && draft.currentStep < 4) return true
    return false
  })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Saved Drafts
          </CardTitle>
          <CardDescription>
            Manage your saved reporting drafts and continue where you left off
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filter */}
          <div className="flex gap-2 mb-4">
            <Button
              variant={filterStatus === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterStatus('all')}
            >
              All Drafts
            </Button>
            <Button
              variant={filterStatus === 'ready' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterStatus('ready')}
            >
              Ready to Submit
            </Button>
            <Button
              variant={filterStatus === 'in_progress' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterStatus('in_progress')}
            >
              In Progress
            </Button>
          </div>

          {/* Drafts Table */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File Name</TableHead>
                  <TableHead>Last Modified</TableHead>
                  <TableHead>Step</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Agencies</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrafts.map((draft) => (
                  <TableRow key={draft.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{draft.fileName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {new Date(draft.lastModified).toLocaleDateString()}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <span className="font-medium">Step {draft.currentStep}</span>
                        <div className="text-xs text-muted-foreground">
                          {getStepDescription(draft.currentStep)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(draft)}
                        {getStatusBadge(draft)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {getAgencyBadges(draft.selectedAgencies)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {draft.csvData.rows.length.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onLoadDraft(draft)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onExportDraft(draft)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDeleteDraft(draft.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredDrafts.length === 0 && (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No drafts found</h3>
              <p className="text-muted-foreground">
                {filterStatus !== 'all'
                  ? 'No drafts match your current filter'
                  : 'Start by uploading a CSV file to create your first draft'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
