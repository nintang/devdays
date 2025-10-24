"use client"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { CalendarDays, Calendar } from "lucide-react"

interface GranularityToggleProps {
  value: "annual" | "monthly";
  onValueChange: (value: "annual" | "monthly") => void;
  disabled?: boolean;
}

export function GranularityToggle({ 
  value, 
  onValueChange, 
  disabled = false 
}: GranularityToggleProps) {
  return (
    <ToggleGroup 
      type="single" 
      value={value} 
      onValueChange={onValueChange}
      disabled={disabled}
      className="border rounded-md"
    >
      <ToggleGroupItem 
        value="annual" 
        aria-label="Annual data"
        className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <Calendar className="h-4 w-4 mr-1" />
        Annual
      </ToggleGroupItem>
      <ToggleGroupItem 
        value="monthly" 
        aria-label="Monthly data"
        className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <CalendarDays className="h-4 w-4 mr-1" />
        Monthly
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
