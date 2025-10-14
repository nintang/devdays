"use client"

import { QuestionAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { MessageCircle } from "lucide-react"

interface QuestionCardProps {
  action: QuestionAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
}

export function QuestionCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
}: QuestionCardProps) {
  return (
    <ActionCardWrapper
      title="Question"
      description={action.question}
      status={action.status}
      timestamp={action.timestamp}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-2">
          <MessageCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Question:</p>
            <p className="text-sm">{action.question}</p>
          </div>
        </div>
        {action.answer && (
          <div className="flex items-start gap-2 pl-6 border-l-2 border-primary/20">
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-primary">Answer:</p>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {action.answer}
              </p>
            </div>
          </div>
        )}
        {!action.answer && action.status === "in_progress" && (
          <div className="pl-6 border-l-2 border-primary/20">
            <p className="text-sm text-muted-foreground italic">Generating answer...</p>
          </div>
        )}
      </div>
    </ActionCardWrapper>
  )
}

