"use client"

import * as React from "react"
import {
  IconBolt,
  IconBuildingStore,
  IconChecklist,
  IconCoins,
  IconFileText,
  IconReceiptPound,
  IconRobot,
  IconSettings,
  IconUsersGroup,
} from "@tabler/icons-react"

import { NavMain } from "@/app/dashboard/nav-main"
import { NavSecondary } from "@/app/dashboard/nav-secondary"
import { NavUser } from "@/app/dashboard/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { ChatMaxingIconColoured } from "@/components/logo"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"

const data = {
  navMain: [
    {
      title: "Overview",
      url: "/dashboard",
      icon: IconBuildingStore,
    },
    {
      title: "Transactions",
      url: "/dashboard/transactions",
      icon: IconReceiptPound,
    },
    {
      title: "Quarterly",
      url: "/dashboard/quarterly",
      icon: IconChecklist,
    },
    {
      title: "Tax Estimate",
      url: "/dashboard/tax-estimate",
      icon: IconCoins,
    },
    {
      title: "Year End",
      url: "/dashboard/year-end",
      icon: IconFileText,
    },
    {
      title: "Agents",
      url: "/dashboard/agents",
      icon: IconUsersGroup,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: IconSettings,
    },
  ],
  navSecondary: [
    {
      title: "Onboarding",
      url: "/dashboard/onboarding",
      icon: IconBolt,
    },
    {
      title: "Sandbox journey",
      url: "/dashboard/sandbox",
      icon: IconRobot,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/">
                <ChatMaxingIconColoured className="!size-6" />
                <span className="text-base font-semibold">Starter DIY</span>
                <Badge variant="outline" className="text-muted-foreground  text-xs">Demo</Badge>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
