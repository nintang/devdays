"use client"

import * as React from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"

interface LayoutWrapperProps {
  activePage: string
  title: string
  children: React.ReactNode
}

// Function to read the sidebar state from cookie
function getSidebarStateFromCookie(): boolean {
  if (typeof document === "undefined") return true
  
  const cookies = document.cookie.split("; ")
  const sidebarCookie = cookies.find((c) => c.startsWith("sidebar_state="))
  
  if (sidebarCookie) {
    const value = sidebarCookie.split("=")[1]
    return value === "true"
  }
  
  return true // default to open
}

export function LayoutWrapper({ activePage, title, children }: LayoutWrapperProps) {
  const [defaultOpen, setDefaultOpen] = React.useState(true)

  // Read the cookie only on mount (client-side)
  React.useEffect(() => {
    setDefaultOpen(getSidebarStateFromCookie())
  }, [])

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" activePage={activePage} />
      <SidebarInset>
        <SiteHeader title={title} />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

