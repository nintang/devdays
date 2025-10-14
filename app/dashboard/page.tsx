"use client"

import * as React from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { SectionCards } from "@/components/section-cards"
import { DashboardFilters, ViewMode } from "@/components/dashboard-filters"
import { DashboardFacilityTable } from "@/components/dashboard-facility-table"
import { 
  Asset, 
  AdminArea,
  calculateTotalEmissions, 
  getSectorBreakdown, 
  calculateCCUSOpportunity 
} from "@/lib/utils/climate-functions"
import { getAssets, searchAdmins } from "@/lib/api"

export default function Page() {
  const [viewMode, setViewMode] = React.useState<ViewMode>("multi-state")
  const [selectedRegion, setSelectedRegion] = React.useState<string | null>("Louisiana")
  const [selectedAdminId, setSelectedAdminId] = React.useState<string | null>(null)
  const [selectedSector, setSelectedSector] = React.useState<string | null>(null)
  
  const [assets, setAssets] = React.useState<Asset[]>([])
  const [parishes, setParishes] = React.useState<AdminArea[]>([])
  const [stateAdminIds, setStateAdminIds] = React.useState<Record<string, string>>({})
  const [loadingAssets, setLoadingAssets] = React.useState(true)
  const [loadingParishes, setLoadingParishes] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Fetch Louisiana state admin ID on mount
  React.useEffect(() => {
    console.log("Fetching Louisiana state admin ID...")
    searchAdmins({
      query: {
        limit: 1,
        name: "Louisiana",
        level: 1, // State level
      }
    })
      .then((response) => {
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          const louisiana = response.data[0] as AdminArea
          console.log("Louisiana state admin ID:", louisiana.Id)
          setStateAdminIds({ Louisiana: louisiana.Id })
          
          // Set as default adminId if we don't have one yet
          if (!selectedAdminId) {
            setSelectedAdminId(louisiana.Id)
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load Louisiana state ID:", err)
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch Louisiana parishes when switching to parish view
  React.useEffect(() => {
    if (viewMode === "parish" && parishes.length === 0) {
      setLoadingParishes(true)
      console.log("Fetching Louisiana parishes...")
      
      // Search for Louisiana parishes (level 2 = county/parish level)
      searchAdmins({
        query: {
          limit: 100,
          name: "Louisiana",
          level: 2,
        }
      })
        .then((response) => {
          console.log("Parishes API response:", response)
          
          if (response.data && Array.isArray(response.data)) {
            console.log("Found parishes:", response.data.length)
            if (response.data.length > 0) {
              console.log("First parish sample:", response.data[0])
            }
            
            setParishes(response.data as AdminArea[])
            // Set first parish as default
            if (response.data.length > 0) {
              const firstParish = response.data[0] as AdminArea
              console.log("Setting default parish:", firstParish.Name, "ID:", firstParish.Id)
              setSelectedRegion(firstParish.Name)
              setSelectedAdminId(firstParish.Id)
            }
          } else {
            console.log("No parishes found or invalid data structure")
          }
        })
        .catch((err) => {
          console.error("Failed to load parishes:", err)
          setError("Failed to load parishes")
        })
        .finally(() => {
          setLoadingParishes(false)
        })
    }
  }, [viewMode, parishes.length])

  // Fetch assets based on filters
  React.useEffect(() => {
    setLoadingAssets(true)
    setError(null)
    
    const queryParams: any = {
      limit: 1000, // Increase limit to get more data
      countries: ["USA" as import("@/lib/api").Country],
      ...(selectedSector && { sectors: [selectedSector as import("@/lib/api").Sector] }),
    }
    
    // The adminId from searchAdmins returns strings like "USA.19_1"
    // But the assets API expects an integer adminId
    // Unfortunately, they use different ID formats!
    // For now, skip the adminId filter and just get all USA assets
    // We'll filter client-side by coordinates
    
    console.log("Note: adminId filter disabled due to ID format mismatch")
    console.log("Selected adminId:", selectedAdminId)
    
    console.log("Fetching assets with params:", queryParams)
    console.log("Selected region:", selectedRegion)
    console.log("View mode:", viewMode)

    getAssets({
      query: queryParams
    })
      .then((response) => {
        console.log("Assets API response:", response)
        console.log("Response error?", response.error)
        console.log("Response data?", !!response.data)
        
        if (response.error) {
          console.error("API returned error:", response.error)
          console.error("Error type:", typeof response.error)
          console.error("Error details:", JSON.stringify(response.error, null, 2))
          
          // Try to extract error message
          const err = response.error as any
          const errorMsg = typeof err === 'string' 
            ? err 
            : err?.message || "Failed to load emissions data"
          
          setError(errorMsg)
          setAssets([])
        } else if (response.data) {
          console.log("Raw response.data:", response.data)
          console.log("Is array?", Array.isArray(response.data))
          console.log("Data type:", typeof response.data)
          console.log("Response data keys:", Object.keys(response.data))
          
          // Handle different response structures
          let assetsData: any[] = []
          
          if (Array.isArray(response.data)) {
            assetsData = response.data
          } else if (typeof response.data === 'object') {
            // Check for common property names that might contain the assets array
            const possibleKeys = ['assets', 'data', 'results', 'items', 'sources']
            for (const key of possibleKeys) {
              if (key in response.data && Array.isArray((response.data as any)[key])) {
                console.log(`Found assets array in response.data.${key}`)
                assetsData = (response.data as any)[key]
                break
              }
            }
            
            // If no array found in nested properties, log the entire structure
            if (assetsData.length === 0) {
              console.log("Full response.data structure:", JSON.stringify(response.data, null, 2))
            }
          }
          
          console.log("Parsed assets count (before client-side filter):", assetsData.length)
          
          // Louisiana bounding box for client-side filtering
          const LOUISIANA_BOUNDS = {
            west: -94.043,
            east: -88.817,
            south: 28.928,
            north: 33.019
          }
          
          // Filter assets by coordinates (client-side geographic filtering)
          if (selectedRegion === "Louisiana" && viewMode === "multi-state") {
            // Filter by Louisiana state bounds
            const originalCount = assetsData.length
            assetsData = assetsData.filter((asset: any) => {
              const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates || [0, 0]
              const [lon, lat] = coords
              
              return lon >= LOUISIANA_BOUNDS.west && 
                     lon <= LOUISIANA_BOUNDS.east && 
                     lat >= LOUISIANA_BOUNDS.south && 
                     lat <= LOUISIANA_BOUNDS.north
            })
            console.log(`Filtered from ${originalCount} to ${assetsData.length} Louisiana assets`)
          } else if (viewMode === "parish" && selectedRegion && parishes.length > 0) {
            // Find the selected parish and filter by its approximate bounds
            const selectedParish = parishes.find(p => p.Name === selectedRegion)
            if (selectedParish) {
              console.log("Filtering by parish:", selectedParish.Name)
              // For parishes, we'd need their bounding boxes
              // For now, just filter by Louisiana bounds
              const originalCount = assetsData.length
              assetsData = assetsData.filter((asset: any) => {
                const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates || [0, 0]
                const [lon, lat] = coords
                
                return lon >= LOUISIANA_BOUNDS.west && 
                       lon <= LOUISIANA_BOUNDS.east && 
                       lat >= LOUISIANA_BOUNDS.south && 
                       lat <= LOUISIANA_BOUNDS.north
              })
              console.log(`Parish filter: ${originalCount} → ${assetsData.length} assets in Louisiana`)
            }
          }
          
          if (assetsData.length > 0) {
            console.log("First asset sample:", assetsData[0])
            console.log("First 5 asset names:", assetsData.slice(0, 5).map((a: any) => 
              a.Name || a.name || a.properties?.name || 'Unknown'
            ))
          }
          
          setAssets(assetsData as Asset[])
        } else {
          console.log("No data in response")
          setAssets([])
        }
      })
      .catch((err) => {
        console.error("Failed to load assets:", err)
        setError("Failed to load emissions data")
        setAssets([])
      })
      .finally(() => {
        setLoadingAssets(false)
      })
  }, [viewMode, selectedRegion, selectedAdminId, selectedSector, parishes])

  // Calculate metrics from assets
  const metrics = React.useMemo(() => {
    const totalEmissions = calculateTotalEmissions(assets)
    const sectorBreakdown = getSectorBreakdown(assets)
    const topSector = sectorBreakdown[0] || null
    const ccusOpportunity = calculateCCUSOpportunity(assets)

    return {
      totalEmissions,
      facilityCount: assets.length,
      topSector: topSector ? { name: topSector.sector, emissions: topSector.emissions } : null,
      ccusOpportunity,
      sectorBreakdown,
    }
  }, [assets])

  const handleRegionChange = (region: string | null, adminId: string | null) => {
    setSelectedRegion(region)
    
    // If in multi-state view and we have the state admin ID cached, use it
    if (viewMode === "multi-state" && region && stateAdminIds[region]) {
      setSelectedAdminId(stateAdminIds[region])
    } else {
      setSelectedAdminId(adminId)
    }
  }

  return (
    <LayoutWrapper activePage="dashboard" title="Vera Dashboard">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <DashboardFilters
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          selectedRegion={selectedRegion}
          selectedAdminId={selectedAdminId}
          onRegionChange={handleRegionChange}
          selectedSector={selectedSector}
          onSectorChange={setSelectedSector}
          parishes={parishes}
          loadingParishes={loadingParishes}
        />

        {error && (
          <div className="mx-4 lg:mx-6 p-4 bg-destructive/10 text-destructive rounded-lg">
            {error}
          </div>
        )}

        <SectionCards
          totalEmissions={metrics.totalEmissions}
          facilityCount={metrics.facilityCount}
          topSector={metrics.topSector}
          ccusOpportunity={metrics.ccusOpportunity}
          isLoading={loadingAssets}
        />

        <div className="px-4 lg:px-6">
          <ChartAreaInteractive
            sectorData={metrics.sectorBreakdown}
            isLoading={loadingAssets}
            regionName={selectedRegion || "Louisiana"}
          />
        </div>

        <DashboardFacilityTable
          assets={assets}
          isLoading={loadingAssets}
        />
      </div>
    </LayoutWrapper>
  )
}
