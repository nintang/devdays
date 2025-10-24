"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { FacilityDetailView } from "@/components/regulator/FacilityDetailView"

function FacilityDetailContent({ params }: { params: { facility_id: string } }) {
  return (
    <LayoutWrapper 
      activePage="facilities" 
      title="Facility Details"
      breadcrumbs={[
        { label: "Facilities", href: "/facilities" },
        { label: "Facility Details" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <FacilityDetailView facilityId={params.facility_id} />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function FacilityDetailPage({ params }: { params: { facility_id: string } }) {
  return <FacilityDetailContent params={params} />
}
