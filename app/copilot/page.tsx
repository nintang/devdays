'use client'

import * as React from 'react'
import { LayoutWrapper } from "@/components/layout-wrapper"
import { CopilotRightSidebar } from "@/components/copilot-right-sidebar"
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
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Action, LocationPoint, LocationListAction, QuestionAction, ChartAction, StatisticAction, FacilitySummaryAction } from "@/lib/types/actions"
import { toast } from "sonner"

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
  const markersRef = React.useRef<mapboxgl.Marker[]>([])
  
  const [isRightSidebarOpen, setIsRightSidebarOpen] = React.useState(true)
  const [sidebarWidth, setSidebarWidth] = React.useState(384) // 384px = w-96
  const [isResizing, setIsResizing] = React.useState(false)
  const [selectedStateId, setSelectedStateId] = React.useState<string | number | null>(null)
  const [selectedStateName, setSelectedStateName] = React.useState<string | null>('Louisiana')
  const [showCounties, setShowCounties] = React.useState(false)
  const [actions, setActions] = React.useState<Action[]>([])
  const [activeActionId, setActiveActionId] = React.useState<string | null>(null)
  const [input, setInput] = React.useState('')

  // Track processed tool calls to prevent duplicates
  const processedToolCallsRef = React.useRef<Set<string>>(new Set())
  
  // Track if we're currently submitting to prevent duplicate question actions
  const isSubmittingRef = React.useRef(false)
  
  // Store the current question action ID for answer capture
  const currentQuestionIdRef = React.useRef<string | null>(null)

  // Determine which backend to use (LangChain or Vercel AI SDK)
  const useLangChain = process.env.NEXT_PUBLIC_USE_LANGCHAIN === 'true'
  
  // AI Chat integration
  const { messages, sendMessage, status, stop, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: useLangChain ? '/api/langchain-copilot' : '/api/copilot',
      body: {
        selectedState: selectedStateName,
      },
    }),
    onFinish: ({ message }) => {
      // Process tool calls and create actions
      const toolParts = message.parts.filter((part: any) => 
        part.type?.startsWith('tool-') || part.type === 'dynamic-tool'
      )
      
      toolParts.forEach((part: any) => {
        // Safely check for state property before accessing
        if (part?.state === 'output-available' && part.output) {
          // Create a unique ID for this tool call to prevent duplicates
          const toolCallId = part.id || `${part.type}-${JSON.stringify(part.input)}`
          
          // Skip if we've already processed this tool call
          if (processedToolCallsRef.current.has(toolCallId)) {
            return
          }
          
          processedToolCallsRef.current.add(toolCallId)
          
          const toolName = part.type === 'dynamic-tool' ? part.toolName : part.type.replace('tool-', '')
          processToolResult(toolName, part.output, part.input, message)
        }
      })
      
      // If no tool calls were made, check if this is an answer-only response
      const textParts = message.parts.filter((p: any) => p.type === 'text')

      if (toolParts.length > 0) {
        const hasTextParts = textParts.length > 0
        if (hasTextParts) {
          setMessages(prev => prev.map(m => {
            if (m.id === message.id) {
              return {
                ...m,
                parts: m.parts.filter((part: any) => part.type !== 'text'),
              }
            }
            return m
          }))
        }
      }

      if (toolParts.length === 0 && currentQuestionIdRef.current) {
        const answerText = textParts.map((p: any) => p.text).join('').trim()
        setActions(prev => prev.map(action => {
          if (action.id === currentQuestionIdRef.current && action.type === 'question' && action.status === 'in_progress') {
            return {
              ...action,
              status: 'completed',
              answer: answerText || 'No structured data returned.',
            } as QuestionAction
          }
          return action
        }))
        currentQuestionIdRef.current = null
      }
    },
    onError: (error: Error) => {
      console.error('Chat error:', error)
      toast.error('Failed to process request')
    }
  })
  
  const isLoading = status === 'submitted' || status === 'streaming'

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!input.trim()) return
    
    // Prevent duplicate submissions
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    
    // Create a question action immediately
    const questionAction: QuestionAction = {
      id: crypto.randomUUID(),
      type: 'question',
      timestamp: Date.now(),
      status: 'in_progress',
      query: input,
      question: input,
      answer: '',
    }
    
    setActions(prev => [questionAction, ...prev])
    setActiveActionId(questionAction.id)
    currentQuestionIdRef.current = questionAction.id // Set the current question ID
    
    // Send message and clear input
    sendMessage({ text: input })
    setInput('')
    
    // Reset submission flag after a short delay
    setTimeout(() => {
      isSubmittingRef.current = false
    }, 500)
  }

  const processToolResult = (toolName: string, result: any, _args: any, message: any) => {
    try {
      const actionId = crypto.randomUUID()
      
      // Complete any in-progress question action when we get a tool result
      const completeQuestionAction = () => {
        setActions(prev => prev.map(action => {
          if (action.type === 'question' && action.status === 'in_progress') {
            return {
              ...action,
              status: 'completed',
              answer: 'Processed',
            } as QuestionAction
          }
          return action
        }))
      }
      
      switch (toolName) {
        case 'searchTopPollutedPlaces':
        case 'searchAssetsByType': {
          const locations = result.locations || result.assets || []
          const action: LocationListAction = {
            id: actionId,
            type: 'location_list',
            timestamp: Date.now(),
            status: 'completed',
            query: input,
            title: `${locations.length} Locations Found`,
            locations: locations,
            total: locations.length,
          }
          setActions(prev => [action, ...prev])
          setActiveActionId(action.id)
          completeQuestionAction()
          
          // Add markers to map
          addMapMarkers(locations)
          
          // Focus map on locations if available
          if (locations.length > 0 && locations[0].coordinates) {
            focusMapOnLocations(locations)
          }
          break
        }
        
        case 'getEmissionsData': {
          // Generate sector colors for legend
          const sectorColors: Record<string, string> = {}
          const colorPalette = [
            '#ef4444', // red
            '#f97316', // orange
            '#f59e0b', // amber
            '#84cc16', // lime
            '#10b981', // emerald
            '#06b6d4', // cyan
            '#3b82f6', // blue
            '#8b5cf6', // violet
            '#ec4899', // pink
            '#f43f5e', // rose
          ]
          
          const uniqueSectors = [...new Set((result.locations || []).map((loc: any) => loc.sector))]
          uniqueSectors.forEach((sector: any, idx) => {
            if (sector) {
              sectorColors[sector] = colorPalette[idx % colorPalette.length]
            }
          })

          const action: StatisticAction = {
            id: actionId,
            type: 'statistic',
            timestamp: Date.now(),
            status: 'completed',
            query: input,
            title: `Emissions Data: ${result.region}`,
            metrics: [
              {
                label: 'Total Emissions',
                value: typeof result.totalEmissions === 'number' ? result.totalEmissions : 0,
                unit: 'tons CO2e',
              },
              {
                label: 'Asset Count',
                value: typeof result.assetCount === 'number' ? result.assetCount : 0,
              },
              ...(result.year ? [{
                label: 'Year',
                value: result.year,
              }] : []),
            ],
            description: result.sector ? `Sector: ${result.sector}` : undefined,
            breakdown: result.breakdown || [],
            locations: result.locations || [],
            sectorColors,
          }
          setActions(prev => [action, ...prev])
          setActiveActionId(action.id)
          completeQuestionAction()

          // Plot locations on map with color coding
          if (result.locations && result.locations.length > 0) {
            const locations = result.locations.map((loc: any) => ({
              ...loc,
              color: sectorColors[loc.sector] || '#3b82f6',
            }))
            addMapMarkers(locations)
            focusMapOnLocations(locations)
          }
          break
        }
        
        case 'getClimateTimeSeries': {
          console.log('Creating time series action from result:', {
            region: result.region,
            dataLength: result.data?.length,
            data: result.data,
            firstDataPoint: result.data?.[0],
            disclaimer: result.disclaimer
          })
          
          const action: ChartAction = {
            id: actionId,
            type: 'chart',
            timestamp: Date.now(),
            status: 'completed',
            query: input,
            title: `Emissions Over Time: ${result.region}`,
            chartType: 'line',
            data: result.data || [],
            xAxisLabel: 'Year',
            yAxisLabel: 'Emissions (tons CO2e)',
            description: result.sector ? `Sector: ${result.sector}` : undefined,
          }
          
          console.log('Created action:', action)
          setActions(prev => [action, ...prev])
          setActiveActionId(action.id)
          completeQuestionAction()
          break
        }
        
        case 'compareRegions': {
          const action: ChartAction = {
            id: actionId,
            type: 'chart',
            timestamp: Date.now(),
            status: 'completed',
            query: input,
            title: 'Region Comparison',
            chartType: 'bar',
            data: result.comparisonData?.map((item: any) => ({
              label: item.region,
              value: item.value,
            })) || [],
            xAxisLabel: 'Region',
            yAxisLabel: result.metric || 'Value',
          }
          setActions(prev => [action, ...prev])
          setActiveActionId(action.id)
          completeQuestionAction()
          break
        }
        
        case 'answerQuestion': {
          // Update the existing question action with the answer from the AI
          // The answer is in the text parts of the message, not the tool output
          const textParts = message?.parts?.filter((p: any) => p.type === 'text') || []
          const answerText = textParts.map((p: any) => p.text).join('') || 'Answer provided'
          
          setActions(prev => prev.map(action => {
            if (action.type === 'question' && action.status === 'in_progress') {
              return {
                ...action,
                status: 'completed',
                answer: answerText,
              } as QuestionAction
            }
            return action
          }))
          currentQuestionIdRef.current = null
          break
        }
      }
    } catch (error) {
      console.error('Error processing tool result:', error)
      toast.error('Failed to create action')
    }
  }

  const addMapMarkers = (locations: LocationPoint[]) => {
    if (!map.current) return
    
    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []
    
    // Add new markers
    locations.forEach((location, index) => {
      if (!location.coordinates || location.coordinates.length !== 2) return
      
      const markerColor = (location as any).color || '#ef4444'  // Use location color or default to red
      
      const el = document.createElement('div')
      el.className = 'custom-marker'
      el.style.cssText = `
        width: 32px;
        height: 32px;
        background-color: ${markerColor};
        border: 2px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      `
      el.textContent = (index + 1).toString()
      
      const popup = new mapboxgl.Popup({ offset: 25 })
        .setHTML(`
          <div style="padding: 12px; min-width: 220px;">
            <h3 style="font-weight: bold; margin-bottom: 8px; font-size: 14px;">${location.name}</h3>
            ${location.emissions ? `<p style="font-size: 12px; margin-bottom: 4px; color: #666;">Emissions: ${location.emissions.toLocaleString()} tons CO2e</p>` : ''}
            ${location.sector ? `<p style="font-size: 12px; margin-bottom: 8px; color: #666;">Sector: ${location.sector}</p>` : ''}
            <button 
              id="learn-more-${location.id}" 
              style="
                width: 100%;
                padding: 8px 12px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border: none;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                transition: all 0.2s;
              "
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.4)'"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              Learn More with AI
            </button>
          </div>
        `)

      // Add click listener after popup opens
      popup.on('open', () => {
        const button = document.getElementById(`learn-more-${location.id}`)
        if (button) {
          button.onclick = () => {
            handleFacilityResearch(location)
            popup.remove()
          }
        }
      })

      const marker = new mapboxgl.Marker(el)
        .setLngLat(location.coordinates as [number, number])
        .setPopup(popup)
        .addTo(map.current!)
      
      markersRef.current.push(marker)
    })
  }

  const focusMapOnLocations = (locations: LocationPoint[]) => {
    if (!map.current || locations.length === 0) return
    
    const validLocations = locations.filter(loc => loc.coordinates && loc.coordinates.length === 2)
    if (validLocations.length === 0) return
    
    if (validLocations.length === 1) {
      // Single location - fly to it
      map.current.flyTo({
        center: validLocations[0].coordinates as [number, number],
        zoom: 12,
        duration: 1500
      })
    } else {
      // Multiple locations - fit bounds
      const bounds = new mapboxgl.LngLatBounds()
      validLocations.forEach(loc => {
        bounds.extend(loc.coordinates as [number, number])
      })
      map.current.fitBounds(bounds, {
        padding: 100,
        duration: 1500,
        maxZoom: 10
      })
    }
  }

  const handleFacilityResearch = async (location: LocationPoint) => {
    const actionId = `facility-research-${Date.now()}`
    
    // Create pending action
    const pendingAction: FacilitySummaryAction = {
      id: actionId,
      type: 'facility_summary',
      timestamp: Date.now(),
      status: 'in_progress',
      query: `Research ${location.name}`,
      facilityName: location.name,
      location,
      summary: 'Researching facility information...',
    }
    setActions(prev => [pendingAction, ...prev])
    setActiveActionId(actionId)

    try {
      const response = await fetch('/api/facility-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilityName: location.name,
          sector: location.sector,
          coordinates: location.coordinates,
          emissions: location.emissions,
        }),
      })

      if (!response.ok) throw new Error('Failed to research facility')

      const data = await response.json()

      // Update with completed action
      setActions(prev => prev.map(action => 
        action.id === actionId
          ? {
              ...action,
              status: 'completed' as const,
              summary: data.summary,
              sources: data.sources,
              keyFacts: data.keyFacts,
            }
          : action
      ))
    } catch (error) {
      console.error('Facility research error:', error)
      setActions(prev => prev.map(action =>
        action.id === actionId
          ? {
              ...action,
              status: 'error' as const,
              error: 'Failed to research facility. Please try again.',
            }
          : action
      ))
    }
  }

  const handleLocationClick = (location: LocationPoint) => {
    if (!map.current || !location.coordinates) return
    
    map.current.flyTo({
      center: location.coordinates as [number, number],
      zoom: 13,
      duration: 1000
    })
    
    // Find and open the marker's popup
    const marker = markersRef.current.find(m => {
      const lngLat = m.getLngLat()
      return lngLat.lng === location.coordinates[0] && lngLat.lat === location.coordinates[1]
    })
    marker?.togglePopup()
  }

  const handleStatisticSectorFilterChange = (actionId: string, sectors: string[]) => {
    const action = actions.find(a => a.id === actionId && a.type === 'statistic') as StatisticAction | undefined
    if (!action) return

    const allLocations = action.locations || []
    const sectorColors = action.sectorColors || {}
    const filteredLocations =
      sectors.length === 0
        ? []
        : allLocations
            .filter(loc => {
              if (!loc.sector) return true
              return sectors.includes(loc.sector)
            })
            .map(loc => ({
              ...loc,
              color: sectorColors[loc.sector ?? ""] || loc.color || '#ef4444',
            }))

    addMapMarkers(filteredLocations)

    if (filteredLocations.length > 0) {
      focusMapOnLocations(filteredLocations)
    }
  }

  const handleActionClick = (actionId: string) => {
    setActiveActionId(actionId)
    const action = actions.find(a => a.id === actionId)
    
    if (action?.type === 'location_list') {
      focusMapOnLocations(action.locations)
    }
  }

  const handleActionDelete = (actionId: string) => {
    setActions(prev => prev.filter(a => a.id !== actionId))
    if (activeActionId === actionId) {
      setActiveActionId(null)
    }
  }

  const handleClearAll = () => {
    setActions([])
    setActiveActionId(null)
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []
  }

  const handleStateSelect = (stateName: string) => {
    setSelectedStateName(stateName)
    
    if (!map.current) return
    const stateData = US_STATES[stateName as keyof typeof US_STATES]
    if (stateData) {
      map.current.flyTo({ center: stateData.center as [number, number], zoom: stateData.zoom, duration: 1500, essential: true })
    }
    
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
    if (map.current) return
    if (!mapContainer.current) return

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || 'YOUR_MAPBOX_ACCESS_TOKEN'

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v10',
      center: [-91.9623, 30.9843],
      zoom: 6.5,
      projection: 'mercator'
    })

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-left')

    map.current.on('load', () => {
      if (!map.current) return
      
      map.current.addSource('states', { type: 'vector', url: 'mapbox://mapbox.us_census_states_2015' })
      
      map.current.addLayer({
        id: 'state-fills',
        type: 'fill',
        source: 'states',
        'source-layer': 'states',
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#1E3A8A',
            '#E0E0E0'
          ],
          'fill-opacity': 0.6
        }
      })
      
      map.current.addLayer({
        id: 'state-borders',
        type: 'line',
        source: 'states',
        'source-layer': 'states',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#1E3A8A',
            '#888888'
          ],
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2,
            1
          ]
        }
      })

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
    })

    return () => {
      map.current?.remove()
    }
  }, [])

  React.useEffect(() => {
    const handleResize = () => {
      setTimeout(() => {
        if (map.current && map.current.loaded()) {
          map.current.resize()
        }
      }, 200)
    }

    window.addEventListener('resize', handleResize)
    
    const resizeObserver = new ResizeObserver(handleResize)
    if (mapContainer.current) {
      resizeObserver.observe(mapContainer.current)
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      resizeObserver.disconnect()
    }
  }, [])

  React.useEffect(() => {
    setTimeout(() => {
      if (map.current && map.current.loaded()) {
        map.current.resize()
      }
    }, 300)
  }, [isRightSidebarOpen, sidebarWidth])

  // Handle sidebar resizing
  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return
      
      const newWidth = window.innerWidth - e.clientX
      const minWidth = 300
      const maxWidth = Math.min(800, window.innerWidth * 0.6)
      
      if (newWidth >= minWidth && newWidth <= maxWidth) {
        setSidebarWidth(newWidth)
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    if (isResizing) {
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)
  }

  React.useEffect(() => {
    if (!map.current) return
    
    const loadAndShowCounties = async () => {
      if (!map.current || !showCounties || !selectedStateName) {
        if (hoveredCountyIdRef.current !== null && map.current) {
          map.current.setFeatureState(
            { source: 'counties', id: hoveredCountyIdRef.current },
            { hover: false }
          )
          hoveredCountyIdRef.current = null
        }
        if (map.current?.getLayer('county-borders')) {
          map.current.setLayoutProperty('county-borders', 'visibility', 'none')
        }
        if (map.current?.getLayer('county-fills')) {
          map.current.setLayoutProperty('county-fills', 'visibility', 'none')
        }
        return
      }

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
        if (!map.current.getSource('counties')) {
          const url = `https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json`
          const response = await fetch(url)
          const geojson = await response.json()
          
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

          map.current.addLayer({
            id: 'county-fills',
            type: 'fill',
            source: 'counties',
            paint: {
              'fill-color': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                '#3B82F6',
                '#088'
              ],
              'fill-opacity': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                0.4,
                0.15
              ]
            }
          })

          map.current.addLayer({
            id: 'county-borders',
            type: 'line',
            source: 'counties',
            paint: {
              'line-color': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                '#3B82F6',
                '#088'
              ],
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                2,
                1.5
              ],
              'line-opacity': 0.9
            }
          })

          map.current.on('mousemove', 'county-fills', (e) => {
            if (!map.current) return
            if (e.features && e.features.length > 0) {
              if (hoveredCountyIdRef.current !== null) {
                map.current.setFeatureState(
                  { source: 'counties', id: hoveredCountyIdRef.current },
                  { hover: false }
                )
              }
              const newId = e.features[0].id
              if (newId !== undefined) {
                hoveredCountyIdRef.current = newId
                map.current.setFeatureState(
                  { source: 'counties', id: newId },
                  { hover: true }
                )
              }
            }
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
            map.current.getCanvas().style.cursor = ''
          })
        } else {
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
          {useLangChain && (
            <div className="px-2 py-1 text-xs font-medium bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 rounded-md">
              🔗 LangChain
            </div>
          )}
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
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex-1 w-full relative min-h-0 h-full">
          <div 
            ref={mapContainer} 
            className="absolute inset-0 w-full h-full"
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
            <form onSubmit={handleSubmit}>
              <PromptInput
                value={input}
                onValueChange={setInput}
                isLoading={isLoading}
                className="w-full"
              >
                <PromptInputTextarea 
                  placeholder="Ask about climate data..." 
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmit()
                    }
                  }}
                />
                <PromptInputActions className="justify-end pt-2">
                  <PromptInputAction
                    tooltip={isLoading ? "Stop generation" : "Send message"}
                  >
                    <Button
                      type="submit"
                      variant="default"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={(e) => {
                        if (isLoading) {
                          e.preventDefault()
                          stop()
                        }
                      }}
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
            </form>
          </div>
        </div>
        
        {/* Right Sidebar */}
        <div 
          className={`border-l bg-background flex-shrink-0 relative min-h-0 ${
            isRightSidebarOpen ? '' : 'w-0 border-l-0'
          }`}
          style={isRightSidebarOpen ? { width: `${sidebarWidth}px` } : undefined}
        >
          {isRightSidebarOpen && (
            <>
              {/* Resize Handle */}
              <div
                className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors group z-50 flex items-center justify-center"
                onMouseDown={handleResizeStart}
              >
                {/* Wider hit area */}
                <div className="absolute left-0 top-0 bottom-0 w-4 -translate-x-1/2" />
                
                {/* Visual grip handle */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-border group-hover:bg-blue-500 rounded-full p-1.5 shadow-sm transition-colors pointer-events-none">
                  <div className="flex flex-col gap-1">
                    <div className="w-0.5 h-3 bg-background/80 rounded-full"></div>
                    <div className="w-0.5 h-3 bg-background/80 rounded-full"></div>
                  </div>
                </div>
              </div>
              <CopilotRightSidebar
                actions={actions}
                activeActionId={activeActionId}
                onActionClick={handleActionClick}
                onActionDelete={handleActionDelete}
                onLocationClick={handleLocationClick}
                onStatisticSectorFilterChange={handleStatisticSectorFilterChange}
                onClearAll={handleClearAll}
                onPrefillPrompt={(p) => setInput(p)}
              />
            </>
          )}
        </div>
      </div>
    </LayoutWrapper>
  )
}
