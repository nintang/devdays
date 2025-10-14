"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Asset, getAssetEmissions, getAssetCoordinates, getAssetName, getAssetSector, formatEmissions } from "@/lib/utils/climate-functions"
import { Badge } from "@/components/ui/badge"

type FacilityFilter = "all" | "power" | "refining" | "chemical" | "top10"

interface DashboardFacilityTableProps {
  assets: Asset[]
  isLoading?: boolean
}

export function DashboardFacilityTable({ assets, isLoading = false }: DashboardFacilityTableProps) {
  const [activeFilter, setActiveFilter] = React.useState<FacilityFilter>("all")
  const [sortBy, setSortBy] = React.useState<"name" | "emissions">("emissions")

  const filteredAssets = React.useMemo(() => {
    let filtered = [...assets]

    // Apply facility type filter
    if (activeFilter === "power") {
      filtered = filtered.filter((asset) => {
        const sector = getAssetSector(asset).toLowerCase()
        return sector.includes("electricity") || sector.includes("power")
      })
    } else if (activeFilter === "refining") {
      filtered = filtered.filter((asset) => {
        const sector = getAssetSector(asset).toLowerCase()
        return sector.includes("refin") || sector.includes("petroleum")
      })
    } else if (activeFilter === "chemical") {
      filtered = filtered.filter((asset) => {
        const sector = getAssetSector(asset).toLowerCase()
        return sector.includes("chemical") || sector.includes("manufacturing")
      })
    } else if (activeFilter === "top10") {
      filtered = filtered
        .sort((a, b) => getAssetEmissions(b) - getAssetEmissions(a))
        .slice(0, 10)
    }

    // Sort
    if (sortBy === "emissions") {
      filtered.sort((a, b) => getAssetEmissions(b) - getAssetEmissions(a))
    } else {
      filtered.sort((a, b) => getAssetName(a).localeCompare(getAssetName(b)))
    }

    return filtered
  }, [assets, activeFilter, sortBy])

  if (isLoading) {
    return (
      <div className="space-y-4 px-4 lg:px-6">
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-9 w-24" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-4 px-4 lg:px-6">
      <div className="flex flex-wrap gap-2">
        <Button
          variant={activeFilter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("all")}
        >
          All Facilities ({assets.length})
        </Button>
        <Button
          variant={activeFilter === "power" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("power")}
        >
          Power Plants
        </Button>
        <Button
          variant={activeFilter === "refining" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("refining")}
        >
          Refineries
        </Button>
        <Button
          variant={activeFilter === "chemical" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("chemical")}
        >
          Chemical/Manufacturing
        </Button>
        <Button
          variant={activeFilter === "top10" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("top10")}
        >
          Top 10 Emitters
        </Button>
      </div>

      <div className="rounded-lg border overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <Table>
            <TableHeader className="bg-muted sticky top-0 z-10">
            <TableRow>
              <TableHead 
                className="cursor-pointer hover:bg-muted/80"
                onClick={() => setSortBy("name")}
              >
                Facility Name {sortBy === "name" && "↕"}
              </TableHead>
              <TableHead>Sector</TableHead>
              <TableHead 
                className="text-right cursor-pointer hover:bg-muted/80"
                onClick={() => setSortBy("emissions")}
              >
                Emissions {sortBy === "emissions" && "↕"}
              </TableHead>
              <TableHead className="text-right">Coordinates</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAssets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  No facilities match the selected filter
                </TableCell>
              </TableRow>
            ) : (
              filteredAssets.slice(0, 50).map((asset, index) => {
                const coords = getAssetCoordinates(asset)
                const emissions = getAssetEmissions(asset)
                const name = getAssetName(asset)
                const sector = getAssetSector(asset)
                const assetId = asset.id || asset.Id || `asset-${index}`

                return (
                  <TableRow key={assetId} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {sector.replace(/-/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatEmissions(emissions)} tons CO₂e
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                      {coords[1].toFixed(4)}, {coords[0].toFixed(4)}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
        </div>
      </div>

      {filteredAssets.length > 50 && (
        <p className="text-sm text-muted-foreground text-center">
          Showing 50 of {filteredAssets.length} facilities
        </p>
      )}
    </div>
  )
}

