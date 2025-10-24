"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FacilityComparisonCard } from "./FacilityComparisonCard"
import { fetchCtAssetById } from "@/lib/services/climatetrace"
import { CtObservation } from "@/lib/types/climatetrace"
import { CheckCircle, AlertTriangle, MessageSquare, Flag, Save } from "lucide-react"

interface FacilityDetailViewProps {
  facilityId: string;
}

// Mock company data
const mockCompanyData = {
  facility_id: "power_001",
  facility_name: "Big Bend Power Station",
  company_name: "Tampa Electric Company",
  sector: "power",
  emissions_CO2e_metric_tons: 4200000,
  reporting_year: 2024,
  verification_status: "under_review"
};

export function FacilityDetailView({ facilityId }: FacilityDetailViewProps) {
  const [ctData, setCtData] = useState<CtObservation[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const [selectedGas, setSelectedGas] = useState<"CO2" | "CH4" | "N2O" | "CO2e-100" | "CO2e-20">("CO2e-100");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFacilityData();
  }, [facilityId]);

  const loadFacilityData = async () => {
    setLoading(true);
    try {
      const data = await fetchCtAssetById(facilityId);
      setCtData(data);
    } catch (error) {
      console.error("Error loading facility data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      verified: { variant: "default" as const, label: "Verified", icon: CheckCircle },
      under_review: { variant: "secondary" as const, label: "Under Review", icon: AlertTriangle },
      flagged: { variant: "destructive" as const, label: "Flagged", icon: Flag }
    };
    
    const config = variants[status as keyof typeof variants] || variants.under_review;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const handleAction = (action: string) => {
    console.log(`Action: ${action} for facility ${facilityId}`);
    // In a real app, this would make API calls
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-muted-foreground">Loading facility data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      {/* Facility Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{mockCompanyData.facility_name}</span>
            {getStatusBadge(mockCompanyData.verification_status)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Facility ID</p>
              <p className="font-medium">{mockCompanyData.facility_id}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Company</p>
              <p className="font-medium">{mockCompanyData.company_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Sector</p>
              <p className="font-medium capitalize">{mockCompanyData.sector}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Reporting Year</p>
              <p className="font-medium">{mockCompanyData.reporting_year}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comparison Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Comparison Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Year:</label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2023">2023</SelectItem>
                  <SelectItem value="2022">2022</SelectItem>
                  <SelectItem value="2021">2021</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Gas:</label>
              <Select value={selectedGas} onValueChange={(value: any) => setSelectedGas(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CO2e-100">CO₂e-100</SelectItem>
                  <SelectItem value="CO2">CO₂</SelectItem>
                  <SelectItem value="CH4">CH₄</SelectItem>
                  <SelectItem value="N2O">N₂O</SelectItem>
                  <SelectItem value="CO2e-20">CO₂e-20</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Facility Comparison */}
      <FacilityComparisonCard
        facilityId={facilityId}
        companyData={mockCompanyData}
        ctData={ctData}
        year={selectedYear}
        gas={selectedGas}
      />

      {/* Notes & Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Notes & Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Review Notes</label>
            <Textarea
              placeholder="Add your review notes here..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Button onClick={() => handleAction("verify")} className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Verify
            </Button>
            <Button variant="outline" onClick={() => handleAction("request_clarification")} className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Request Clarification
            </Button>
            <Button variant="destructive" onClick={() => handleAction("flag")} className="flex items-center gap-2">
              <Flag className="h-4 w-4" />
              Flag
            </Button>
            <Button variant="secondary" onClick={() => handleAction("save_notes")} className="flex items-center gap-2">
              <Save className="h-4 w-4" />
              Save Notes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
