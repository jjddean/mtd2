"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { IconArrowRight, IconLink, IconPlugConnectedX } from "@tabler/icons-react"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { callHmrcRoute } from "@/lib/hmrc/browser"
import { currentTaxYear, quarterForPeriodEnd, type Quarter } from "@/lib/hmrc/tax-periods"
import type { ObligationsResponse } from "@/lib/hmrc/api"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

function previousTaxYear(taxYear: string) {
  const start = Number(taxYear.slice(0, 4)) - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

type Obligation = {
  key: string
  quarter: Quarter | null
  periodStartDate: string
  periodEndDate: string
  dueDate: string
  status: "open" | "fulfilled"
}

function dueBadgeVariant(dueDate: string) {
  const today = new Date()
  const due = new Date(dueDate)
  const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft < 0) return "destructive"
  if (daysLeft < 14) return "secondary"
  return "outline"
}

export default function Page() {
  const router = useRouter()
  const { userId } = useAuth()
  const businesses = useQuery(api.businesses.listByClerk, userId ? {} : "skip")
  const periods = useQuery(api.periods.listByClerk, userId ? {} : "skip")
  const logs = useQuery(api.periods.listRecentLogs, userId ? { limit: 5 } : "skip")
  const currentBusiness = businesses?.[0]
  const { getHeaders } = useFraudHeaders()
  const hmrcStatus = useQuery(api.hmrcTokens.getStatus, userId ? {} : "skip")
  const isConnected = Boolean(hmrcStatus?.connected)
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [obligationsError, setObligationsError] = useState("")
  const thisYear = currentTaxYear()
  const [taxYear, setTaxYear] = useState(thisYear)

  useEffect(() => {
    if (businesses === undefined || hmrcStatus === undefined) return
    const run = async () => {
      if (!hmrcStatus.connected) return
      setObligations([])
      if (!currentBusiness?.businessId) {
        router.push("/dashboard/onboarding")
        return
      }
      const result = await callHmrcRoute<ObligationsResponse>(`/api/hmrc/obligations?taxYear=${taxYear}`, getHeaders)
      if (!result.ok) {
        setObligationsError(result.message)
        return
      }
      setObligationsError("")
      setObligations(
        result.data.obligations.flatMap((group) =>
          group.obligationDetails.map((item) => ({
            key: `${group.businessId}-${item.periodStartDate}-${item.periodEndDate}`,
            quarter: quarterForPeriodEnd(taxYear, item.periodEndDate),
            periodStartDate: item.periodStartDate,
            periodEndDate: item.periodEndDate,
            dueDate: item.dueDate,
            status: item.status,
          }))
        )
      )
    }
    void run()
  }, [businesses, hmrcStatus, currentBusiness?.businessId, getHeaders, router, taxYear])

  const connectUrl = "/auth/hmrc/start"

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
      {isConnected ? (
        <div className="mb-4 flex items-center gap-3">
          <span className="text-sm font-medium">Obligations for</span>
          <Select value={taxYear} onValueChange={setTaxYear}>
            <SelectTrigger className="w-32" aria-label="Tax year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[previousTaxYear(thisYear), thisYear].map((ty) => (
                <SelectItem key={ty} value={ty}>{ty}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {obligationsError ? (
        <Card className="mb-4">
          <CardContent className="text-sm text-destructive pt-6">Could not load obligations: {obligationsError}</CardContent>
        </Card>
      ) : null}
      {isConnected && !obligationsError && !obligations.length ? (
        <div className="text-muted-foreground mb-4 text-sm">No obligations returned by HMRC for {taxYear}.</div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        {obligations.map((item) => (
          <Card key={item.key}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  {item.quarter ?? "Period"} · {item.status === "fulfilled" ? "Submitted" : "Open"}
                </CardTitle>
                <Badge variant={item.status === "fulfilled" ? "outline" : dueBadgeVariant(item.dueDate)}>
                  Due {new Date(item.dueDate).toLocaleDateString("en-GB")}
                </Badge>
              </div>
              <CardDescription>
                {new Date(item.periodStartDate).toLocaleDateString("en-GB")} – {new Date(item.periodEndDate).toLocaleDateString("en-GB")}
              </CardDescription>
            </CardHeader>
            {item.quarter ? (
              <CardFooter className="gap-2">
                <Button size="sm" asChild>
                  <Link href={`/dashboard/quarterly?taxYear=${taxYear}&period=${item.quarter}`}>
                    {item.status === "fulfilled" ? "Review / resubmit" : "Prepare update"}
                    <IconArrowRight className="size-4" />
                  </Link>
                </Button>
              </CardFooter>
            ) : null}
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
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
