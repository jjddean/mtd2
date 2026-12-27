"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { callHmrcRoute } from "@/lib/hmrc/browser"
import type { BusinessListItem } from "@/lib/hmrc/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function OnboardingPage() {
  const router = useRouter()
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const upsertBusiness = useMutation(api.businesses.upsertBusiness)
  const setBusinessId = useMutation(api.businesses.setBusinessId)
  const businesses = useQuery(api.businesses.listByClerk, userId ? {} : "skip")
  const saved = businesses?.[0]
  const [nino, setNino] = useState("")
  const [utr, setUtr] = useState("")
  const [businessName, setBusinessName] = useState("")
  const [type, setType] = useState("self-employment")
  const [accountingMethod, setAccountingMethod] = useState("cash")
  const [tradingStartDate, setTradingStartDate] = useState("")
  const [hmrcBusinesses, setHmrcBusinesses] = useState<BusinessListItem[] | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!saved) return
    setNino(saved.nino)
    setUtr(saved.utr)
    setBusinessName(saved.businessName)
    setType(saved.businessType)
    setAccountingMethod(saved.accountingMethod)
    setTradingStartDate(saved.tradingStartDate)
  }, [saved])

  const loadHmrcBusinesses = async () => {
    const result = await callHmrcRoute<{ businesses: BusinessListItem[] }>("/api/hmrc/businesses", getHeaders)
    if (!result.ok) {
      setMessage(`HMRC: ${result.message}`)
      setHmrcBusinesses(null)
      return
    }
    const selfEmployment = result.data.businesses.filter((b) => b.typeOfBusiness === "self-employment")
    setHmrcBusinesses(selfEmployment)
    setMessage(selfEmployment.length ? "" : "HMRC has no self-employment business for this NINO.")
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!userId || !nino || !utr || !businessName || !tradingStartDate) {
      setMessage("All fields are required.")
      return
    }
    setBusy(true)
    try {
      await upsertBusiness({
        nino,
        utr,
        businessName,
        businessType: type as "self-employment" | "uk-property",
        accountingMethod: accountingMethod as "cash" | "accruals",
        tradingStartDate,
      })
      await loadHmrcBusinesses()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed")
    } finally {
      setBusy(false)
    }
  }

  const createSandboxBusiness = async () => {
    setBusy(true)
    const result = await callHmrcRoute<{ businessId: string | null }>("/api/hmrc/sandbox/test-business", getHeaders, { method: "POST" })
    setBusy(false)
    if (!result.ok) {
      setMessage(`HMRC sandbox: ${result.message}`)
      return
    }
    await loadHmrcBusinesses()
  }

  const chooseBusiness = async (businessId: string) => {
    await setBusinessId({ businessId })
    router.push("/dashboard")
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4 [&>*]:min-w-0">
      <Card className="mx-auto w-full max-w-3xl">
        <CardHeader>
          <CardTitle>MTD onboarding</CardTitle>
          <CardDescription>
            Save your details, then choose the HMRC business to file for. Connect HMRC in Settings first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="nino">NINO</Label>
              <Input id="nino" value={nino} onChange={(e) => setNino(e.target.value)} placeholder="AB123456C" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="utr">UTR</Label>
              <Input id="utr" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="10 digits" />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="businessName">Business name</Label>
              <Input id="businessName" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Business type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self-employment">Self Employment</SelectItem>
                  <SelectItem value="uk-property">UK Property</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Accounting method</Label>
              <Select value={accountingMethod} onValueChange={setAccountingMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="accruals">Accruals</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="tradingStartDate">Trading start date</Label>
              <Input
                id="tradingStartDate"
                type="date"
                value={tradingStartDate}
                onChange={(e) => setTradingStartDate(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex items-center justify-end gap-3">
              {saved?.businessId ? <Badge variant="outline">HMRC business {saved.businessId}</Badge> : null}
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save and find HMRC business"}
              </Button>
            </div>
          </form>
          {message ? <p className="mt-4 text-sm text-destructive">{message}</p> : null}
          {hmrcBusinesses && !hmrcBusinesses.length ? (
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed p-3 text-sm">
              <span>HMRC sandbox only: create a self-employment test business for this test user.</span>
              <Button size="sm" variant="outline" disabled={busy} onClick={createSandboxBusiness}>
                Create sandbox test business
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {hmrcBusinesses?.length ? (
        <Card className="mx-auto w-full max-w-3xl">
          <CardHeader>
            <CardTitle>Choose your HMRC business</CardTitle>
            <CardDescription>Returned by HMRC for {saved?.nino}.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {hmrcBusinesses.map((b) => (
              <div key={b.businessId} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <div>
                  <div className="font-medium">{b.tradingName ?? "Self-employment"}</div>
                  <div className="text-muted-foreground">{b.businessId}{b.tradingType ? ` · ${b.tradingType}` : ""}</div>
                </div>
                <Button size="sm" onClick={() => chooseBusiness(b.businessId)}>
                  Use this business
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
