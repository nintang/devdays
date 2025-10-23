"use client"

import * as React from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { SectionCards } from "@/components/section-cards"
import { DashboardFilters, ViewMode } from "@/components/dashboard-filters"
import { DashboardFacilityTable } from "@/components/dashboard-facility-table"
import { AuthGuard } from "@/components/auth-guard"
import { 
  Asset, 
  AdminArea,
  calculateTotalEmissions, 
  getSectorBreakdown, 
  calculateCCUSOpportunity 
} from "@/lib/utils/climate-functions"
import { sourcesRanked, adminAreaSubdivisions, sourceById } from "@/lib/api"

function DashboardContent() {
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

  // Fetch all US states on mount
  React.useEffect(() => {
    console.log("Fetching US states...")
    adminAreaSubdivisions({
      path: {
        id: "USA" // Get all US states
      }
    })
      .then((response) => {
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          console.log(`Found ${response.data.length} US states`)
          
          // Find Louisiana and store its ID
          const louisiana = response.data.find(state => state.name?.includes("Louisiana"))
          if (louisiana) {
            const louisianaId = louisiana.id || ''
            console.log("Louisiana state ID:", louisianaId)
            setStateAdminIds({ Louisiana: louisianaId })
            
            // Set as default adminId if we don't have one yet
            if (!selectedAdminId) {
              setSelectedAdminId(louisianaId)
            }
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load US states:", err)
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch Louisiana parishes when switching to parish view
  React.useEffect(() => {
    if (viewMode === "parish" && parishes.length === 0 && stateAdminIds.Louisiana) {
      setLoadingParishes(true)
      console.log("Fetching Louisiana parishes using subdivisions endpoint...")
      
      // Get Louisiana parishes using the subdivisions endpoint with Louisiana's ID
      adminAreaSubdivisions({
        path: {
          id: stateAdminIds.Louisiana // Use Louisiana's state ID to get its parishes
        }
      })
        .then((response) => {
          console.log("Parishes API response:", response)
          
          if (response.data && Array.isArray(response.data)) {
            console.log("Found parishes:", response.data.length)
            if (response.data.length > 0) {
              console.log("First parish sample:", response.data[0])
            }
            
            const parishData = response.data.map(p => ({
              Id: p.id || '',
              Name: p.name || '',
              Type: `Level ${p.level || 2}`,
            }))
            setParishes(parishData)
            // Set first parish as default
            if (parishData.length > 0) {
              const firstParish = parishData[0]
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
  }, [viewMode, parishes.length, stateAdminIds.Louisiana])

  // Fetch sources based on filters
  React.useEffect(() => {
    setLoadingAssets(true)
    setError(null)
    
    console.log("Fetching sources for region:", selectedRegion)
    console.log("View mode:", viewMode)
    console.log("Selected adminId:", selectedAdminId)
    console.log("Selected sector:", selectedSector)

    sourcesRanked({
      query: {
        limit: 1000,
        gadmId: selectedAdminId || undefined, // Use the gadmId for geographic filtering
        ...(selectedSector && { sectors: [selectedSector] }),
      }
    })
      .then(async (response) => {
        console.log("Sources API response:", response)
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
          
          // v7 API returns an array of sources directly
          let sourcesData: any[] = []
          
          if (Array.isArray(response.data)) {
            sourcesData = response.data
          } else {
            console.error("Unexpected response structure, expected array")
            setAssets([])
            return
          }
          
          console.log("Sources count:", sourcesData.length)
          
          // API already filters by gadmId, so no need for client-side filtering
          // Fetch detailed info for sources to get coordinates
          // Limit to top 100 sources to avoid too many API calls
          const topSources = sourcesData
            .sort((a, b) => (b.emissionsQuantity || 0) - (a.emissionsQuantity || 0))
            .slice(0, 100)
          
          console.log(`Fetching details for top ${topSources.length} sources...`)
          
          const assetsWithDetails = await Promise.all(
            topSources.map(async (source) => {
              try {
                // Fetch full source details to get coordinates
                const detailsResponse = await sourceById({
                  path: { id: source.id || 0 }
                })
                
                if (detailsResponse.data?.centroid) {
                  const centroid = detailsResponse.data.centroid
                  return {
                    id: source.id,
                    Id: source.id,
                    name: source.name,
                    Name: source.name,
                    Sector: source.sector,
                    properties: {
                      name: source.name,
                      sector: source.sector,
                    },
                    EmissionsSummary: [{
                      EmissionsQuantity: source.emissionsQuantity || 0
                    }],
                    Centroid: {
                      Geometry: [centroid.longitude || 0, centroid.latitude || 0]
                    }
                  }
                }
              } catch (err) {
                console.error(`Failed to fetch details for source ${source.id}:`, err)
              }
              
              // Fallback without coordinates
              return {
                id: source.id,
                Id: source.id,
                name: source.name,
                Name: source.name,
                Sector: source.sector,
                properties: {
                  name: source.name,
                  sector: source.sector,
                },
                EmissionsSummary: [{
                  EmissionsQuantity: source.emissionsQuantity || 0
                }],
              }
            })
          )
          
          const assetsData = assetsWithDetails.filter(a => a !== undefined)
          
          if (assetsData.length > 0) {
            console.log("First source with details:", assetsData[0])
            const withCoords = assetsData.filter(a => a.Centroid?.Geometry)
            console.log(`${withCoords.length} sources have coordinates`)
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

export default function Page() {
  return (
    <AuthGuard requiredRole="public">
      <DashboardContent />
    </AuthGuard>
  )
}
