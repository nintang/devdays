"use client"

import * as React from "react"
import {
  IconCalendar,
  IconCamera,
  IconDashboard,
  IconDatabase,
  IconFileAi,
  IconFileDescription,
  IconFileUpload,
  IconHelp,
  IconInnerShadowTop,
  IconReport,
  IconSearch,
  IconSettings,
} from "@tabler/icons-react"

import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuth } from "@/lib/contexts/auth-context"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navSecondary: [
    {
      title: "Settings",
      url: "#",
      icon: IconSettings,
    },
    {
      title: "Get Help",
      url: "#",
      icon: IconHelp,
    },
    {
      title: "Search",
      url: "#",
      icon: IconSearch,
    },
  ],
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activePage?: string
}

export function AppSidebar({ activePage, ...props }: AppSidebarProps) {
  const { user } = useAuth()

  // Define navigation items based on user role
  const getNavMain = () => {
    if (!user) return []

    if (user.role === 'company') {
      return [
        {
          title: "Compliance",
          url: "/compliance",
          icon: IconReport,
        },
        {
          title: "Reporting",
          url: "/reporting",
          icon: IconFileUpload,
        },
        {
          title: "History",
          url: "/reporting/history",
          icon: IconDatabase,
        },
        {
          title: "Copilot",
          url: "/copilot",
          icon: IconFileAi,
        },
      ]
    } else if (user.role === 'regulator') {
      return [
        {
          title: "Dashboard",
          url: "/regulator-dashboard",
          icon: IconDashboard,
        },
        {
          title: "Facilities",
          url: "/facilities",
          icon: IconDatabase,
        },
        {
          title: "Reports",
          url: "/reports",
          icon: IconReport,
        },
        {
          title: "Calendar",
          url: "/calendar",
          icon: IconCalendar,
        },
        {
          title: "Analytics",
          url: "/analytics",
          icon: IconFileDescription,
        },
      ]
    } else {
      // Public navigation
      return [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: IconDashboard,
        },
        {
          title: "Copilot",
          url: "/copilot",
          icon: IconFileAi,
        },
      ]
    }
  }

  const navMain = getNavMain()

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="#">
                <IconInnerShadowTop className="!size-5" />
                <span className="text-base font-semibold">Vera</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} activePage={activePage} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
