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
  MessageSquareText,
  Building2,
  Factory,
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
    description: "General climate questions or clarifications.",
    icon: <MessageSquareText className="h-4 w-4" />,
    examplePrompt: "How are emissions regulated in Louisiana?",
  },
  {
    key: "top-emitters",
    title: "Top emitters",
    description: "Rank facilities by emissions in the selected state.",
    icon: <MapPin className="h-4 w-4" />,
    examplePrompt: "Show top 10 emitting facilities in Louisiana",
  },
  {
    key: "statistics",
    title: "Get statistics",
    description: "Total emissions, sector mix, and map markers.",
    icon: <BarChart3 className="h-4 w-4" />,
    examplePrompt: "Give me emissions stats for Louisiana this year",
  },
  {
    key: "asset-type",
    title: "Find asset type",
    description: "Filter facilities by asset type within a region.",
    icon: <Factory className="h-4 w-4" />,
    examplePrompt: "List refineries operating in Louisiana",
  },
  {
    key: "compare",
    title: "Compare regions",
    description: "Contrast emissions across states or sectors.",
    icon: <PieChart className="h-4 w-4" />,
    examplePrompt: "Compare emissions between Louisiana and Texas",
  },
  {
    key: "time-series",
    title: "Trend over time",
    description: "Plot recent emissions totals for a sector.",
    icon: <LineChart className="h-4 w-4" />,
    examplePrompt: "Emissions over time for power sector in Louisiana",
  },
  {
    key: "facility-research",
    title: "Facility research",
    description: "Summaries, sources, and facts for a facility.",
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
