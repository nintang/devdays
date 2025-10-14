"use client"

import { MapLayerAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { Map, Eye, EyeOff } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"

interface MapLayerCardProps {
  action: MapLayerAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
  onToggleVisibility?: (visible: boolean) => void
}

export function MapLayerCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
  onToggleVisibility,
}: MapLayerCardProps) {
  const layerTypeLabels = {
    heatmap: "Heat Map",
    choropleth: "Choropleth",
    geojson: "GeoJSON Layer",
  }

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
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Map className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {layerTypeLabels[action.layerType]}
            </span>
          </div>
          <Badge variant="secondary" className="text-xs">
            {action.layerId}
          </Badge>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
          <div className="flex items-center gap-2">
            {action.visible ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4 text-muted-foreground" />
            )}
            <Label htmlFor={`layer-toggle-${action.id}`} className="text-sm cursor-pointer">
              {action.visible ? "Layer Visible" : "Layer Hidden"}
            </Label>
          </div>
          <Switch
            id={`layer-toggle-${action.id}`}
            checked={action.visible}
            onCheckedChange={(checked) => {
              onToggleVisibility?.(checked)
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {action.description && (
          <p className="text-xs text-muted-foreground">{action.description}</p>
        )}
      </div>
    </ActionCardWrapper>
  )
}

