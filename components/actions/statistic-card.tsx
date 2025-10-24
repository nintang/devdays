"use client"

import { StatisticAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useEffect, useMemo, useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Checkbox } from "@/components/ui/checkbox"

interface StatisticCardProps {
  action: StatisticAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
  onSectorFilterChange?: (selectedSectors: string[]) => void
}

function formatLargeNumber(value: number): string {
  const absValue = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  
  if (absValue >= 1_000_000_000) {
    // Billions
    return `${sign}${(absValue / 1_000_000_000).toFixed(1)}B`
  } else if (absValue >= 1_000_000) {
    // Millions
    return `${sign}${(absValue / 1_000_000).toFixed(1)}M`
  } else if (absValue >= 1_000) {
    // Thousands
    return `${sign}${(absValue / 1_000).toFixed(1)}K`
  }
  
  return value.toLocaleString()
}

export function StatisticCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
  onSectorFilterChange,
}: StatisticCardProps) {
  const [isOpen, setIsOpen] = useState(false)
  const sectorKeys = useMemo(
    () => (action.breakdown || []).map((item) => item.Sector).filter(Boolean),
    [action.breakdown]
  )
  const [selectedSectors, setSelectedSectors] = useState<string[]>(sectorKeys)

  useEffect(() => {
    setSelectedSectors(sectorKeys)
  }, [action.id, sectorKeys.join("|")])

  useEffect(() => {
    onSectorFilterChange?.(selectedSectors)
  }, [selectedSectors, onSectorFilterChange])

  const toggleSector = (sector: string) => {
    setSelectedSectors((prev) => {
      if (prev.includes(sector)) {
        return prev.filter((s) => s !== sector)
      }
      return [...prev, sector]
    })
  }

  const formatEmissions = (value: number): string => {
    const absValue = Math.abs(value)
    if (absValue >= 1_000_000_000) {
      return `${(value / 1_000_000_000).toFixed(2)}B`
    } else if (absValue >= 1_000_000) {
      return `${(value / 1_000_000).toFixed(2)}M`
    } else if (absValue >= 1_000) {
      return `${(value / 1_000).toFixed(2)}K`
    }
    return value.toLocaleString()
  }

  const getTrendIcon = (trend?: "up" | "down" | "stable") => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-red-500" />
      case "down":
        return <TrendingDown className="h-4 w-4 text-green-500" />
      case "stable":
        return <Minus className="h-4 w-4 text-muted-foreground" />
      default:
        return null
    }
  }

  const getTrendColor = (trend?: "up" | "down" | "stable") => {
    switch (trend) {
      case "up":
        return "text-red-600"
      case "down":
        return "text-green-600"
      case "stable":
        return "text-muted-foreground"
      default:
        return ""
    }
  }

  const hasBreakdown = action.breakdown && action.breakdown.length > 0

  return (
    <ActionCardWrapper
      title={action.title}
      description={action.description}
      status={action.status}
      timestamp={action.timestamp}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
    >
      <div className="grid grid-cols-1 gap-3">
        {action.metrics.map((metric, index) => (
          <div
            key={index}
            className="flex items-start justify-between p-3 rounded-lg border bg-card"
          >
            <div className="space-y-1 flex-1">
              <p className="text-xs text-muted-foreground font-medium">
                {metric.label}
              </p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold">
                  {typeof metric.value === "number"
                    ? formatLargeNumber(metric.value)
                    : metric.value}
                </p>
                {metric.unit && (
                  <span className="text-sm text-muted-foreground">
                    {metric.unit}
                  </span>
                )}
              </div>
              {metric.change !== undefined && (
                <div className="flex items-center gap-1">
                  {getTrendIcon(metric.trend)}
                  <span
                    className={cn(
                      "text-xs font-medium",
                      getTrendColor(metric.trend)
                    )}
                  >
                    {metric.change > 0 ? "+" : ""}
                    {metric.change}%
                  </span>
                </div>
              )}
            </div>
            {metric.trend && (
              <Badge
                variant="outline"
                className={cn("text-xs", getTrendColor(metric.trend))}
              >
                {metric.trend}
              </Badge>
            )}
          </div>
        ))}
        {action.metrics.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No statistics available
          </p>
        )}

        {hasBreakdown && (
          <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-3 rounded-lg border bg-card hover:bg-accent transition-colors">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Sector Breakdown
                </span>
                <Badge variant="secondary" className="text-xs">
                  {action.breakdown?.length || 0}
                </Badge>
              </div>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 mt-2">
              {action.breakdown?.map((item, index) => {
                const sectorColor = action.sectorColors?.[item.Sector] || '#3b82f6'
                const isSelected = selectedSectors.includes(item.Sector)
                return (
                  <div
                    key={index}
                    className={cn(
                      "flex items-center gap-4 p-3 rounded-lg border bg-card/50 transition-colors",
                      !isSelected && "opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-2 flex-1">
                      <div 
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: sectorColor }}
                      />
                      <p className="text-xs font-medium break-words leading-tight">
                        {item.Sector.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">
                        {formatEmissions(item.Emissions)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        tons CO2e
                      </p>
                    </div>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSector(item.Sector)}
                      className="h-4 w-4 ml-1"
                    />
                  </div>
                )
              })}
            </CollapsibleContent>
          </Collapsible>
        )}

        {action.locations && action.locations.length > 0 && (
          <div className="p-3 rounded-lg border bg-card/30">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              <span className="text-xs font-medium text-muted-foreground">
                {action.locations.length} assets plotted on map
              </span>
            </div>
            {action.sectorColors && Object.keys(action.sectorColors).length > 0 && (
              <div className="space-y-1.5 mt-2 pt-2 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-1">Map Legend</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(action.sectorColors).map(([sector, color]) => (
                    <div key={sector} className="flex items-center gap-1.5">
                      <div 
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-xs text-muted-foreground">
                        {sector.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ActionCardWrapper>
  )
}
