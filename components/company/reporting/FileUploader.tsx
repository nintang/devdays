"use client"

import { useState, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Upload, FileText, AlertCircle, CheckCircle } from "lucide-react"
import { CSVData } from "./types"

interface FileUploaderProps {
  onUpload: (data: CSVData) => void
}

export function FileUploader({ onUpload }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [csvData, setCsvData] = useState<CSVData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = e.dataTransfer.files
    if (files && files[0]) {
      handleFile(files[0])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      handleFile(files[0])
    }
  }

  const parseCSV = (text: string): CSVData => {
    const lines = text.split('\n').filter(line => line.trim())
    if (lines.length === 0) {
      throw new Error('CSV file is empty')
    }

    const headers = lines[0].split(',').map(header => header.trim().replace(/"/g, ''))
    const rows = lines.slice(1, 6).map(line => { // Only show first 5 rows for preview
      const values = line.split(',').map(value => value.trim().replace(/"/g, ''))
      const row: any = {}
      headers.forEach((header, index) => {
        row[header] = values[index] || ''
      })
      return row
    })

    return { headers, rows }
  }

  const handleFile = async (file: File) => {
    setError(null)
    setSelectedFile(file)
    setIsProcessing(true)

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file')
      setIsProcessing(false)
      return
    }

    try {
      const text = await file.text()
      const data = parseCSV(text)
      setCsvData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleUpload = () => {
    if (csvData) {
      onUpload(csvData)
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setCsvData(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload CSV File</CardTitle>
          <CardDescription>
            Upload your emissions data CSV file to begin the mapping process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer relative ${
              dragActive
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/50"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Upload Emissions Data Report</h3>
              <p className="text-muted-foreground">
                Drop your CSV emissions report here or click to browse and select a file
              </p>
              <p className="text-xs text-muted-foreground">
                Supported format: CSV files with emissions data
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileInput}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          {selectedFile && (
            <div className="mt-4 p-4 border rounded-lg bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                <span className="font-medium">{selectedFile.name}</span>
                <Badge variant="outline">{selectedFile.size.toLocaleString()} bytes</Badge>
              </div>
              {isProcessing && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  Processing file...
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 border border-destructive/50 rounded-lg bg-destructive/10">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">Error</span>
              </div>
              <p className="text-sm text-destructive mt-1">{error}</p>
            </div>
          )}

          {csvData && !error && (
            <div className="mt-4 p-4 border border-green-200 rounded-lg bg-green-50">
              <div className="flex items-center gap-2 text-green-700 mb-3">
                <CheckCircle className="h-4 w-4" />
                <span className="font-medium">File parsed successfully</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Headers:</span> {csvData.headers.length}
                </div>
                <div>
                  <span className="font-medium">Preview rows:</span> {csvData.rows.length}
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-6">
            {csvData && !error && (
              <Button onClick={handleUpload} className="flex-1">
                Continue to Field Mapping
              </Button>
            )}
            {selectedFile && (
              <Button variant="outline" onClick={handleReset}>
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* CSV Preview */}
      {csvData && !error && (
        <Card>
          <CardHeader>
            <CardTitle>CSV Preview</CardTitle>
            <CardDescription>
              First 5 rows of your uploaded CSV file
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {csvData.headers.map((header, index) => (
                      <TableHead key={index} className="min-w-[120px]">
                        {header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {csvData.rows.map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {csvData.headers.map((header, colIndex) => (
                        <TableCell key={colIndex} className="max-w-[200px] truncate">
                          {row[header]}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export { FileUploader }