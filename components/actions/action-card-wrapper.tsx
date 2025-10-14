"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { X, RefreshCw } from "lucide-react"
import { ActionStatus } from "@/lib/types/actions"
import { cn } from "@/lib/utils"

interface ActionCardWrapperProps {
  title: string
  description?: string
  status: ActionStatus
  timestamp: number
  onDelete?: () => void
  onRetry?: () => void
  isActive?: boolean
  onClick?: () => void
  children: React.ReactNode
  className?: string
}

export function ActionCardWrapper({
  title,
  description,
  status,
  timestamp,
  onDelete,
  onRetry,
  isActive,
  onClick,
  children,
  className,
}: ActionCardWrapperProps) {
  const statusColor = {
    pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
    in_progress: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    completed: "bg-green-500/10 text-green-600 border-green-500/20",
    error: "bg-red-500/10 text-red-600 border-red-500/20",
  }[status]

  const timeAgo = getTimeAgo(timestamp)

  return (
    <Card
      className={cn(
        "transition-all duration-200 hover:shadow-md cursor-pointer",
        isActive && "ring-2 ring-primary",
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0 space-y-1">
            <CardTitle className="text-base font-semibold break-words leading-tight">{title}</CardTitle>
            {description && (
              <CardDescription className="text-xs break-words">{description}</CardDescription>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Badge variant="outline" className={cn("text-xs", statusColor)}>
              {status}
            </Badge>
            {status === "error" && onRetry && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation()
                  onRetry()
                }}
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete()
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{timeAgo}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

