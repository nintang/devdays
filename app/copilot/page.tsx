'use client'

import * as React from 'react'
import { LayoutWrapper } from "@/components/layout-wrapper"
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PromptInput, PromptInputTextarea, PromptInputActions, PromptInputAction } from "@/components/ui/prompt-input"
import { Button } from "@/components/ui/button"
import { ArrowUp, Square } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

// US State coordinates for focusing
const US_STATES = {
  'Alabama': { center: [-86.9023, 32.3182], zoom: 6.5 },
  'Alaska': { center: [-152.4044, 61.3707], zoom: 3.5 },
  'Arizona': { center: [-111.0937, 34.0489], zoom: 6 },
  'Arkansas': { center: [-92.3731, 34.7465], zoom: 6.5 },
  'California': { center: [-119.4179, 36.7783], zoom: 5.5 },
  'Colorado': { center: [-105.7821, 39.5501], zoom: 6.5 },
  'Connecticut': { center: [-72.7554, 41.6032], zoom: 8 },
  'Delaware': { center: [-75.5277, 38.9108], zoom: 8.5 },
  'Florida': { center: [-81.5158, 27.6648], zoom: 6 },
  'Georgia': { center: [-83.5007, 32.1656], zoom: 6.5 },
  'Hawaii': { center: [-155.5828, 19.8968], zoom: 6.5 },
  'Idaho': { center: [-114.742, 44.0682], zoom: 6 },
  'Illinois': { center: [-89.3985, 40.6331], zoom: 6.5 },
  'Indiana': { center: [-86.1349, 40.2672], zoom: 6.5 },
  'Iowa': { center: [-93.0977, 41.878], zoom: 6.5 },
  'Kansas': { center: [-98.4842, 39.0119], zoom: 6.5 },
  'Kentucky': { center: [-84.27, 37.8393], zoom: 6.5 },
  'Louisiana': { center: [-91.9623, 30.9843], zoom: 6.5 },
  'Maine': { center: [-69.4455, 45.2538], zoom: 6.5 },
  'Maryland': { center: [-76.6413, 39.0458], zoom: 7.5 },
  'Massachusetts': { center: [-71.3824, 42.4072], zoom: 7.5 },
  'Michigan': { center: [-85.6024, 44.3148], zoom: 6 },
  'Minnesota': { center: [-94.6859, 46.7296], zoom: 6 },
  'Mississippi': { center: [-89.3985, 32.3547], zoom: 6.5 },
  'Missouri': { center: [-91.8318, 37.9643], zoom: 6.5 },
  'Montana': { center: [-110.3626, 46.8797], zoom: 6 },
  'Nebraska': { center: [-99.9018, 41.4925], zoom: 6.5 },
  'Nevada': { center: [-116.4194, 38.8026], zoom: 6 },
  'New Hampshire': { center: [-71.5724, 43.1939], zoom: 7 },
  'New Jersey': { center: [-74.4057, 40.0583], zoom: 7.5 },
  'New Mexico': { center: [-105.8701, 34.5199], zoom: 6.5 },
  'New York': { center: [-75.5268, 43.2994], zoom: 6.5 },
  'North Carolina': { center: [-79.0193, 35.7596], zoom: 6.5 },
  'North Dakota': { center: [-101.002, 47.5515], zoom: 6.5 },
  'Ohio': { center: [-82.9071, 40.4173], zoom: 6.5 },
  'Oklahoma': { center: [-97.5164, 35.4676], zoom: 6.5 },
  'Oregon': { center: [-120.5542, 43.8041], zoom: 6 },
  'Pennsylvania': { center: [-77.1945, 41.2033], zoom: 6.5 },
  'Rhode Island': { center: [-71.4774, 41.5801], zoom: 9 },
  'South Carolina': { center: [-81.1637, 33.8361], zoom: 7 },
  'South Dakota': { center: [-99.9018, 43.9695], zoom: 6.5 },
  'Tennessee': { center: [-86.5804, 35.5175], zoom: 6.5 },
  'Texas': { center: [-99.9018, 31.9686], zoom: 5.5 },
  'Utah': { center: [-111.0937, 39.321], zoom: 6.5 },
  'Vermont': { center: [-72.5778, 44.5588], zoom: 7 },
  'Virginia': { center: [-78.6569, 37.4316], zoom: 6.5 },
  'Washington': { center: [-120.7401, 47.7511], zoom: 6.5 },
  'West Virginia': { center: [-80.4549, 38.5976], zoom: 7 },
  'Wisconsin': { center: [-89.6165, 43.7844], zoom: 6.5 },
  'Wyoming': { center: [-107.2903, 43.075], zoom: 6.5 }
} as const

export default function Page() {
  const mapContainer = React.useRef<HTMLDivElement>(null)
  const map = React.useRef<mapboxgl.Map | null>(null)
  const hoveredCountyIdRef = React.useRef<string | number | null>(null)
  const [isRightSidebarOpen, setIsRightSidebarOpen] = React.useState(true)
  const [selectedStateId, setSelectedStateId] = React.useState<string | number | null>(null)
  const [selectedStateName, setSelectedStateName] = React.useState<string | null>('Louisiana')
  const [input, setInput] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [showCounties, setShowCounties] = React.useState(false)

  const handleSubmit = () => {
    setIsLoading(true)
    // simulate request
    setTimeout(() => {
      setIsLoading(false)
    }, 2000)
  }

  const handleValueChange = (value: string) => {
    setInput(value)
  }

  const handleStateSelect = (stateName: string) => {
    // Set selected state name immediately
    setSelectedStateName(stateName)
    
    if (!map.current) return
    const stateData = US_STATES[stateName as keyof typeof US_STATES]
    if (stateData) {
      map.current.flyTo({ center: stateData.center as [number, number], zoom: stateData.zoom, duration: 1500, essential: true })
    }
    // update feature-state
    if (selectedStateId !== null) {
      map.current.setFeatureState({ source: 'states', sourceLayer: 'states', id: selectedStateId }, { selected: false })
    }
    const features = map.current.querySourceFeatures('states', { sourceLayer: 'states', filter: ['==', ['get', 'name'], stateName] })
    if (features.length > 0) {
      const newId = features[0].id as string | number
      setSelectedStateId(newId)
      map.current.setFeatureState({ source: 'states', sourceLayer: 'states', id: newId }, { selected: true })
    }
  }

  React.useEffect(() => {
    if (map.current) return // initialize map only once
    if (!mapContainer.current) return

    // Replace with your actual Mapbox access token
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || 'YOUR_MAPBOX_ACCESS_TOKEN'

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v10', // Monochrome light - perfect for overlaying climate data
      center: [-91.9623, 30.9843], // Louisiana center [lng, lat]
      zoom: 6.5, // Louisiana zoom level
      projection: 'mercator' // flat projection (default)
    })

    // Add navigation controls to top-left to avoid conflict with right sidebar trigger
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-left')

    map.current.on('load', () => {
      if (!map.current) return
      // Add US states vector source
      map.current.addSource('states', { type: 'vector', url: 'mapbox://mapbox.us_census_states_2015' })
      // Layer to fill states
      map.current.addLayer({
        id: 'state-fills',
        type: 'fill',
        source: 'states',
        'source-layer': 'states',
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#1E3A8A', // blue-black highlight
            '#E0E0E0'  // lighter grey for default states
          ],
          'fill-opacity': 0.6
        }
      })
      // borders
      map.current.addLayer({
        id: 'state-borders',
        type: 'line',
        source: 'states',
        'source-layer': 'states',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#1E3A8A', // blue-black for selected border
            '#888888'  // default gray
          ],
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2,
            1
          ]
        }
      })

      // Automatically select and highlight Louisiana on load
      const features = map.current.querySourceFeatures('states', { 
        sourceLayer: 'states', 
        filter: ['==', ['get', 'name'], 'Louisiana'] 
      })
      if (features.length > 0) {
        const louisianaId = features[0].id as string | number
        setSelectedStateId(louisianaId)
        map.current.setFeatureState(
          { source: 'states', sourceLayer: 'states', id: louisianaId }, 
          { selected: true }
        )
      }

      // Note: County data will be loaded on-demand when a state is selected
      // This avoids loading heavy data upfront
    })

    return () => {
      map.current?.remove()
    }
  }, [])

  // Handle map resize when window or container size changes
  React.useEffect(() => {
    const handleResize = () => {
      // Small delay to ensure DOM has updated
      setTimeout(() => {
        map.current?.resize()
      }, 200)
    }

    // Listen for resize events
    window.addEventListener('resize', handleResize)
    
    // Create a ResizeObserver to watch the container
    const resizeObserver = new ResizeObserver(handleResize)
    if (mapContainer.current) {
      resizeObserver.observe(mapContainer.current)
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      resizeObserver.disconnect()
    }
  }, [])

  // Resize map when sidebar opens/closes
  React.useEffect(() => {
    setTimeout(() => {
      map.current?.resize()
    }, 300) // Wait for transition to complete
  }, [isRightSidebarOpen])

  // Toggle counties visibility and load county data for selected state
  React.useEffect(() => {
    if (!map.current) return
    
    const loadAndShowCounties = async () => {
      if (!map.current || !showCounties || !selectedStateName) {
        // Reset hover state when hiding counties
        if (hoveredCountyIdRef.current !== null && map.current) {
          map.current.setFeatureState(
            { source: 'counties', id: hoveredCountyIdRef.current },
            { hover: false }
          )
          hoveredCountyIdRef.current = null
        }
        // Hide counties if toggle is off or no state selected
        if (map.current?.getLayer('county-borders')) {
          map.current.setLayoutProperty('county-borders', 'visibility', 'none')
        }
        if (map.current?.getLayer('county-fills')) {
          map.current.setLayoutProperty('county-fills', 'visibility', 'none')
        }
        return
      }

      // Map state names to FIPS codes
      const stateFips: Record<string, string> = {
        'Alabama': '01', 'Alaska': '02', 'Arizona': '04', 'Arkansas': '05',
        'California': '06', 'Colorado': '08', 'Connecticut': '09', 'Delaware': '10',
        'Florida': '12', 'Georgia': '13', 'Hawaii': '15', 'Idaho': '16',
        'Illinois': '17', 'Indiana': '18', 'Iowa': '19', 'Kansas': '20',
        'Kentucky': '21', 'Louisiana': '22', 'Maine': '23', 'Maryland': '24',
        'Massachusetts': '25', 'Michigan': '26', 'Minnesota': '27', 'Mississippi': '28',
        'Missouri': '29', 'Montana': '30', 'Nebraska': '31', 'Nevada': '32',
        'New Hampshire': '33', 'New Jersey': '34', 'New Mexico': '35', 'New York': '36',
        'North Carolina': '37', 'North Dakota': '38', 'Ohio': '39', 'Oklahoma': '40',
        'Oregon': '41', 'Pennsylvania': '42', 'Rhode Island': '44', 'South Carolina': '45',
        'South Dakota': '46', 'Tennessee': '47', 'Texas': '48', 'Utah': '49',
        'Vermont': '50', 'Virginia': '51', 'Washington': '53', 'West Virginia': '54',
        'Wisconsin': '55', 'Wyoming': '56'
      }

      const fipsCode = stateFips[selectedStateName]
      if (!fipsCode) return

      try {
        // Check if source already exists
        if (!map.current.getSource('counties')) {
          // Load county boundaries from US Census Bureau
          const url = `https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json`
          const response = await fetch(url)
          const geojson = await response.json()
          
          // Filter counties for selected state
          const stateCounties = {
            type: 'FeatureCollection' as const,
            features: geojson.features.filter((f: any) => 
              f.id && f.id.startsWith(fipsCode)
            )
          }

          map.current.addSource('counties', {
            type: 'geojson',
            data: stateCounties as any
          })

          // Add fill layer
          map.current.addLayer({
            id: 'county-fills',
            type: 'fill',
            source: 'counties',
            paint: {
              'fill-color': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                '#3B82F6', // blue on hover
                '#088'     // default teal
              ],
              'fill-opacity': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                0.4,  // more visible on hover
                0.15  // default opacity
              ]
            }
          })

          // Add border layer
          map.current.addLayer({
            id: 'county-borders',
            type: 'line',
            source: 'counties',
            paint: {
              'line-color': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                '#3B82F6', // blue on hover
                '#088'     // default teal
              ],
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                2,    // thicker on hover
                1.5   // default width
              ],
              'line-opacity': 0.9
            }
          })

          // Add mouse event listeners for hover effect
          map.current.on('mousemove', 'county-fills', (e) => {
            if (!map.current) return
            if (e.features && e.features.length > 0) {
              // Remove hover from previous county
              if (hoveredCountyIdRef.current !== null) {
                map.current.setFeatureState(
                  { source: 'counties', id: hoveredCountyIdRef.current },
                  { hover: false }
                )
              }
              // Set hover on current county
              const newId = e.features[0].id
              if (newId !== undefined) {
                hoveredCountyIdRef.current = newId
                map.current.setFeatureState(
                  { source: 'counties', id: newId },
                  { hover: true }
                )
              }
            }
            // Change cursor to pointer
            map.current.getCanvas().style.cursor = 'pointer'
          })

          map.current.on('mouseleave', 'county-fills', () => {
            if (!map.current) return
            if (hoveredCountyIdRef.current !== null) {
              map.current.setFeatureState(
                { source: 'counties', id: hoveredCountyIdRef.current },
                { hover: false }
              )
              hoveredCountyIdRef.current = null
            }
            // Reset cursor
            map.current.getCanvas().style.cursor = ''
          })
        } else {
          // Update existing source with new state's counties
          const url = `https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json`
          const response = await fetch(url)
          const geojson = await response.json()
          
          const stateCounties = {
            type: 'FeatureCollection' as const,
            features: geojson.features.filter((f: any) => 
              f.id && f.id.startsWith(fipsCode)
            )
          }

          const source = map.current.getSource('counties') as mapboxgl.GeoJSONSource
          source.setData(stateCounties as any)

          // Show layers
          if (map.current.getLayer('county-borders')) {
            map.current.setLayoutProperty('county-borders', 'visibility', 'visible')
          }
          if (map.current.getLayer('county-fills')) {
            map.current.setLayoutProperty('county-fills', 'visibility', 'visible')
          }
        }
      } catch (error) {
        console.error('Failed to load county data:', error)
      }
    }

    if (map.current.isStyleLoaded()) {
      loadAndShowCounties()
    } else {
      map.current.once('load', loadAndShowCounties)
    }
  }, [showCounties, selectedStateName])

  return (
    <LayoutWrapper 
      activePage="copilot" 
      title="Copilot"
      headerActions={
        <>
          <Select onValueChange={handleStateSelect} defaultValue="Louisiana">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Focus on a state" />
            </SelectTrigger>
            <SelectContent className="max-h-[400px]">
              {Object.keys(US_STATES).sort().map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch
              id="counties-toggle"
              checked={showCounties}
              onCheckedChange={setShowCounties}
              disabled={!selectedStateName}
            />
            <Label 
              htmlFor="counties-toggle" 
              className={`text-sm ${selectedStateName ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
            >
              {selectedStateName === 'Louisiana' ? 'Show Parishes' : 'Show Counties'}
            </Label>
          </div>
        </>
      }
    >
      <div className="flex flex-1 w-full h-full overflow-hidden">
        <div className="flex-1 w-full h-full relative">
          <div 
            ref={mapContainer} 
            className="w-full h-full"
          />
          <button
            onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
            className="absolute top-4 right-4 z-10 h-7 w-7 inline-flex items-center justify-center rounded-md bg-white/90 backdrop-blur-sm shadow-lg border hover:bg-white transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M15 3v18" />
            </svg>
          </button>
          {/* Prompt Input - centered at bottom */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 w-full max-w-xl px-4">
            <PromptInput
              value={input}
              onValueChange={handleValueChange}
              isLoading={isLoading}
              onSubmit={handleSubmit}
              className="w-full"
            >
              <PromptInputTextarea placeholder="Ask about climate data..." />
              <PromptInputActions className="justify-end pt-2">
                <PromptInputAction
                  tooltip={isLoading ? "Stop generation" : "Send message"}
                >
                  <Button
                    variant="default"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={handleSubmit}
                  >
                    {isLoading ? (
                      <Square className="size-5 fill-current" />
                    ) : (
                      <ArrowUp className="size-5" />
                    )}
                  </Button>
                </PromptInputAction>
              </PromptInputActions>
            </PromptInput>
          </div>
        </div>
        <div 
          className={`h-full border-l bg-background flex-shrink-0 transition-all duration-300 ease-in-out ${
            isRightSidebarOpen ? 'w-80' : 'w-0 border-l-0'
          }`}
        >
          {isRightSidebarOpen && (
            <div className="h-full w-80 overflow-auto p-4">
              {/* Empty sidebar - content will be added later */}
            </div>
          )}
        </div>
      </div>
    </LayoutWrapper>
  )
}

