"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CtObservation } from "@/lib/types/climatetrace"
import { ProviderBadge } from "./ProviderBadge"
import { VersionTag } from "./VersionTag"
import { AlertTriangle, TrendingUp, TrendingDown } from "lucide-react"

interface FacilityComparisonCardProps {
  facilityId: string;
  companyData?: any; // Company reported data from unified schema
  ctData: CtObservation[];
  year: number;
  gas: "CO2" | "CH4" | "N2O" | "CO2e-100" | "CO2e-20";
}

export function FacilityComparisonCard({ 
  facilityId, 
  companyData, 
  ctData, 
  year, 
  gas 
}: FacilityComparisonCardProps) {
  // Get CT data for the specified year and gas
  const ctObservation = ctData.find(
    obs => obs.year === year && obs.gas === gas && obs.period_type === "annual"
  );

  // Calculate delta
  const companyEmissions = companyData?.emissions_CO2e_metric_tons || 0;
  const ctEmissions = ctObservation?.emissions_tons || 0;
  const delta = companyEmissions - ctEmissions;
  const deltaPercent = ctEmissions > 0 ? (delta / ctEmissions) * 100 : 0;

  const getDeltaIcon = () => {
    if (Math.abs(deltaPercent) < 5) return null; // Within 5% is acceptable
    return delta > 0 ? <TrendingUp className="h-4 w-4 text-red-500" /> : <TrendingDown className="h-4 w-4 text-green-500" />;
  };

  const getDeltaColor = () => {
    if (Math.abs(deltaPercent) < 5) return "text-gray-600";
    return delta > 0 ? "text-red-600" : "text-green-600";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Facility Comparison</span>
          <div className="flex items-center gap-2">
            {ctObservation && (
              <>
                <ProviderBadge 
                  provider={{
                    provider_id: ctObservation.provider_id,
                    name: ctObservation.provider_id.charAt(0).toUpperCase() + ctObservation.provider_id.slice(1),
                    sectors: ["power"],
                    attribution: "CC BY 4.0 – Climate TRACE coalition"
                  }}
                  size="sm"
                />
                <VersionTag version={ctObservation.ct_release || "v4.0"} />
              </>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Company Reported Data */}
        <div className="space-y-2">
          <h4 className="font-medium text-sm text-muted-foreground">Company Reported</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-2xl font-bold">
                {companyEmissions.toLocaleString()} tCO₂e
              </p>
              <p className="text-xs text-muted-foreground">Total emissions</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Facility: {companyData?.facility_name || "N/A"}</p>
              <p className="text-sm text-muted-foreground">Company: {companyData?.company_name || "N/A"}</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Climate TRACE Data */}
        <div className="space-y-2">
          <h4 className="font-medium text-sm text-muted-foreground">Climate TRACE</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-2xl font-bold">
                {ctEmissions.toLocaleString()} tCO₂e
              </p>
              <p className="text-xs text-muted-foreground">Estimated emissions</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Asset: {ctObservation?.asset_name || "N/A"}</p>
              <p className="text-sm text-muted-foreground">Owner: {ctObservation?.owner_name || "N/A"}</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Delta Analysis */}
        <div className="space-y-2">
          <h4 className="font-medium text-sm text-muted-foreground">Discrepancy Analysis</h4>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getDeltaIcon()}
              <span className="text-sm">Difference:</span>
            </div>
            <div className="text-right">
              <p className={`font-bold ${getDeltaColor()}`}>
                {delta > 0 ? "+" : ""}{delta.toLocaleString()} tCO₂e
              </p>
              <p className={`text-xs ${getDeltaColor()}`}>
                ({delta > 0 ? "+" : ""}{deltaPercent.toFixed(1)}%)
              </p>
            </div>
          </div>
          
          {Math.abs(deltaPercent) > 10 && (
            <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-yellow-800">
                Significant discrepancy detected. Manual review recommended.
              </p>
            </div>
          )}
        </div>

        {/* Ownership Information */}
        {ctObservation && (
          <>
            <Separator />
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-muted-foreground">Ownership Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p><span className="font-medium">Owner:</span> {ctObservation.owner_name}</p>
                  <p><span className="font-medium">Parent:</span> {ctObservation.owner_parent}</p>
                </div>
                <div>
                  <p><span className="font-medium">Group:</span> {ctObservation.owner_grouping}</p>
                  <p><span className="font-medium">Ownership %:</span> {ctObservation.owner_percent}%</p>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
