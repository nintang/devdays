"use client"

import * as React from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { SectorBreakdown, formatEmissions } from "@/lib/utils/climate-functions"

export const description = "An interactive area chart"

interface ChartAreaInteractiveProps {
  sectorData: SectorBreakdown[]
  isLoading?: boolean
  regionName?: string
}

export function ChartAreaInteractive({ 
  sectorData, 
  isLoading = false,
  regionName = "Louisiana" 
}: ChartAreaInteractiveProps) {
  if (isLoading) {
    return (
      <Card className="@container/card">
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          <Skeleton className="h-[250px] w-full" />
        </CardContent>
      </Card>
    )
  }

  const topSectors = sectorData.slice(0, 5) // Show top 5 sectors

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Emissions by Sector</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            {regionName} - Top emitting sectors by CO₂ output
          </span>
          <span className="@[540px]/card:hidden">Top sectors - {regionName}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {topSectors.length === 0 ? (
          <div className="flex items-center justify-center h-[250px] text-muted-foreground">
            No emissions data available for this region
          </div>
        ) : (
          <div className="space-y-4">
            {topSectors.map((sector) => {
              const percentage = sectorData.length > 0
                ? (sector.emissions / sectorData.reduce((sum, s) => sum + s.emissions, 0)) * 100
                : 0
              
              return (
                <div key={sector.sector} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div 
                        className="h-3 w-3 rounded-full" 
                        style={{ backgroundColor: sector.color }}
                      />
                      <span className="font-medium capitalize">
                        {sector.sector.replace(/-/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">
                        {formatEmissions(sector.emissions)} tons
                      </span>
                      <span className="text-muted-foreground min-w-[3rem] text-right">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: sector.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
