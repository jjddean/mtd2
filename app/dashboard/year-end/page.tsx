"use client"

import { useState } from "react"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { callHmrcRoute, formatGbp, runCalculation, type CalculationSummary } from "@/lib/hmrc/browser"
import { currentTaxYear } from "@/lib/hmrc/tax-periods"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const ADJUSTMENT_FIELDS = [
  ["basisAdjustment", "Basis adjustment"],
  ["accountingAdjustment", "Accounting adjustment"],
  ["goodsAndServicesOwnUse", "Goods and services for own use"],
] as const

const ALLOWANCE_FIELDS = [
  ["annualInvestmentAllowance", "Annual Investment Allowance"],
  ["capitalAllowanceMainPool", "Capital allowance – main pool"],
] as const

function lastEndedTaxYear() {
  const start = Number(currentTaxYear().slice(0, 4)) - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

export default function YearEndPage() {
  const { getHeaders } = useFraudHeaders()
  const taxYear = lastEndedTaxYear()
  const [step, setStep] = useState(1)
  const [adjustments, setAdjustments] = useState<Record<string, string>>({})
  const [allowances, setAllowances] = useState<Record<string, string>>({})
  const [useTradingAllowance, setUseTradingAllowance] = useState(false)
  const [tradingAllowance, setTradingAllowance] = useState("")
  const [calculation, setCalculation] = useState<CalculationSummary | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [reference, setReference] = useState("")
  const [busy, setBusy] = useState(false)

  const submitAnnualAndCalculate = async () => {
    setBusy(true)
    setError("")
    const hasAnnualFigures =
      Object.values(adjustments).some(Boolean) || Object.values(allowances).some(Boolean) || (useTradingAllowance && tradingAllowance)
    if (hasAnnualFigures) {
      setStatus("Sending annual submission to HMRC…")
      const annual = await callHmrcRoute<{ correlationId: string | null }>("/api/hmrc/annual", getHeaders, {
        method: "POST",
        body: {
          taxYear,
          adjustments,
          allowances: useTradingAllowance ? { tradingIncomeAllowance: tradingAllowance } : allowances,
        },
      })
      if (!annual.ok) {
        setBusy(false)
        setStatus("")
        setError(`Annual submission: ${annual.message}`)
        return
      }
    }
    const result = await runCalculation(getHeaders, taxYear, "intent-to-finalise", setStatus)
    setBusy(false)
    setStatus("")
    if (!result.ok) {
      setError(`Calculation: ${result.message}`)
      return
    }
    setCalculation(result.data)
    setStep(2)
  }

  const submitDeclaration = async () => {
    if (!calculation) return
    setBusy(true)
    setError("")
    const res = await callHmrcRoute<{ correlationId: string | null }>("/api/hmrc/final-declaration", getHeaders, {
      method: "POST",
      body: { taxYear, calculationId: calculation.calculationId, declarationAccepted: accepted },
    })
    setBusy(false)
    if (!res.ok) {
      setError(`Final declaration: ${res.message}`)
      return
    }
    setReference(res.data.correlationId ?? "none returned")
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4 [&>*]:min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>Year end · {taxYear}</CardTitle>
          <CardDescription>Step {step} of 3</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {step === 1 ? (
            <>
              <p className="text-muted-foreground text-sm">
                Enter any annual adjustments or allowances (leave blank if none). HMRC then prepares the final calculation.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                {ADJUSTMENT_FIELDS.map(([key, label]) => (
                  <div key={key} className="grid gap-2">
                    <Label htmlFor={key}>{label}</Label>
                    <Input id={key} inputMode="decimal" value={adjustments[key] ?? ""}
                      onChange={(e) => setAdjustments((prev) => ({ ...prev, [key]: e.target.value }))} />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="useTradingAllowance" checked={useTradingAllowance}
                  onCheckedChange={(v) => setUseTradingAllowance(v === true)} />
                <Label htmlFor="useTradingAllowance">Claim trading income allowance instead of other allowances</Label>
              </div>
              {useTradingAllowance ? (
                <div className="grid gap-2 md:w-1/3">
                  <Label htmlFor="tradingIncomeAllowance">Trading income allowance</Label>
                  <Input id="tradingIncomeAllowance" inputMode="decimal" value={tradingAllowance}
                    onChange={(e) => setTradingAllowance(e.target.value)} />
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-3">
                  {ALLOWANCE_FIELDS.map(([key, label]) => (
                    <div key={key} className="grid gap-2">
                      <Label htmlFor={key}>{label}</Label>
                      <Input id={key} inputMode="decimal" value={allowances[key] ?? ""}
                        onChange={(e) => setAllowances((prev) => ({ ...prev, [key]: e.target.value }))} />
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}

          {step === 2 && calculation ? (
            <div className="grid gap-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <span>HMRC final calculation</span>
                <Badge variant="outline">{calculation.calculationId}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>Total taxable income</div>
                <div className="text-right">{formatGbp(calculation.totalTaxableIncome)}</div>
                <div>Income tax</div>
                <div className="text-right">{formatGbp(calculation.incomeTax)}</div>
                <div>Class 2 NIC</div>
                <div className="text-right">{formatGbp(calculation.class2Nic)}</div>
                <div>Class 4 NIC</div>
                <div className="text-right">{formatGbp(calculation.class4Nic)}</div>
                <div className="font-medium">Total income tax and NICs due</div>
                <div className="text-right font-medium">{formatGbp(calculation.totalIncomeTaxAndNicsDue)}</div>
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
                <Label htmlFor="final-declaration" className="leading-6">I agree to the declaration above.</Label>
              </div>
              {reference ? <Badge>Final declaration accepted by HMRC · {reference}</Badge> : null}
            </div>
          ) : null}

          {status ? <p className="text-muted-foreground text-sm">{status}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
        <CardFooter className="justify-between">
          <Button variant="outline" disabled={step === 1 || busy || Boolean(reference)} onClick={() => setStep((s) => Math.max(1, s - 1))}>
            Back
          </Button>
          {step === 1 ? (
            <Button onClick={submitAnnualAndCalculate} disabled={busy}>{busy ? "Working…" : "Get final calculation"}</Button>
          ) : step === 2 ? (
            <Button onClick={() => setStep(3)}>Continue to declaration</Button>
          ) : (
            <Button disabled={!accepted || busy || Boolean(reference)} onClick={submitDeclaration}>
              {busy ? "Submitting…" : "Submit final declaration"}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
