"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, CheckCircle, Info } from "lucide-react"
import { CSVData, FieldMapping } from "./types"
import { unifiedSchema, schemaCategories } from "@/lib/mockData/unifiedSchema"

interface SchemaMapperProps {
  csvData: CSVData
  onMappingComplete: (mapping: FieldMapping) => void
}

export function SchemaMapper({ csvData, onMappingComplete }: SchemaMapperProps) {
  const [mapping, setMapping] = useState<FieldMapping>({})
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const getFieldsByCategory = (category: string) => {
    if (category === 'all') {
      return unifiedSchema
    }
    return unifiedSchema.filter(field => field.category === category)
  }

  const handleMappingChange = (schemaField: string, csvHeader: string) => {
    setMapping(prev => ({
      ...prev,
      [schemaField]: csvHeader === 'skip' ? '' : csvHeader
    }))
  }

  const getMappedCount = () => {
    return Object.keys(mapping).length
  }

  const getRequiredMappedCount = () => {
    const requiredFields = unifiedSchema.filter(field => field.required)
    return requiredFields.filter(field => mapping[field.name]).length
  }

  const getTotalRequiredCount = () => {
    return unifiedSchema.filter(field => field.required).length
  }

  const getUnmappedRequiredFields = () => {
    const requiredFields = unifiedSchema.filter(field => field.required)
    return requiredFields.filter(field => !mapping[field.name])
  }

  const isMappingComplete = () => {
    const requiredFields = unifiedSchema.filter(field => field.required)
    return requiredFields.every(field => mapping[field.name])
  }

  const handleContinue = () => {
    if (isMappingComplete()) {
      onMappingComplete(mapping)
    }
  }

  const autoMapFields = () => {
    const autoMapping: FieldMapping = {}
    
    unifiedSchema.forEach(field => {
      // Try to find a matching CSV header
      const csvHeader = csvData.headers.find(header => {
        const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '')
        const normalizedField = field.name.toLowerCase().replace(/[^a-z0-9]/g, '')
        
        // Exact match
        if (normalizedHeader === normalizedField) return true
        
        // Partial match for common patterns
        if (normalizedHeader.includes(normalizedField) || normalizedField.includes(normalizedHeader)) {
          return true
        }
        
        // Special cases for common field names
        const specialMappings: { [key: string]: string[] } = {
          'company_name': ['company', 'name', 'facility_name'],
          'facility_name': ['facility', 'plant', 'site'],
          'reporting_year': ['year', 'reporting_year', 'data_year'],
          'emissions_CO2e_metric_tons': ['co2', 'emissions', 'co2e', 'metric_tons']
        }
        
        const specialCases = specialMappings[field.name]
        if (specialCases) {
          return specialCases.some(case_ => normalizedHeader.includes(case_))
        }
        
        return false
      })
      
      if (csvHeader) {
        autoMapping[field.name] = csvHeader
      }
    })
    
    setMapping(autoMapping)
  }

  const fieldsToShow = getFieldsByCategory(selectedCategory)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Field Mapping</CardTitle>
          <CardDescription>
            Map your CSV columns to Vera's unified reporting schema fields
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="font-medium">Mapped:</span> {getMappedCount()} / {unifiedSchema.length}
              </div>
              <div className="text-sm">
                <span className="font-medium">Required:</span> {getRequiredMappedCount()} / {getTotalRequiredCount()}
              </div>
            </div>
            <Button variant="outline" onClick={autoMapFields}>
              Auto-Map Fields
            </Button>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
            >
              All Fields
            </Button>
            {schemaCategories.map(category => (
              <Button
                key={category.key}
                variant={selectedCategory === category.key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category.key)}
              >
                {category.label}
              </Button>
            ))}
          </div>

          {/* Mapping Interface */}
          <div className="space-y-4">
            {fieldsToShow.map((field) => (
              <div key={field.name} className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <label className="font-medium">{field.label}</label>
                    {field.required && (
                      <Badge variant="destructive" className="text-xs">Required</Badge>
                    )}
                    <Badge variant="outline" className="text-xs">{field.category}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {field.description}
                  </p>
                  <code className="text-xs text-muted-foreground bg-muted px-1 py-0.5 rounded">
                    {field.name}
                  </code>
                </div>
                
                <div className="space-y-1">
                  <label className="text-sm font-medium">CSV Column</label>
                  <Select
                    value={mapping[field.name] || 'skip'}
                    onValueChange={(value) => handleMappingChange(field.name, value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select CSV column..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="skip">-- Skip this field --</SelectItem>
                      {csvData.headers.map((header) => (
                        <SelectItem key={header} value={header}>
                          {header}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>

          {/* Validation Summary */}
          <Separator className="my-6" />
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {isMappingComplete() ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-green-600 font-medium">All required fields mapped</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <span className="text-amber-600 font-medium">Required fields missing</span>
                </>
              )}
            </div>

            {!isMappingComplete() && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  The following required fields need to be mapped:
                </p>
                <div className="flex flex-wrap gap-2">
                  {getUnmappedRequiredFields().map(field => (
                    <Badge key={field.name} variant="outline" className="text-xs">
                      {field.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4" />
              <span>
                Optional fields can be skipped. They will be excluded from the final submission.
              </span>
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <Button
              onClick={handleContinue}
              disabled={!isMappingComplete()}
              className="flex-1"
            >
              Continue to Validation
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
