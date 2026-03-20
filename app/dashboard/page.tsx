"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { IconArrowRight, IconLink, IconPlugConnectedX } from "@tabler/icons-react"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Obligation = { id: string; dueDate: string; period: string; status: string }

function dueBadgeVariant(dueDate: string) {
  const today = new Date()
  const due = new Date(dueDate)
  const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft < 0) return "destructive"
  if (daysLeft < 14) return "secondary"
  return "outline"
}

function guessPeriodLabel(id: string) {
  const normalized = id.toUpperCase()
  if (normalized.includes("Q1")) return "Q1"
  if (normalized.includes("Q2")) return "Q2"
  if (normalized.includes("Q3")) return "Q3"
  if (normalized.includes("Q4")) return "Q4"
  return "Q1"
}

export default function Page() {
  const router = useRouter()
  const { userId } = useAuth()
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const periods = useQuery(api.periods.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const logs = useQuery(api.periods.listRecentLogs, userId ? { clerkUserId: userId, limit: 5 } : "skip")
  const currentBusiness = businesses?.[0]
  const { getHeaders } = useFraudHeaders()
  const [isConnected, setIsConnected] = useState(false)
  const [authorizeUrl, setAuthorizeUrl] = useState("")
  const [obligations, setObligations] = useState<Obligation[]>([
    { id: "Q1", dueDate: "2026-04-05", period: "6 Apr 2025 – 5 Jul 2025", status: "open" },
    { id: "Q2", dueDate: "2026-07-05", period: "6 Jul 2025 – 5 Oct 2025", status: "open" },
  ])

  useEffect(() => {
    const run = async () => {
      const tokenResponse = await fetch("/api/hmrc/token", {
        headers: { "X-FPH-Context": JSON.stringify(getHeaders()) },
      })
      const tokenBody = await tokenResponse.json()
      setIsConnected(Boolean(tokenBody.connected))
      setAuthorizeUrl(tokenBody.authorizeUrl ?? "")
      if (tokenBody.connected && !currentBusiness) {
        router.push("/dashboard/onboarding")
        return
      }
      if (!tokenBody.connected) return
      const nino = currentBusiness?.nino ?? "QQ123456C"
      const from = "2025-04-06"
      const to = "2026-04-05"
      const obligationsResponse = await fetch(`/api/hmrc/obligations?nino=${nino}&from=${from}&to=${to}`, {
        headers: { "X-FPH-Context": JSON.stringify(getHeaders()) },
      })
      if (!obligationsResponse.ok) return
      const payload = await obligationsResponse.json()
      const hmrcItems = payload?.obligations ?? payload?.obligationDetails ?? []
      if (!Array.isArray(hmrcItems) || !hmrcItems.length) return
      setObligations(
        hmrcItems.map((item: { obligationId?: string; due?: string; from?: string; to?: string; status?: string }, index: number) => ({
          id: item.obligationId ?? `Q${index + 1}`,
          dueDate: item.due ?? "2026-04-05",
          period: `${item.from ?? "Start"} – ${item.to ?? "End"}`,
          status: item.status ?? "open",
        }))
      )
    }
    void run()
  }, [currentBusiness, currentBusiness?.nino, getHeaders, router])

  const connectUrl = useMemo(() => authorizeUrl || "/dashboard/settings", [authorizeUrl])

  return (
    <div className="px-4 lg:px-6">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>HMRC connection status</CardTitle>
          <CardDescription>
            Connect once to retrieve obligations, submit quarterly updates, and run in-year estimates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isConnected ? (
            <div className="flex flex-col gap-3 rounded-lg border border-dashed p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <IconPlugConnectedX className="size-4" />
                HMRC not connected
              </div>
              <p className="text-muted-foreground text-sm">
                Connect your HMRC account to continue with MTD submissions.
              </p>
              <div>
                <Button asChild>
                  <a href={connectUrl}>
                  <IconLink className="size-4" />
                  Connect HMRC
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-sm">Connected and ready.</div>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {obligations.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{item.id} obligation</CardTitle>
                <Badge variant={dueBadgeVariant(item.dueDate)}>
                  Due {new Date(item.dueDate).toLocaleDateString("en-GB")}
                </Badge>
              </div>
              <CardDescription>{item.period}</CardDescription>
            </CardHeader>
            <CardFooter className="gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/dashboard/quarterly?taxYear=2025-26&period=${guessPeriodLabel(item.id)}`}>
                  View details
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={`/dashboard/quarterly?taxYear=2025-26&period=${guessPeriodLabel(item.id)}`}>
                  Prepare update
                  <IconArrowRight className="size-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent submissions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(periods ?? []).length ? (
              (periods ?? [])
                .slice()
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 5)
                .map((period) => (
                  <div key={period._id} className="flex items-center justify-between">
                    <span>{period.periodKey}</span>
                    <Badge variant="outline">{period.status}</Badge>
                  </div>
                ))
            ) : (
              <div className="text-muted-foreground">No submissions yet.</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(logs ?? []).length ? (
              (logs ?? []).map((log) => (
                <div key={log._id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{log.action}</span>
                  <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleTimeString("en-GB")}</span>
                </div>
              ))
            ) : (
              <div className="text-muted-foreground">No activity yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
