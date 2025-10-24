"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { AuthGuard } from "@/components/auth-guard"
import { UploadHistory } from "@/components/company/reporting/UploadHistory"
import { useRouter } from "next/navigation"
import { ReportingDraft } from "@/components/company/reporting/types"

function UploadHistoryContent() {
  const router = useRouter()

  const handleLoadDraft = (draft: ReportingDraft) => {
    // Store the draft in sessionStorage to be loaded by the main reporting page
    sessionStorage.setItem('load_draft', JSON.stringify(draft))
    // Navigate to the main reporting page
    router.push('/reporting')
  }

  return (
    <LayoutWrapper activePage="reporting-history" title="Upload History">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <UploadHistory onLoadDraft={handleLoadDraft} />
      </div>
    </LayoutWrapper>
  )
}

export default function UploadHistoryPage() {
  return (
    <AuthGuard requiredRole="company">
      <UploadHistoryContent />
    </AuthGuard>
  )
}
