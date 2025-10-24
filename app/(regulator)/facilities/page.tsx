"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FacilitiesTable } from "@/components/regulator/FacilitiesTable"

function FacilitiesView() {
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const [selectedSector, setSelectedSector] = useState<string>("power");

  return (
    <div className="space-y-6 px-4 md:px-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Facilities Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Year:</label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2023">2023</SelectItem>
                  <SelectItem value="2022">2022</SelectItem>
                  <SelectItem value="2021">2021</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Sector:</label>
              <Select value={selectedSector} onValueChange={setSelectedSector}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="power">Power</SelectItem>
                  <SelectItem value="oil_and_gas">Oil & Gas</SelectItem>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="transportation">Transportation</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Facilities Table */}
      <FacilitiesTable 
        selectedYear={selectedYear}
        selectedSector={selectedSector}
      />
    </div>
  );
}

function FacilitiesContent() {
  return (
    <LayoutWrapper 
      activePage="facilities" 
      title="Facilities"
      breadcrumbs={[
        { label: "Facilities" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <FacilitiesView />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function FacilitiesPage() {
  return <FacilitiesContent />
}
