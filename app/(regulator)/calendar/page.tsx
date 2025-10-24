"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { CalendarView } from "@/components/regulator"

function CalendarContent() {
  return (
    <LayoutWrapper 
      activePage="calendar" 
      title="Calendar"
      breadcrumbs={[
        { label: "Calendar" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <CalendarView />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function CalendarPage() {
  return <CalendarContent />
}
