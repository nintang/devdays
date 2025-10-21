"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  MapPin,
  LineChart,
  BarChart3,
  PieChart,
  Layers,
  MessageSquareText,
  Building2,
} from "lucide-react"

type GalleryItem = {
  key: string
  title: string
  description: string
  icon: React.ReactNode
  examplePrompt: string
}

interface ActionGalleryProps {
  onSelectPrompt?: (prompt: string) => void
}

const ITEMS: GalleryItem[] = [
  {
    key: "question",
    title: "Ask a question",
    description: "Freeform questions about climate and emissions data.",
    icon: <MessageSquareText className="h-4 w-4" />,
    examplePrompt: "Explain Louisiana emissions trends in the last 10 years",
  },
  {
    key: "locations",
    title: "Find locations",
    description: "Discover top emitting assets in the focused region.",
    icon: <MapPin className="h-4 w-4" />,
    examplePrompt: "Show top 10 emitting facilities in Louisiana",
  },
  {
    key: "statistics",
    title: "Get statistics",
    description: "Key metrics and sector breakdowns for a region.",
    icon: <BarChart3 className="h-4 w-4" />,
    examplePrompt: "Emissions statistics and sector breakdown for Louisiana",
  },
  {
    key: "time-series",
    title: "Time series",
    description: "View emissions over time as a line or area chart.",
    icon: <LineChart className="h-4 w-4" />,
    examplePrompt: "Emissions over time for power sector in Louisiana",
  },
  {
    key: "compare",
    title: "Compare regions",
    description: "Compare emissions between regions or sectors.",
    icon: <PieChart className="h-4 w-4" />,
    examplePrompt: "Compare emissions between Louisiana and Texas",
  },
  {
    key: "map-layer",
    title: "Map layer",
    description: "Toggle heatmaps or overlays to visualize patterns.",
    icon: <Layers className="h-4 w-4" />,
    examplePrompt: "Show heatmap of emissions across Louisiana",
  },
  {
    key: "facility-research",
    title: "Facility research",
    description: "Research a specific facility with sources and summary.",
    icon: <Building2 className="h-4 w-4" />,
    examplePrompt: "Research Exxon Baton Rouge Refinery",
  },
]

export function ActionGallery({ onSelectPrompt }: ActionGalleryProps) {
  return (
    <div className="border-b px-4 py-3">
      <h3 className="text-sm font-semibold mb-2">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-2">
        {ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => onSelectPrompt?.(item.examplePrompt)}
            className="flex flex-col items-center gap-1.5 rounded-lg border bg-card p-2.5 hover:bg-accent hover:text-accent-foreground transition-colors text-center"
          >
            <div className="h-7 w-7 inline-flex items-center justify-center rounded-md bg-muted text-muted-foreground">
              {item.icon}
            </div>
            <span className="text-xs font-medium leading-tight">{item.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default ActionGallery


