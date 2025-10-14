"use client"

import { LocationListAction, LocationPoint } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { MapPin, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface LocationListCardProps {
  action: LocationListAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
  onLocationClick?: (location: LocationPoint) => void
}

export function LocationListCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
  onLocationClick,
}: LocationListCardProps) {
  const formatEmissions = (emissions?: number) => {
    if (!emissions) return "N/A"
    if (emissions > 1000000) return `${(emissions / 1000000).toFixed(2)}M tons`
    if (emissions > 1000) return `${(emissions / 1000).toFixed(2)}K tons`
    return `${emissions.toFixed(2)} tons`
  }

  return (
    <ActionCardWrapper
      title={action.title}
      description={`${action.total} locations found`}
      status={action.status}
      timestamp={action.timestamp}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
    >
      <div className="space-y-2">
        {action.locations.map((location, index) => (
          <div
            key={location.id}
            className={cn(
              "flex items-start gap-3 p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer group"
            )}
            onClick={(e) => {
              e.stopPropagation()
              onLocationClick?.(location)
            }}
          >
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold flex-shrink-0">
              {index + 1}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-sm break-words group-hover:text-primary transition-colors leading-tight">
                  {location.name}
                </p>
                <MapPin className="h-3 w-3 text-muted-foreground flex-shrink-0 mt-0.5" />
              </div>
              {location.emissions && (
                <div className="flex items-center gap-2 flex-wrap">
                  <TrendingUp className="h-3 w-3 text-orange-500 flex-shrink-0" />
                  <span className="text-xs text-muted-foreground">
                    {formatEmissions(location.emissions)}
                  </span>
                </div>
              )}
              {location.sector && (
                <Badge variant="secondary" className="text-xs truncate max-w-full">
                  {location.sector}
                </Badge>
              )}
            </div>
          </div>
        ))}
        {action.locations.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No locations found
          </p>
        )}
      </div>
    </ActionCardWrapper>
  )
}

