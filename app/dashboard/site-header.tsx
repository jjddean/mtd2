"use client"

import { usePathname } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

function getPageTitle(pathname: string): string {
  switch (pathname) {
    case "/dashboard":
      return "Overview"
    case "/dashboard/onboarding":
      return "Onboarding"
    case "/dashboard/transactions":
      return "Transactions"
    case "/dashboard/quarterly":
      return "Quarterly"
    case "/dashboard/tax-estimate":
      return "Tax Estimate"
    case "/dashboard/year-end":
      return "Year End"
    case "/dashboard/agents":
      return "Agents"
    case "/dashboard/settings":
      return "Settings"
    default:
      return "Page"
  }
}

export function SiteHeader() {
  const pathname = usePathname()
  const pageTitle = getPageTitle(pathname)

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="text-base font-medium">{pageTitle}</h1>
      </div>
    </header>
  )
}
