"use client"

import { StatisticAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface StatisticCardProps {
  action: StatisticAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
}

export function StatisticCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
}: StatisticCardProps) {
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
                    ? metric.value.toLocaleString()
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
      </div>
    </ActionCardWrapper>
  )
}

