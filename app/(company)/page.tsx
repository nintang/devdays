"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { CompanyDashboard } from "@/components/company/CompanyDashboard"
import { AuthGuard } from "@/components/auth-guard"

function CompanyDashboardContent() {
  return (
    <LayoutWrapper activePage="dashboard-company" title="Company Dashboard">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CompanyDashboard />
      </div>
    </LayoutWrapper>
  )
}

export default function CompanyDashboardPage() {
  return (
    <AuthGuard requiredRole="company">
      <CompanyDashboardContent />
    </AuthGuard>
  )
}
