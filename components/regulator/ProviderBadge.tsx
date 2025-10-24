"use client"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { CtProvider } from "@/lib/types/climatetrace"
import { ExternalLink } from "lucide-react"

interface ProviderBadgeProps {
  provider: CtProvider;
  variant?: "default" | "secondary" | "outline";
  size?: "sm" | "default" | "lg";
  showTooltip?: boolean;
}

export function ProviderBadge({ 
  provider, 
  variant = "secondary", 
  size = "default",
  showTooltip = true 
}: ProviderBadgeProps) {
  const badge = (
    <Badge variant={variant} className={`text-xs ${size === "sm" ? "px-1.5 py-0.5" : size === "lg" ? "px-3 py-1" : ""}`}>
      {provider.name}
      {provider.methodology_url && (
        <ExternalLink className="ml-1 h-3 w-3" />
      )}
    </Badge>
  );

  if (!showTooltip || !provider.methodology_url) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badge}
        </TooltipTrigger>
        <TooltipContent>
          <div className="space-y-1">
            <p className="font-medium">{provider.name}</p>
            <p className="text-xs text-muted-foreground">Methodology & Attribution</p>
            <p className="text-xs">{provider.attribution}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
