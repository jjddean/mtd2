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
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const currentBusiness = businesses?.[0]
  const { context, getHeaders } = useFraudHeaders()
  const [connected, setConnected] = useState(false)
  const [authorizeUrl, setAuthorizeUrl] = useState("")
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [fphPayload, setFphPayload] = useState("")
  const [fphResult, setFphResult] = useState("")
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
    let payload: Record<string, string>
    try {
      payload = fphPayload ? JSON.parse(fphPayload) : getHeaders()
    } catch {
      setFphResult("Invalid JSON payload")
      return
    }
    const response = await fetch("/api/hmrc/fph-validate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
      body: JSON.stringify({ headers: payload }),
    })
    const body = await response.json()
    setFphResult(body.valid ? "Valid payload format" : `Missing: ${(body.missing ?? []).join(", ")}`)
  }

  const disconnect = async () => {
    const response = await fetch("/api/hmrc/token", {
      method: "DELETE",
      headers: {
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
    })
    if (!response.ok) {
      setFphResult("Disconnect failed")
      return
    }
    setConnected(false)
    setFphResult("Disconnected")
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

  useEffect(() => {
    const run = async () => {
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
    void run()
  }, [getHeaders])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="px-4 lg:px-6 grid gap-4">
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
          <div className="text-sm">Expiry countdown: {expiryMinutes} minutes</div>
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
          <div className="text-sm md:col-span-2">Device ID: {context.deviceId ?? "loading"}</div>
          <div className="md:col-span-2">
            <Button variant="destructive" onClick={disconnect}>Disconnect HMRC</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>FPH validator (sandbox)</CardTitle>
          <CardDescription>Validate outgoing fraud prevention context payload.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="fph-payload">FPH context</Label>
            <Input
              id="fph-payload"
              value={fphPayload}
              onChange={(e) => setFphPayload(e.target.value)}
              placeholder='{"Gov-Client-Public-IP":"198.51.100.1"}'
            />
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={validateFph}>
              Validate
            </Button>
            {fphResult ? <Badge variant="outline">{fphResult}</Badge> : null}
          </div>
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
