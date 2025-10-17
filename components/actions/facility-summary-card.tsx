"use client"

import { FacilitySummaryAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { ExternalLink, MapPin, TrendingUp, Lightbulb } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

interface FacilitySummaryCardProps {
  action: FacilitySummaryAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
}

export function FacilitySummaryCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
}: FacilitySummaryCardProps) {
  return (
    <ActionCardWrapper
      title={`Facility Research: ${action.facilityName}`}
      description="AI-powered analysis with real-world data"
      status={action.status}
      timestamp={action.timestamp}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
    >
      <div className="space-y-4">
        {/* Location Info */}
        {action.location && (
          <div className="flex items-center gap-2 p-3 rounded-lg border bg-card/30">
            <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Location</p>
              <p className="text-sm font-medium break-words">
                {action.location.coordinates
                  ? `${action.location.coordinates[1].toFixed(4)}°N, ${action.location.coordinates[0].toFixed(4)}°W`
                  : 'Unknown'}
              </p>
            </div>
            {action.location.sector && (
              <Badge variant="secondary" className="text-xs">
                {action.location.sector.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Badge>
            )}
          </div>
        )}

        {/* Emissions Info */}
        {action.location?.emissions && (
          <div className="flex items-center gap-2 p-3 rounded-lg border bg-orange-500/10 border-orange-500/20">
            <TrendingUp className="h-4 w-4 text-orange-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Annual Emissions</p>
              <p className="text-sm font-semibold">
                {action.location.emissions.toLocaleString()} tons CO2e
              </p>
            </div>
          </div>
        )}

        <Separator />

        {/* Summary */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Lightbulb className="h-3 w-3 text-white" />
            </div>
            <h4 className="text-sm font-semibold">AI Analysis</h4>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {action.summary}
          </p>
        </div>

        {/* Key Facts */}
        {action.keyFacts && action.keyFacts.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Key Facts</h4>
            <ul className="space-y-2">
              {action.keyFacts.map((fact, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                  <span className="flex-1 leading-relaxed">{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Sources */}
        {action.sources && action.sources.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Sources</h4>
            <div className="space-y-2">
              {action.sources.map((source, index) => (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 p-2 rounded-lg border bg-card/50 hover:bg-accent transition-colors group"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5 group-hover:text-primary transition-colors" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium break-words group-hover:text-primary transition-colors">
                      {source.title}
                    </p>
                    {source.snippet && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {source.snippet}
                      </p>
                    )}
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </ActionCardWrapper>
  )
}

