"use client"

import { useEffect, useState } from "react"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { callHmrcRoute } from "@/lib/hmrc/browser"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Step = { step: string; ok: boolean; detail: string }

export default function SandboxJourneyPage() {
  const { getHeaders } = useFraudHeaders()
  const [environment, setEnvironment] = useState<string | null>(null)
  const [connected, setConnected] = useState(false)
  const [nino, setNino] = useState("")
  const [testUserId, setTestUserId] = useState<string | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [callbackNote, setCallbackNote] = useState("")

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const hmrc = params.get("hmrc")
    if (hmrc) setCallbackNote(hmrc === "connected" ? "HMRC connected." : `HMRC connect ${hmrc}${params.get("reason") ? `: ${params.get("reason")}` : ""}`)
  }, [])

  useEffect(() => {
    const load = async () => {
      const res = await fetch("/api/hmrc/token", { headers: { "X-FPH-Context": JSON.stringify(getHeaders()) } })
      const body = await res.json().catch(() => ({}))
      setEnvironment(body.environment ?? null)
      setConnected(Boolean(body.connected))
      if (body.sandboxTestUser?.nino) {
        setNino((current) => current || body.sandboxTestUser.nino)
        setTestUserId(body.sandboxTestUser.userId ?? null)
      }
    }
    void load()
  }, [getHeaders])

  const run = async () => {
    setBusy(true)
    setError("")
    setSteps([])
    const result = await callHmrcRoute<{ steps: Step[] }>("/api/hmrc/sandbox/journey", getHeaders, {
      method: "POST",
      body: { nino },
    })
    setBusy(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSteps(result.data.steps)
  }

  if (environment && environment !== "sandbox") {
    return <div className="px-4 lg:px-6 text-sm">The sandbox journey is only available when HMRC_ENVIRONMENT=sandbox.</div>
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4 [&>*]:min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>HMRC sandbox journey</CardTitle>
          <CardDescription>
            Runs the MTD flow end to end against the HMRC sandbox: profile, HMRC business, labelled test transactions,
            Q1 quarterly update, in-year calculation, annual submission, final calculation and final declaration.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-3 text-sm">
            <span>1. HMRC connection:</span>
            {connected ? (
              <>
                <Badge>Connected</Badge>
                <Button size="sm" variant="outline" asChild>
                  <a href="/auth/hmrc/start">Reconnect as a different HMRC test user</a>
                </Button>
              </>
            ) : (
              <>
                <Badge variant="outline">Not connected</Badge>
                <Button size="sm" asChild>
                  <a href="/auth/hmrc/start">Connect HMRC (log in as the test user)</a>
                </Button>
              </>
            )}
          </div>
          {callbackNote ? (
            <p className={callbackNote.startsWith("HMRC connected") ? "text-sm" : "text-sm text-destructive"}>{callbackNote}</p>
          ) : null}
          <div className="grid gap-2 md:w-1/2">
            <Label htmlFor="nino">2. Test user NINO (the user you logged in to HMRC with)</Label>
            <Input id="nino" value={nino} onChange={(e) => setNino(e.target.value)} placeholder="NINO from Create Test User" />
            {testUserId && (
              <p className="text-xs text-muted-foreground">Saved test user: HMRC login {testUserId} (password in .env.local as HMRC_SANDBOX_TEST_PASSWORD)</p>
            )}
          </div>
          <div>
            <Button onClick={run} disabled={busy || !connected || !nino}>
              {busy ? "Running… (up to ~90s)" : "3. Run sandbox journey"}
            </Button>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {steps.length ? (
            <div className="grid gap-2">
              {steps.map((s, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                  <Badge variant={s.ok ? "default" : "destructive"}>{s.ok ? "OK" : "FAIL"}</Badge>
                  <div>
                    <div className="font-medium">{s.step}</div>
                    <div className="text-muted-foreground break-all">{s.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
