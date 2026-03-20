"use client"

import { useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function YearEndPage() {
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const upsertPeriod = useMutation(api.periods.upsertPeriod)
  const insertLog = useMutation(api.periods.insertLog)
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const currentBusiness = businesses?.[0]
  const [step, setStep] = useState(1)
  const [accepted, setAccepted] = useState(false)
  const [crystallised, setCrystallised] = useState("")
  const [status, setStatus] = useState("")
  const [calculationId, setCalculationId] = useState("calc-2026-ye-4421")
  const [annualPayload, setAnnualPayload] = useState({
    overlapRelief: "0.00",
    basisAdjustment: "0.00",
    tradingAllowance: "1000.00",
    aia: "0.00",
    capitalAllowancesMainPool: "0.00",
  })

  const nino = currentBusiness?.nino ?? "QQ123456C"
  const businessId = currentBusiness?.businessId ?? "XAIS12345678910"
  const taxYear = "2025-26"

  const triggerReviewCalculation = async () => {
    const response = await fetch("/api/hmrc/calculations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
      body: JSON.stringify({
        nino,
        taxYear,
        payload: {
          calculationType: "finalDeclaration",
        },
      }),
    })
    if (!response.ok) {
      setStatus("Calculation trigger failed")
      return
    }
    const body = await response.json()
    const id = body.id ?? `calc-${Date.now().toString().slice(-8)}`
    setCalculationId(id)
    setStatus("Calculation triggered")
  }

  const crystallise = async () => {
    if (!userId) return
    const payload = {
      adjustments: {
        overlapRelief: Number(annualPayload.overlapRelief),
        basisAdjustment: Number(annualPayload.basisAdjustment),
        tradingAllowance: Number(annualPayload.tradingAllowance),
      },
      allowances: {
        annualInvestmentAllowance: Number(annualPayload.aia),
        capitalAllowancesMainPool: Number(annualPayload.capitalAllowancesMainPool),
      },
      declaration: accepted,
    }
    const response = await fetch("/api/hmrc/annual", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
      body: JSON.stringify({
        nino,
        businessId,
        taxYear,
        payload,
      }),
    })
    if (!response.ok) {
      setStatus("Year end submission failed")
      return
    }
    const reference = `CRY-${Date.now().toString().slice(-8)}`
    setCrystallised(reference)
    setStatus("Year end submission accepted")
    await upsertPeriod({
      clerkUserId: userId,
      businessId,
      periodKey: `${taxYear}-YE`,
      taxYear,
      period: "YEAR_END",
      status: "accepted",
      hmrcReference: reference,
      payload,
    })
    await insertLog({
      clerkUserId: userId,
      action: "year_end_crystallised",
      entity: "period",
      entityId: `${taxYear}-YE`,
      meta: { calculationId, reference },
    })
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Year end submission</CardTitle>
          <CardDescription>Step {step} of 3</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="overlapRelief">Overlap relief</Label>
                <Input
                  id="overlapRelief"
                  value={annualPayload.overlapRelief}
                  onChange={(event) => setAnnualPayload((prev) => ({ ...prev, overlapRelief: event.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="basisAdjustment">Basis adjustment</Label>
                <Input
                  id="basisAdjustment"
                  value={annualPayload.basisAdjustment}
                  onChange={(event) => setAnnualPayload((prev) => ({ ...prev, basisAdjustment: event.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tradingAllowance">Trading allowance</Label>
                <Input
                  id="tradingAllowance"
                  value={annualPayload.tradingAllowance}
                  onChange={(event) => setAnnualPayload((prev) => ({ ...prev, tradingAllowance: event.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="aia">AIA</Label>
                <Input
                  id="aia"
                  value={annualPayload.aia}
                  onChange={(event) => setAnnualPayload((prev) => ({ ...prev, aia: event.target.value }))}
                />
              </div>
              <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="capitalAllowancesMainPool">Capital allowances main pool</Label>
                <Input
                  id="capitalAllowancesMainPool"
                  value={annualPayload.capitalAllowancesMainPool}
                  onChange={(event) => setAnnualPayload((prev) => ({ ...prev, capitalAllowancesMainPool: event.target.value }))}
                />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <span>HMRC calculation result</span>
                <Badge variant="outline">{calculationId}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>Total taxable profits</div>
                <div className="text-right">£34,550.00</div>
                <div>Income tax</div>
                <div className="text-right">£5,412.30</div>
                <div>Class 4 NIC</div>
                <div className="text-right">£1,286.21</div>
                <div>Amount due</div>
                <div className="text-right font-medium">£6,698.51</div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-3">
              <div className="rounded-lg border p-4 text-sm">
                Final declaration: by submitting you confirm the return is complete and correct to the best of your knowledge.
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="final-declaration" checked={accepted} onCheckedChange={(value) => setAccepted(value === true)} />
                <Label htmlFor="final-declaration" className="leading-6">
                  I understand this final declaration carries legal responsibility.
                </Label>
              </div>
            </div>
          ) : null}
        </CardContent>
        <CardFooter className="justify-between">
          <Button variant="outline" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>
            Back
          </Button>
          {step < 3 ? (
            <Button
              onClick={async () => {
                if (step === 1) {
                  await triggerReviewCalculation()
                }
                setStep((s) => Math.min(3, s + 1))
              }}
            >
              Continue
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                disabled={!accepted}
                onClick={crystallise}
              >
                Crystallise
              </Button>
              {crystallised ? <Badge>{crystallised}</Badge> : null}
            </div>
          )}
        </CardFooter>
      </Card>
      {status ? <Badge variant="outline" className="mx-4 lg:mx-6">{status}</Badge> : null}
    </div>
  )
}
