"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { 
  Download, 
  Eye, 
  Trash2, 
  FileText, 
  Calendar, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  XCircle,
  Search,
  ExternalLink
} from "lucide-react"
import { mockUploadHistory } from "@/lib/mockData/unifiedSchema"
import { ReportingDraft } from "./types"
import { useRouter } from "next/navigation"

interface UploadHistoryProps {
  onLoadDraft?: (draft: ReportingDraft) => void
}

export function UploadHistory({ onLoadDraft }: UploadHistoryProps) {
  const router = useRouter()
  const [uploads] = useState(mockUploadHistory)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterAgency, setFilterAgency] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'validated':
        return <CheckCircle className="h-4 w-4 text-blue-600" />
      case 'processing':
        return <Clock className="h-4 w-4 text-amber-600" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
        return <Badge variant="default" className="bg-green-100 text-green-800">Submitted</Badge>
      case 'validated':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Validated</Badge>
      case 'processing':
        return <Badge variant="default" className="bg-amber-100 text-amber-800">Processing</Badge>
      case 'error':
        return <Badge variant="destructive">Error</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const getAgencyBadges = (agencies: string[]) => {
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

  const filteredUploads = uploads.filter(upload => {
    const matchesStatus = filterStatus === 'all' || upload.status === filterStatus
    const matchesAgency = filterAgency === 'all' || upload.agencies.includes(filterAgency as any)
    const matchesSearch = searchTerm === '' || upload.fileName.toLowerCase().includes(searchTerm.toLowerCase())
    
    return matchesStatus && matchesAgency && matchesSearch
  })

  const getStats = () => {
    const total = uploads.length
    const submitted = uploads.filter(u => u.status === 'submitted').length
    const processing = uploads.filter(u => u.status === 'processing').length
    const errors = uploads.filter(u => u.status === 'error').length

    return { total, submitted, processing, errors }
  }

  const stats = getStats()

  const handleViewFullHistory = () => {
    router.push('/reporting/history')
  }

  return (
    <div className="space-y-6 px-4 lg:px-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Total Uploads</span>
            </div>
            <div className="text-2xl font-bold mt-2">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">Submitted</span>
            </div>
            <div className="text-2xl font-bold mt-2 text-green-600">{stats.submitted}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-medium">Processing</span>
            </div>
            <div className="text-2xl font-bold mt-2 text-amber-600">{stats.processing}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium">Errors</span>
            </div>
            <div className="text-2xl font-bold mt-2 text-red-600">{stats.errors}</div>
          </CardContent>
        </Card>
      </div>

      {/* Upload History Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Upload History</CardTitle>
              <CardDescription>
                View and manage your past data uploads and submissions
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={handleViewFullHistory}
              className="flex items-center gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              View Full History
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by filename..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="validated">Validated</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterAgency} onValueChange={setFilterAgency}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Filter by agency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agencies</SelectItem>
                <SelectItem value="epa">EPA</SelectItem>
                <SelectItem value="cdp">CDP</SelectItem>
                <SelectItem value="ldeq">LDEQ</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File Name</TableHead>
                  <TableHead>Upload Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Agencies</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUploads.map((upload) => (
                  <TableRow key={upload.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{upload.fileName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{new Date(upload.uploadDate).toLocaleDateString()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(upload.status)}
                        {getStatusBadge(upload.status)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>{upload.recordCount.toLocaleString()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {getAgencyBadges(upload.agencies)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredUploads.length === 0 && (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No uploads found</h3>
              <p className="text-muted-foreground">
                {searchTerm || filterStatus !== 'all' || filterAgency !== 'all'
                  ? 'Try adjusting your search or filter criteria'
                  : 'Start by uploading your first CSV file'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}