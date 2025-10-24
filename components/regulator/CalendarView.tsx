"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Calendar as CalendarIcon, Clock, AlertTriangle, CheckCircle } from "lucide-react"

// Mock data for calendar events
const upcomingReviews = [
  {
    id: "1",
    company: "Tampa Electric Company",
    deadline: "2024-12-15",
    type: "annual_review",
    priority: "high"
  },
  {
    id: "2",
    company: "NRG Energy", 
    deadline: "2024-12-18",
    type: "discrepancy_review",
    priority: "medium"
  },
  {
    id: "3",
    company: "Southern Company",
    deadline: "2024-12-20",
    type: "compliance_check",
    priority: "high"
  }
];

const flaggedFacilities = [
  {
    id: "1",
    facility: "Big Bend Power Station",
    company: "Tampa Electric Company",
    issue: "Significant discrepancy detected",
    flaggedDate: "2024-12-01"
  },
  {
    id: "2",
    facility: "Parish Generating Station",
    company: "NRG Energy",
    issue: "Missing activity data",
    flaggedDate: "2024-11-28"
  }
];

const pendingResponses = [
  {
    id: "1",
    company: "Duke Energy",
    request: "Clarification on methodology",
    requestedDate: "2024-11-25",
    daysOverdue: 5
  },
  {
    id: "2",
    company: "Exelon Corporation",
    request: "Additional facility data",
    requestedDate: "2024-12-05",
    daysOverdue: 0
  }
];

export function CalendarView() {
  const getPriorityBadge = (priority: string) => {
    const variants = {
      high: { variant: "destructive" as const, label: "High" },
      medium: { variant: "secondary" as const, label: "Medium" },
      low: { variant: "outline" as const, label: "Low" }
    };
    
    const config = variants[priority as keyof typeof variants] || variants.low;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="grid gap-6 w-full md:grid-cols-3 px-4 md:px-6">
      {/* Calendar Component */}
      <Card className="md:col-span-2 w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Review Calendar
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
            <div className="text-center">
              <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">Calendar component would be implemented here</p>
              <p className="text-sm text-gray-400">Integration with ShadCN Calendar component</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Side Panel */}
      <div className="space-y-6 w-full">
        {/* Upcoming Reviews */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Upcoming Reviews
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingReviews.map((review) => (
              <div key={review.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{review.company}</p>
                  {getPriorityBadge(review.priority)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Due: {new Date(review.deadline).toLocaleDateString()}
                </p>
                <p className="text-xs text-muted-foreground capitalize">
                  {review.type.replace('_', ' ')}
                </p>
                <Separator />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Flagged Facilities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Flagged Facilities
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {flaggedFacilities.map((facility) => (
              <div key={facility.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{facility.facility}</p>
                  <Badge variant="destructive">Flagged</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{facility.company}</p>
                <p className="text-xs text-muted-foreground">{facility.issue}</p>
                <p className="text-xs text-muted-foreground">
                  Flagged: {new Date(facility.flaggedDate).toLocaleDateString()}
                </p>
                <Separator />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Pending Responses */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Pending Responses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingResponses.map((response) => (
              <div key={response.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{response.company}</p>
                  {response.daysOverdue > 0 && (
                    <Badge variant="destructive">
                      {response.daysOverdue} days overdue
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{response.request}</p>
                <p className="text-xs text-muted-foreground">
                  Requested: {new Date(response.requestedDate).toLocaleDateString()}
                </p>
                <Separator />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
