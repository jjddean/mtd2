"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function SettingsPage() {
  const { userId } = useAuth()
  const businesses = useQuery(api.businesses.listByClerk, userId ? {} : "skip")
  const currentBusiness = businesses?.[0]
  const { context, getHeaders } = useFraudHeaders()
  const [connected, setConnected] = useState(false)
  const [authorizeUrl, setAuthorizeUrl] = useState("")
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [connectionMessage, setConnectionMessage] = useState("")
  const [fphResult, setFphResult] = useState<{ missing: string[]; headers: Record<string, string>; hmrc?: unknown } | null>(null)
  const [retentionDays, setRetentionDays] = useState("90")
  const [retentionResult, setRetentionResult] = useState("")

  const expiryMinutes = useMemo(() => {
    if (!expiresAt) return 0
    const diff = expiresAt - now
    return Math.max(0, Math.floor(diff / 60000))
  }, [expiresAt, now])

  const checkHmrcStatus = async () => {
    const response = await fetch("/api/hmrc/token", {
      headers: {
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
    })
    const body = await response.json()
    setConnected(Boolean(body.connected))
    setAuthorizeUrl(body.authorizeUrl ?? "")
    setExpiresAt(body.expiresAt ?? null)
  }

  const validateFph = async () => {
    const response = await fetch("/api/hmrc/fph-validate", {
      method: "POST",
      headers: { "X-FPH-Context": JSON.stringify(getHeaders()) },
    })
    const body = await response.json()
    setFphResult(response.ok ? { missing: body.missing ?? [], headers: body.headers ?? {}, hmrc: body.hmrc } : { missing: [body.error ?? "Check failed"], headers: {} })
  }

  const disconnect = async () => {
    const response = await fetch("/api/hmrc/token", {
      method: "DELETE",
      headers: {
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
    })
    if (!response.ok) {
      setConnectionMessage("Disconnect failed")
      return
    }
    setConnected(false)
    setConnectionMessage("Disconnected")
    await checkHmrcStatus()
  }

  const runRetention = async () => {
    const response = await fetch("/api/r2/retention", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days: Number(retentionDays) }),
    })
    const body = await response.json()
    if (!response.ok) {
      setRetentionResult("Retention cleanup failed")
      return
    }
    setRetentionResult(`Deleted ${body.deleted} files older than ${body.cutoffDays} days`)
  }

  const hmrcStatus = useQuery(api.hmrcTokens.getStatus, userId ? {} : "skip")
  useEffect(() => {
    if (!hmrcStatus) return
    setConnected(hmrcStatus.connected)
    setExpiresAt(hmrcStatus.expiresAt)
    setAuthorizeUrl(hmrcStatus.connected ? "" : "/auth/hmrc/start")
  }, [hmrcStatus])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="px-4 lg:px-6 grid gap-4 [&>*]:min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>HMRC token status</CardTitle>
          <CardDescription>Token validity, countdown, and disconnect controls.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center gap-2">
            <span className="text-sm">Status</span>
            <Badge>{connected ? "Connected" : "Not connected"}</Badge>
          </div>
          <div className="text-sm">
            {!connected
              ? "Access token: none"
              : expiryMinutes > 0
                ? `Access token valid for ${expiryMinutes} more minutes`
                : "Access token expired; it renews automatically on the next HMRC request"}
          </div>
          <div className="text-sm">NINO: {currentBusiness?.nino ?? "Not set"}</div>
          <div className="text-sm">UTR: {currentBusiness?.utr ?? "Not set"}</div>
          <div className="md:col-span-2">
            <Button variant="outline" onClick={checkHmrcStatus}>Refresh status</Button>
          </div>
          {!connected && authorizeUrl ? (
            <div className="md:col-span-2">
              <Button asChild>
                <a href={authorizeUrl}>Connect HMRC</a>
              </Button>
            </div>
          ) : null}
          <div className="text-sm md:col-span-2">Device ID: {context?.deviceId ?? "loading"}</div>
          <div className="md:col-span-2">
            <Button variant="destructive" onClick={disconnect}>Disconnect HMRC</Button>
            {connectionMessage ? <span className="ml-2 text-sm">{connectionMessage}</span> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fraud prevention headers</CardTitle>
          <CardDescription>The headers this browser would send to HMRC. In the sandbox, HMRC&apos;s test API checks them too.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div>
            <Button onClick={validateFph}>Check headers</Button>
          </div>
          {fphResult ? (
            <div className="grid gap-2 text-sm">
              <div>{fphResult.missing.length ? `Missing: ${fphResult.missing.join(", ")}` : "All 16 headers present"}</div>
              <pre className="overflow-x-auto rounded-md border p-3 text-xs">
                {Object.entries(fphResult.headers).map(([k, v]) => `${k}: ${v}`).join("\n")}
              </pre>
              {fphResult.hmrc ? (
                <>
                  <div className="font-medium">HMRC Test Fraud Prevention Headers API</div>
                  <pre className="overflow-x-auto rounded-md border p-3 text-xs">{JSON.stringify(fphResult.hmrc, null, 2)}</pre>
                </>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Application</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm">Version: 0.1.0</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>R2 retention policy</CardTitle>
          <CardDescription>Delete old uploaded files from Cloudflare R2 for your account.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Select value={retentionDays} onValueChange={setRetentionDays}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 days</SelectItem>
              <SelectItem value="90">90 days</SelectItem>
              <SelectItem value="180">180 days</SelectItem>
              <SelectItem value="365">365 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={runRetention}>Run cleanup</Button>
          {retentionResult ? <Badge variant="outline">{retentionResult}</Badge> : null}
        </CardContent>
      </Card>
    </div>
  )
}
