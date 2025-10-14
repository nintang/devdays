"use client"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { US_STATES, AdminArea } from "@/lib/utils/climate-functions"

export type ViewMode = "multi-state" | "parish"

export interface DashboardFiltersProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  selectedRegion: string | null
  selectedAdminId: string | null
  onRegionChange: (region: string | null, adminId: string | null) => void
  selectedSector: string | null
  onSectorChange: (sector: string | null) => void
  parishes: AdminArea[]
  loadingParishes: boolean
}

const SECTORS = [
  { value: null, label: "All Sectors" },
  { value: "electricity-generation", label: "Power Generation" },
  { value: "petroleum-refining", label: "Petroleum Refining" },
  { value: "oil-and-gas", label: "Oil & Gas" },
  { value: "chemicals", label: "Chemicals" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "transportation", label: "Transportation" },
  { value: "agriculture", label: "Agriculture" },
  { value: "waste", label: "Waste" },
]

export function DashboardFilters({
  viewMode,
  onViewModeChange,
  selectedRegion,
  onRegionChange,
  selectedSector,
  onSectorChange,
  parishes,
  loadingParishes,
}: DashboardFiltersProps) {
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Button
            variant={viewMode === "multi-state" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              onViewModeChange("multi-state")
              onRegionChange("Louisiana", null)
            }}
          >
            Multi-State View
          </Button>
          <Button
            variant={viewMode === "parish" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              onViewModeChange("parish")
              // Will be set when parishes load
            }}
            disabled={viewMode === "parish" && loadingParishes}
          >
            Louisiana Parishes
          </Button>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Select 
            value={selectedRegion || "louisiana"} 
            onValueChange={(value) => {
              if (viewMode === "multi-state") {
                onRegionChange(value, null)
              } else {
                const parish = parishes.find(p => p.Name === value)
                onRegionChange(value, parish?.Id || null)
              }
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select region..." />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {viewMode === "multi-state" ? (
                US_STATES.map((state) => (
                  <SelectItem key={state} value={state}>
                    {state}
                  </SelectItem>
                ))
              ) : loadingParishes ? (
                <SelectItem value="loading" disabled>Loading parishes...</SelectItem>
              ) : (
                parishes.map((parish) => (
                  <SelectItem key={parish.Id} value={parish.Name}>
                    {parish.Name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>

          <Select 
            value={selectedSector || "all"} 
            onValueChange={(value) => onSectorChange(value === "all" ? null : value)}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select sector..." />
            </SelectTrigger>
            <SelectContent>
              {SECTORS.map((sector) => (
                <SelectItem 
                  key={sector.value || "all"} 
                  value={sector.value || "all"}
                >
                  {sector.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}

