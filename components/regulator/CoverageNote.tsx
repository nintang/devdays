"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Info } from "lucide-react"

interface CoverageNoteProps {
  sector: string;
  className?: string;
}

const coverageMessages: Record<string, string> = {
  power: "Power asset coverage varies by region and technology type. Monthly data available since 2021.",
  oil_and_gas: "Oil & gas coverage includes upstream, midstream, and downstream facilities. Some smaller assets may not be included.",
  coal_mining: "Coal mining coverage focuses on major operations. Artisanal and small-scale mining may be underrepresented.",
  cement: "Cement facility coverage includes major production plants. Some smaller facilities may not be tracked.",
  steel: "Steel coverage includes integrated steel mills and electric arc furnaces. Smaller facilities may be excluded.",
  aviation: "Aviation coverage includes commercial flights and airport operations. Private and military aviation may not be included.",
  shipping: "Shipping coverage includes major commercial vessels. Some smaller vessels may not be tracked.",
  road_transportation: "Road transportation coverage varies by region and data availability.",
  waste: "Waste sector coverage includes major landfills and waste-to-energy facilities."
};

export function CoverageNote({ sector, className }: CoverageNoteProps) {
  const message = coverageMessages[sector] || "Coverage information not available for this sector.";
  
  return (
    <Alert className={className}>
      <Info className="h-4 w-4" />
      <AlertDescription className="text-sm">
        {message}
      </AlertDescription>
    </Alert>
  );
}
