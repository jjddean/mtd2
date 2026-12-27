"use client"

import { useState } from "react"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { formatGbp, runCalculation, type CalculationSummary } from "@/lib/hmrc/browser"
import { currentTaxYear } from "@/lib/hmrc/tax-periods"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

function previousTaxYear(taxYear: string) {
  const start = Number(taxYear.slice(0, 4)) - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

export default function TaxEstimatePage() {
  const { getHeaders } = useFraudHeaders()
  const thisYear = currentTaxYear()
  const [taxYear, setTaxYear] = useState(thisYear)
  const [estimate, setEstimate] = useState<CalculationSummary | null>(null)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const trigger = async () => {
    setBusy(true)
    setError("")
    setEstimate(null)
    const result = await runCalculation(getHeaders, taxYear, "in-year", setStatus)
    setBusy(false)
    setStatus("")
    if (!result.ok) {
      setError(result.message)
      return
    }
    setEstimate(result.data)
  }

  const rows: Array<[string, number | null]> = estimate
    ? [
        ["Total taxable income", estimate.totalTaxableIncome],
        ["Income tax", estimate.incomeTax],
        ["Class 2 NIC", estimate.class2Nic],
        ["Class 4 NIC", estimate.class4Nic],
        ["Total income tax and NICs due", estimate.totalIncomeTaxAndNicsDue],
      ]
    : []

  return (
    <div className="px-4 lg:px-6">
      <Card>
        <CardHeader>
          <CardTitle>In-year tax estimate</CardTitle>
          <CardDescription>HMRC calculates this from the updates you have submitted so far.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={taxYear} onValueChange={(v) => { setTaxYear(v); setEstimate(null); setError("") }}>
              <SelectTrigger className="w-32" aria-label="Tax year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[previousTaxYear(thisYear), thisYear].map((ty) => (
                  <SelectItem key={ty} value={ty}>{ty}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={trigger} disabled={busy}>{busy ? "Calculating…" : "Get HMRC estimate"}</Button>
            {status ? <span className="text-muted-foreground text-sm">{status}</span> : null}
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {estimate ? (
            <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label} className="contents">
                  <div className="text-sm">{label}</div>
                  <div className="text-right font-medium">{formatGbp(value)}</div>
                </div>
              ))}
              <div className="text-sm">Calculation ID</div>
              <div className="text-right"><Badge variant="outline">{estimate.calculationId}</Badge></div>
              {estimate.calculationTimestamp ? (
                <>
                  <div className="text-sm">Calculated by HMRC</div>
                  <div className="text-right">{new Date(estimate.calculationTimestamp).toLocaleString("en-GB")}</div>
                </>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
