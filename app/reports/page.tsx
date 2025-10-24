"use client"

import * as React from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { Button } from "@/components/ui/button"
import { EmissionsComparisonResult } from "@/lib/types/emissions"
import { ComparisonSummary } from "@/lib/types/upload"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  Building2, 
  FlaskConical,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  FileJson
} from "lucide-react"
import { toast } from "sonner"
import { 
  BarChart, 
  Bar, 
  LineChart,
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Cell
} from "recharts"
import { sourcesRanked, sourceById } from "@/lib/api"

interface ReportedFacility {
  facilityName: string
  facilityId?: string
  location: string
  sector: string
  reportedEmissions: number // tons CO2e
  reportingPeriod: string
  coordinates?: [number, number]
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = React.useState<'upload' | 'compare' | 'sample'>('upload')
  const [isLoading, setIsLoading] = React.useState(false)
  const [uploadedData, setUploadedData] = React.useState<ReportedFacility[]>([])
  const [comparisonResults, setComparisonResults] = React.useState<EmissionsComparisonResult[]>([])
  const [comparisonSummary, setComparisonSummary] = React.useState<ComparisonSummary>({
    totalFacilities: 0,
    verified: 0,
    minorDiscrepancy: 0,
    majorDiscrepancy: 0,
    notFound: 0
  })
  const [isComparing, setIsComparing] = React.useState(false)
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Add custom styles for scrolling
  const containerStyles = {
    height: 'calc(100vh - 64px)', // Account for header
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column' as const
  }

  const scrollableContentStyles = {
    flex: 1,
    overflowY: 'auto' as const,
    padding: '1.5rem'
  }

  // Generate dummy company report data
  const generateDummyData = () => {
    const dummyData: ReportedFacility[] = [
      {
        facilityName: "Big Cajun 2",
        facilityId: "LA-BC2-001",
        location: "New Roads, LA",
        sector: "power",
        reportedEmissions: 4200000, // tons CO2e
        reportingPeriod: "2024",
        coordinates: [-91.4817, 30.7219]
      },
      {
        facilityName: "Calcasieu",
        facilityId: "LA-CAL-002",
        location: "Sulphur, LA", 
        sector: "power",
        reportedEmissions: 3800000, // tons CO2e
        reportingPeriod: "2024",
        coordinates: [-93.3774, 30.2266]
      },
      {
        facilityName: "CITGO Refinery Powerhouse",
        facilityId: "LA-CRP-003",
        location: "Sulphur, LA",
        sector: "power",
        reportedEmissions: 2100000, // tons CO2e
        reportingPeriod: "2024",
        coordinates: [-93.3411, 30.2150]
      },
      {
        facilityName: "Acadia Energy Center",
        facilityId: "LA-AEC-004",
        location: "Eunice, LA",
        sector: "power",
        reportedEmissions: 1800000, // tons CO2e
        reportingPeriod: "2024",
        coordinates: [-92.4154, 30.4893]
      }
    ]
    
    setUploadedData(dummyData)
    toast.success(`Generated ${dummyData.length} dummy facility reports`)
    setActiveTab('compare')
  }

  // Download sample CSV template
  const downloadSampleCSV = () => {
    const csvContent = `facilityName,facilityId,location,sector,reportedEmissions,reportingPeriod,latitude,longitude
Nine Mile Point,NMP-001,Westwego LA,power,7800000,2024,29.9407,-90.1534
Lake Charles Power,LCP-002,West Lake LA,power,6600000,2024,30.2441,-93.2882
Acadia Energy Center,AEC-003,Eunice LA,power,5200000,2024,30.4893,-92.4154`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'emissions_report_template.csv'
    a.click()
    window.URL.revokeObjectURL(url)
    toast.success('Sample CSV template downloaded')
  }

  // Download sample JSON template
  const downloadSampleJSON = () => {
    const jsonData = {
      reportMetadata: {
        companyName: "Example Corp",
        reportingYear: 2024,
        submittedBy: "Environmental Manager",
        submissionDate: "2024-12-31"
      },
      facilities: [
        {
          facilityName: "Nine Mile Point",
          facilityId: "NMP-001",
          location: "Westwego, LA",
          sector: "power",
          reportedEmissions: 7800000,
          reportingPeriod: "2024",
          coordinates: { latitude: 29.9407, longitude: -90.1534 }
        },
        {
          facilityName: "Lake Charles Power",
          facilityId: "LCP-002",
          location: "West Lake, LA",
          sector: "power",
          reportedEmissions: 6600000,
          reportingPeriod: "2024",
          coordinates: { latitude: 30.2441, longitude: -93.2882 }
        },
        {
          facilityName: "Acadia Energy Center",
          facilityId: "AEC-003",
          location: "Eunice, LA",
          sector: "power",
          reportedEmissions: 5200000,
          reportingPeriod: "2024",
          coordinates: { latitude: 30.4893, longitude: -92.4154 }
        }
      ]
    }

    const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'emissions_report_template.json'
    a.click()
    window.URL.revokeObjectURL(url)
    toast.success('Sample JSON template downloaded')
  }

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    
    setIsLoading(true)
    try {
      // Create form data
      const formData = new FormData()
      formData.append('file', file)

      // Upload and compare
      const response = await fetch('/api/facility-research/compare', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.message || 'Failed to process file'
        
        // If we have detailed validation errors, show them
        if (errorData.details) {
          const detailedError = errorData.details
            .map((d: any) => `${d.path}: ${d.message}`)
            .join('\n')
          throw new Error(`${errorMessage}\n\nDetails:\n${detailedError}`)
        }
        
        // If we have expected columns, show them
        if (errorData.expectedColumns) {
          const columnsMessage = `\n\nExpected CSV columns:\n${errorData.expectedColumns.join(', ')}`
          throw new Error(`${errorMessage}${columnsMessage}`)
        }

        throw new Error(errorMessage)
      }

      const result = await response.json()
      
      // Update UI with results
      setComparisonResults(result.results)
      setComparisonSummary(result.summary)
      
      toast.success(`Successfully processed ${result.summary.totalFacilities} facilities`)
      setActiveTab('compare')
    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error(error.message || 'Failed to upload file')
    } finally {
      setIsLoading(false)
    }

    setSelectedFile(file)

    try {
      const text = await file.text()
      let parsedData: ReportedFacility[] = []

      if (file.name.endsWith('.csv')) {
        // Parse CSV
        const lines = text.split('\n').filter(line => line.trim())
        const headers = lines[0].split(',').map(h => h.trim())
        
        parsedData = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim())
          const obj: any = {}
          headers.forEach((header, i) => {
            obj[header] = values[i]
          })
          
          return {
            facilityName: obj.facilityName || obj.name || '',
            facilityId: obj.facilityId || obj.id || '',
            location: obj.location || obj.state || 'Louisiana',
            sector: obj.sector || 'unknown',
            reportedEmissions: parseFloat(obj.reportedEmissions || obj.emissions || '0'),
            reportingPeriod: obj.reportingPeriod || obj.year || '2024',
            coordinates: obj.latitude && obj.longitude 
              ? [parseFloat(obj.longitude), parseFloat(obj.latitude)]
              : undefined
          }
        })
      } else if (file.name.endsWith('.json')) {
        // Parse JSON
        const jsonData = JSON.parse(text)
        const facilities = jsonData.facilities || jsonData.data || (Array.isArray(jsonData) ? jsonData : [])
        
        parsedData = facilities.map((f: any) => ({
          facilityName: f.facilityName || f.name || '',
          facilityId: f.facilityId || f.id || '',
          location: f.location || f.state || 'Louisiana',
          sector: f.sector || 'unknown',
          reportedEmissions: f.reportedEmissions || f.emissions || 0,
          reportingPeriod: f.reportingPeriod || f.year || '2024',
          coordinates: f.coordinates?.latitude && f.coordinates?.longitude
            ? [f.coordinates.longitude, f.coordinates.latitude]
            : (f.longitude && f.latitude ? [f.longitude, f.latitude] : undefined)
        }))
      }

      if (parsedData.length === 0) {
        toast.error('No valid data found in file')
        return
      }

      setUploadedData(parsedData)
      toast.success(`Successfully uploaded ${parsedData.length} facilities`)
      setActiveTab('compare')
    } catch (error) {
      console.error('Error parsing file:', error)
      toast.error('Failed to parse file. Please check the format.')
    }
  }

  // Compare with Climate TRACE data
  const compareWithClimateTRACE = async () => {
    if (uploadedData.length === 0) {
      toast.error('Please upload data first')
      return
    }

    setIsComparing(true)
    toast.info('Fetching Climate TRACE data...')

    try {
      // Fetch Climate TRACE data for Louisiana
      const response = await sourcesRanked({
        query: {
          limit: 500,
          countryGroup: 'usa',
        }
      })

      if (response.error || !response.data) {
        toast.error('Failed to fetch Climate TRACE data')
        setIsComparing(false)
        return
      }

      const climateTraceData = Array.isArray(response.data) ? response.data : []
      
      // Match uploaded facilities with Climate TRACE data
      const results: EmissionsComparisonResult[] = []

      for (const facility of uploadedData) {
        // Try to find matching facility in Climate TRACE data
        // Match by name similarity, location, or coordinates
        let bestMatch: any = null
        let bestScore = 0

        for (const source of climateTraceData) {
          let score = 0
          const sourceName = source.name?.toLowerCase() || ''
          const facilityNameLower = facility.facilityName.toLowerCase()
          
          // Improved name matching
          if (facilityNameLower && sourceName) {
            // Exact match
            if (facilityNameLower === sourceName) {
              score += 100
            }
            // Substring match (either direction)
            else if (facilityNameLower.includes(sourceName) || sourceName.includes(facilityNameLower)) {
              score += 60
            }
            // Partial word matching
            else {
              const facilityWords = facilityNameLower.split(/[\s,.-]+/).filter(w => w.length > 2)
              const sourceWords = sourceName.split(/[\s,.-]+/).filter(w => w.length > 2)
              
              let wordMatches = 0
              for (const fWord of facilityWords) {
                for (const sWord of sourceWords) {
                  if (fWord === sWord) {
                    wordMatches += 2
                  } else if (fWord.includes(sWord) || sWord.includes(fWord)) {
                    wordMatches += 1
                  }
                }
              }
              
              if (wordMatches > 0) {
                score += Math.min(wordMatches * 8, 50) // Cap at 50 points
              }
            }
          }
          
          // Sector match
          if (facility.sector && source.sector) {
            const sectorMap: { [key: string]: string[] } = {
              'oil-and-gas': ['oil-and-gas', 'fossil-fuel-operations'],
              'power': ['power', 'electricity-generation'],
              'manufacturing': ['manufacturing', 'industrial', 'cement', 'steel'],
              'waste': ['waste', 'waste-management'],
              'transportation': ['transportation', 'transport']
            }
            
            const facilitySector = facility.sector.toLowerCase()
            const sourceSector = source.sector.toLowerCase()
            
            if (facilitySector === sourceSector) {
              score += 40
            } else if (sectorMap[facilitySector]?.includes(sourceSector)) {
              score += 25
            }
          }
          
          // Country match
          if (source.country) {
            if (source.country.toLowerCase() === 'usa' || source.country.toLowerCase() === 'us') {
              score += 30
            }
          }

          if (score > bestScore) {
            bestScore = score
            bestMatch = source
          }
        }

        if (bestMatch && bestScore > 15) { // Lowered threshold for better matching
          const climateTraceEmissions = bestMatch.emissionsQuantity || 0
          const difference = facility.reportedEmissions - climateTraceEmissions
          const percentageDiff = climateTraceEmissions > 0 
            ? (difference / climateTraceEmissions) * 100 
            : 0

          let status: EmissionsComparisonResult['discrepancy']['status'] = 'verified'
          if (Math.abs(percentageDiff) > 20) {
            status = 'major_discrepancy'
          } else if (Math.abs(percentageDiff) > 5) {
            status = 'minor_discrepancy'
          }

          results.push({
            facility_id: facility.facilityId || '',
            facility_name: facility.facilityName,
            reported_emissions: {
              co2e: facility.reportedEmissions,
              breakdown: {
                co2: facility.reportedEmissions, // Assuming all emissions are CO2 if not specified
                ch4: 0,
                n2o: 0
              }
            },
            climate_trace_emissions: {
              co2e: climateTraceEmissions
            },
            discrepancy: {
              absolute: difference,
              percentage: percentageDiff,
              status
            },
            sector: bestMatch.sector || '',
            period: {
              start: facility.reportingPeriod,
              end: facility.reportingPeriod
            }
          })
        } else {
          results.push({
            facility_id: facility.facilityId || '',
            facility_name: facility.facilityName,
            reported_emissions: {
              co2e: facility.reportedEmissions,
              breakdown: {
                co2: facility.reportedEmissions, // Assuming all emissions are CO2 if not specified
                ch4: 0,
                n2o: 0
              }
            },
            climate_trace_emissions: {
              co2e: 0
            },
            discrepancy: {
              absolute: facility.reportedEmissions,
              percentage: 0,
              status: 'not_found'
            },
            sector: '',
            period: {
              start: facility.reportingPeriod,
              end: facility.reportingPeriod
            }
          })
        }
      }

      setComparisonResults(results)
      toast.success(`Comparison complete! Analyzed ${results.length} facilities`)
    } catch (error) {
      console.error('Error comparing data:', error)
      toast.error('Failed to compare data')
    } finally {
      setIsComparing(false)
    }
  }

  const getStatusBadge = (status: EmissionsComparisonResult['discrepancy']['status']) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" />Verified</Badge>
      case 'minor_discrepancy':
        return <Badge className="bg-yellow-500"><AlertTriangle className="w-3 h-3 mr-1" />Minor Diff</Badge>
      case 'major_discrepancy':
        return <Badge className="bg-red-500"><AlertTriangle className="w-3 h-3 mr-1" />Major Diff</Badge>
      case 'not_found':
        return <Badge variant="outline">Not Found</Badge>
    }
  }

  // Prepare chart data
  const chartData = comparisonResults.map(r => ({
    name: r.facility_name.substring(0, 20),
    reported: Math.round(r.reported_emissions.co2e / 1000), // Convert to K tons
    climateTRACE: Math.round(r.climate_trace_emissions.co2e / 1000),
  }))

  const scatterData = comparisonResults
      .filter(r => r.discrepancy.status !== 'not_found')
    .map(r => ({
      x: Math.round(r.climate_trace_emissions.co2e / 1000),
      y: Math.round(r.reported_emissions.co2e / 1000),
      name: r.facility_name,
      status: r.discrepancy.status
    }))

  return (
    <LayoutWrapper activePage="reports" title="Reports">
      <div style={containerStyles}>
        <div className="p-4 md:p-8 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Emissions Reports</h2>
              <p className="text-muted-foreground">
                Upload and compare facility emissions data with Climate TRACE
              </p>
            </div>
          </div>
        </div>
        <div style={scrollableContentStyles}>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList>
            <TabsTrigger value="upload">
              <Upload className="w-4 h-4 mr-2" />
              Upload Data
            </TabsTrigger>
            <TabsTrigger value="compare" disabled={uploadedData.length === 0}>
              <FlaskConical className="w-4 h-4 mr-2" />
              Compare & Analyze
            </TabsTrigger>
            <TabsTrigger value="sample">
              <Download className="w-4 h-4 mr-2" />
              Sample Data
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Company Employee
                  </CardTitle>
                  <CardDescription>
                    Upload your facility emissions reports for transparency verification
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Upload Report (CSV or JSON)</Label>
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.json"
                      onChange={handleFileUpload}
                    />
                    {selectedFile && (
                      <p className="text-sm text-muted-foreground">
                        Selected: {selectedFile.name}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={downloadSampleCSV} variant="outline" size="sm">
                      <FileSpreadsheet className="w-4 h-4 mr-2" />
                      Download CSV Template
                    </Button>
                    <Button onClick={downloadSampleJSON} variant="outline" size="sm">
                      <FileJson className="w-4 h-4 mr-2" />
                      Download JSON Template
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FlaskConical className="w-5 h-5" />
                    Researcher
                  </CardTitle>
                  <CardDescription>
                    Upload datasets to compare multiple facilities or locations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Upload Dataset (CSV or JSON)</Label>
                    <Input
                      type="file"
                      accept=".csv,.json"
                      onChange={handleFileUpload}
                    />
                  </div>
                  <Button onClick={generateDummyData} variant="secondary" className="w-full">
                    Generate Sample Data
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Generate dummy data to test the comparison feature
                  </p>
                </CardContent>
              </Card>
            </div>

            {uploadedData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Uploaded Facilities ({uploadedData.length})</CardTitle>
                  <CardDescription>Review your uploaded data before comparison</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {uploadedData.map((facility, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{facility.facilityName}</p>
                          <p className="text-sm text-muted-foreground">
                            {facility.location} • {facility.sector} • {(facility.reportedEmissions / 1000).toFixed(0)}K tons CO2e
                          </p>
                        </div>
                        <Badge variant="outline">{facility.reportingPeriod}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Compare Tab */}
          <TabsContent value="compare" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Transparency Verification</CardTitle>
                <CardDescription>
                  Compare your reported emissions with Climate TRACE independent satellite data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={compareWithClimateTRACE} 
                  disabled={isComparing || uploadedData.length === 0}
                  className="w-full"
                >
                  {isComparing ? 'Comparing...' : 'Compare with Climate TRACE'}
                </Button>
              </CardContent>
            </Card>

            {comparisonResults.length > 0 && (
              <>
                <div className="grid gap-4 md:grid-cols-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Total Facilities</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{comparisonResults.length}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-green-600">Verified</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {comparisonResults.filter(r => r.discrepancy.status === 'verified').length}
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-yellow-600">Minor Discrepancy</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {comparisonResults.filter(r => r.discrepancy.status === 'minor_discrepancy').length}
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-red-600">Major Discrepancy</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {comparisonResults.filter(r => r.discrepancy.status === 'major_discrepancy').length}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Comparison Results</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {comparisonResults.map((result, idx) => (
                        <div key={idx} className="p-4 border rounded-lg space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{result.facility_name}</p>
                              <p className="text-sm text-muted-foreground">
                                Reported: {(result.reported_emissions.co2e / 1000).toFixed(0)}K tons • 
                                Climate TRACE: {(result.climate_trace_emissions.co2e / 1000).toFixed(0)}K tons
                              </p>
                            </div>
                            {getStatusBadge(result.discrepancy.status)}
                          </div>
                          {result.discrepancy.status !== 'not_found' && (
                            <div className="flex items-center gap-2 text-sm">
                              {result.discrepancy.absolute > 0 ? (
                                <>
                                  <TrendingUp className="w-4 h-4 text-red-500" />
                                  <span className="text-red-600">
                                    +{(result.discrepancy.absolute / 1000).toFixed(0)}K tons ({result.discrepancy.percentage.toFixed(1)}% higher than Climate TRACE)
                                  </span>
                                </>
                              ) : result.discrepancy.absolute < 0 ? (
                                <>
                                  <TrendingDown className="w-4 h-4 text-green-500" />
                                  <span className="text-green-600">
                                    {(result.discrepancy.absolute / 1000).toFixed(0)}K tons ({Math.abs(result.discrepancy.percentage).toFixed(1)}% lower than Climate TRACE)
                                  </span>
                                </>
                              ) : (
                                <span className="text-green-600">Perfect match!</span>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Reported vs Climate TRACE Emissions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart 
                        data={chartData}
                        margin={{
                          top: 20,
                          right: 30,
                          left: 20,
                          bottom: 70
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="name" 
                          angle={-45} 
                          textAnchor="end" 
                          height={100}
                          interval={0}
                          tick={{
                            fontSize: 12,
                            dy: 25
                          }}
                        />
                        <YAxis 
                          label={{ 
                            value: 'Emissions (K tons CO2e)', 
                            angle: -90, 
                            position: 'insideLeft',
                            offset: -10
                          }}
                          tickFormatter={(value) => value.toLocaleString()}
                        />
                        <Tooltip 
                          formatter={(value) => [value.toLocaleString(), 'Emissions (K tons CO2e)']}
                        />
                        <Legend verticalAlign="top" height={36} />
                        <Bar dataKey="reported" fill="#3b82f6" name="Reported" />
                        <Bar dataKey="climateTRACE" fill="#10b981" name="Climate TRACE" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {scatterData.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Transparency Scatter Plot</CardTitle>
                      <CardDescription>
                        Points near the diagonal line indicate good agreement between reported and Climate TRACE data
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={400}>
                        <ScatterChart>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            type="number" 
                            dataKey="x" 
                            name="Climate TRACE"
                            label={{ value: 'Climate TRACE (K tons CO2e)', position: 'insideBottom', offset: -5 }}
                          />
                          <YAxis 
                            type="number" 
                            dataKey="y" 
                            name="Reported"
                            label={{ value: 'Reported (K tons CO2e)', angle: -90, position: 'insideLeft' }}
                          />
                          <Tooltip 
                            cursor={{ strokeDasharray: '3 3' }}
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload
                                return (
                                  <div className="bg-background border rounded-lg p-3 shadow-lg">
                                    <p className="font-medium">{data.name}</p>
                                    <p className="text-sm">Climate TRACE: {data.x}K tons</p>
                                    <p className="text-sm">Reported: {data.y}K tons</p>
                                  </div>
                                )
                              }
                              return null
                            }}
                          />
                          <Scatter name="Facilities" data={scatterData}>
                            {scatterData.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={
                                  entry.status === 'verified' ? '#10b981' :
                                  entry.status === 'minor_discrepancy' ? '#f59e0b' :
                                  '#ef4444'
                                }
                              />
                            ))}
                          </Scatter>
                          {/* Reference line (y=x) */}
                          <Line 
                            type="linear" 
                            dataKey="x" 
                            stroke="#94a3b8" 
                            strokeDasharray="5 5" 
                            dot={false}
                            name="Perfect Agreement"
                          />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>

          {/* Sample Data Tab */}
          <TabsContent value="sample" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Download Sample Templates</CardTitle>
                <CardDescription>
                  Get started with pre-formatted templates for your emissions reports
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">CSV Format</CardTitle>
                      <CardDescription>Comma-separated values file</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        Perfect for Excel or Google Sheets. Includes columns for facility name, 
                        location, emissions, and coordinates.
                      </p>
                      <Button onClick={downloadSampleCSV} variant="outline" className="w-full">
                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                        Download CSV Template
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">JSON Format</CardTitle>
                      <CardDescription>Structured data format</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        Ideal for API integrations and automated reporting. Includes metadata 
                        and nested facility objects.
                      </p>
                      <Button onClick={downloadSampleJSON} variant="outline" className="w-full">
                        <FileJson className="w-4 h-4 mr-2" />
                        Download JSON Template
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Field Descriptions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="grid grid-cols-2 gap-2 pb-2 border-b">
                        <span className="font-medium">Field</span>
                        <span className="font-medium">Description</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">facilityName</span>
                        <span>Name of the facility</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">facilityId</span>
                        <span>Unique identifier (optional)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">location</span>
                        <span>State or region name</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">sector</span>
                        <span>Industry sector (power, manufacturing, etc.)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">reportedEmissions</span>
                        <span>Total emissions in tons CO2e</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">reportingPeriod</span>
                        <span>Year or period (e.g., "2024")</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-muted-foreground">latitude/longitude</span>
                        <span>Geographic coordinates (optional)</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        </div>
      </div>
    </LayoutWrapper>
  )
}
