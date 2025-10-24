"use client"

import { Action, LocationPoint } from "@/lib/types/actions"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"
import { ActionGallery } from "@/components/actions-gallery"
import {
  LocationListCard,
  QuestionCard,
  ChartCard,
  StatisticCard,
  MapLayerCard,
} from "@/components/actions"
import { FacilitySummaryCard } from "@/components/actions/facility-summary-card"

interface CopilotRightSidebarProps {
  actions: Action[]
  activeActionId: string | null
  onActionClick: (actionId: string) => void
  onActionDelete: (actionId: string) => void
  onActionRetry?: (actionId: string) => void
  onLocationClick?: (location: LocationPoint) => void
  onLayerToggle?: (actionId: string, visible: boolean) => void
  onClearAll?: () => void
  onPrefillPrompt?: (prompt: string) => void
  onStatisticSectorFilterChange?: (actionId: string, sectors: string[]) => void
}

export function CopilotRightSidebar({
  actions,
  activeActionId,
  onActionClick,
  onActionDelete,
  onActionRetry,
  onLocationClick,
  onLayerToggle,
  onClearAll,
  onPrefillPrompt,
  onStatisticSectorFilterChange,
}: CopilotRightSidebarProps) {
  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between flex-shrink-0 min-h-0">
        <div>
          <h2 className="text-lg font-semibold">Action Tracker</h2>
          <p className="text-xs text-muted-foreground">
            {actions.length} {actions.length === 1 ? "action" : "actions"}
          </p>
        </div>
        {actions.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="h-8"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      {/* Actions List */}
      <ScrollArea className="flex-1 min-h-0">
        {/* Quick Actions (Gallery) */}
        <ActionGallery onSelectPrompt={onPrefillPrompt} />
        
        <div className="p-4 space-y-3 pb-8">
          {actions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-muted-foreground"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p className="text-sm text-muted-foreground mb-1">No actions yet</p>
              <p className="text-xs text-muted-foreground">
                Ask a question to get started
              </p>
            </div>
          ) : (
            actions.map((action) => {
              const isActive = action.id === activeActionId
              const commonProps = {
                isActive,
                onClick: () => onActionClick(action.id),
                onDelete: () => onActionDelete(action.id),
                onRetry: onActionRetry ? () => onActionRetry(action.id) : undefined,
              }

              switch (action.type) {
                case "location_list":
                  return (
                    <LocationListCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                      onLocationClick={onLocationClick}
                    />
                  )
                case "question":
                  return (
                    <QuestionCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                    />
                  )
                case "chart":
                  return (
                    <ChartCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                    />
                  )
                case "statistic":
                  return (
                    <StatisticCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                      onSectorFilterChange={(sectors) =>
                        onStatisticSectorFilterChange?.(action.id, sectors)
                      }
                    />
                  )
                case "map_layer":
                  return (
                    <MapLayerCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                      onToggleVisibility={(visible) =>
                        onLayerToggle?.(action.id, visible)
                      }
                    />
                  )
                case "facility_summary":
                  return (
                    <FacilitySummaryCard
                      key={action.id}
                      action={action}
                      {...commonProps}
                    />
                  )
                default:
                  return null
              }
            })
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
