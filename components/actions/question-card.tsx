"use client"

import { QuestionAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { MessageCircle } from "lucide-react"
import ReactMarkdown from "react-markdown"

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
      status={action.status}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
      compact={true}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-2">
          <MessageCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm">{action.question}</p>
          </div>
        </div>
        {action.answer && (
          <div className="flex items-start gap-2 pl-6 border-l-2 border-primary/20">
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-primary">Answer:</p>
              <div className="text-sm text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown
                  components={{
                    h2: ({ node, ...props }) => <h2 className="text-base font-semibold mt-4 mb-2" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-sm font-semibold mt-3 mb-1" {...props} />,
                    ul: ({ node, ...props }) => <ul className="my-2 ml-4 list-disc" {...props} />,
                    ol: ({ node, ...props }) => <ol className="my-2 ml-4 list-decimal" {...props} />,
                    li: ({ node, ...props }) => <li className="my-1" {...props} />,
                    p: ({ node, ...props }) => <p className="my-2" {...props} />,
                    strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
                    code: ({ node, ...props }) => <code className="bg-muted px-1 py-0.5 rounded text-xs" {...props} />,
                  }}
                >
                  {action.answer}
                </ReactMarkdown>
              </div>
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

