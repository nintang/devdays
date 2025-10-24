"use client"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface VersionTagProps {
  version: string;
  variant?: "default" | "secondary" | "outline";
  size?: "sm" | "default" | "lg";
}

export function VersionTag({ 
  version, 
  variant = "outline", 
  size = "sm" 
}: VersionTagProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant={variant} 
            className={`text-xs ${size === "sm" ? "px-1.5 py-0.5" : size === "lg" ? "px-3 py-1" : ""}`}
          >
            {version}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <div className="space-y-1">
            <p className="font-medium">Climate TRACE Release</p>
            <p className="text-xs text-muted-foreground">Data version for reproducibility</p>
            <p className="text-xs">{version} - November 2024</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
