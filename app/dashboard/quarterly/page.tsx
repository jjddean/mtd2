"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useAuth } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { callHmrcRoute, formatGbp } from "@/lib/hmrc/browser"
import { cumulativePeriod, currentTaxYear, isTaxYear, round2, type Quarter } from "@/lib/hmrc/tax-periods"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

function previousTaxYear(taxYear: string) {
  const start = Number(taxYear.slice(0, 4)) - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

export default function QuarterlyPage() {
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const thisYear = currentTaxYear()
  const taxYears = [previousTaxYear(thisYear), thisYear]
  const [taxYear, setTaxYear] = useState(thisYear)
  const [quarter, setQuarter] = useState<Quarter>("Q1")
  const [declarationAccepted, setDeclarationAccepted] = useState(false)
  const [result, setResult] = useState<{ kind: "ok" | "error"; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const period = cumulativePeriod(taxYear, quarter)
  const businesses = useQuery(api.businesses.listByClerk, userId ? {} : "skip")
  const periods = useQuery(api.periods.listByClerk, userId ? {} : "skip")
  const rows = useQuery(
    api.transactions.listByDateRange,
    userId ? { fromDate: period.periodStartDate, toDate: period.periodEndDate } : "skip"
  )
  const business = businesses?.[0]
  const existing = periods?.find((p) => p.periodKey === `${taxYear}-${quarter}`)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const queryTaxYear = params.get("taxYear")
    const queryPeriod = params.get("period")
    if (queryTaxYear && isTaxYear(queryTaxYear)) setTaxYear(queryTaxYear)
    if (queryPeriod === "Q1" || queryPeriod === "Q2" || queryPeriod === "Q3" || queryPeriod === "Q4") setQuarter(queryPeriod)
  }, [])

  useEffect(() => {
    setResult(null)
    setDeclarationAccepted(false)
  }, [taxYear, quarter])

  const breakdown = useMemo(() => {
    const byCategory = new Map<string, { income: number; expense: number; count: number }>()
    for (const row of rows ?? []) {
      const key = row.category ?? "Uncategorised"
      const entry = byCategory.get(key) ?? { income: 0, expense: 0, count: 0 }
      entry.income += row.credit
      entry.expense += row.debit
      entry.count += 1
      byCategory.set(key, entry)
    }
    return [...byCategory.entries()].map(([category, v]) => ({ category, ...v }))
  }, [rows])

  const totals = useMemo(() => {
    const income = round2((rows ?? []).reduce((s, r) => s + r.credit, 0))
    const expense = round2((rows ?? []).reduce((s, r) => s + r.debit, 0))
    return { income, expense, profit: round2(income - expense) }
  }, [rows])
  const unreviewed = (rows ?? []).filter((r) => !r.reviewed).length

  const blocker = !business?.businessId
    ? "Complete onboarding and choose your HMRC business first."
    : rows === undefined
      ? "Loading transactions…"
      : unreviewed > 0
        ? `${unreviewed} transaction(s) in this period still need review.`
        : ""

  const submitQuarterly = async () => {
    setBusy(true)
    setResult(null)
    const res = await callHmrcRoute<{ correlationId: string | null }>("/api/hmrc/quarterly", getHeaders, {
      method: "POST",
      body: { taxYear, quarter },
    })
    setBusy(false)
    if (!res.ok) {
      setResult({ kind: "error", text: res.message })
      return
    }
    setResult({ kind: "ok", text: `Accepted by HMRC. Reference: ${res.data.correlationId ?? "none returned"}` })
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4 [&>*]:min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>Quarterly update</CardTitle>
          <CardDescription>
            Updates are cumulative: totals run from the start of the tax year to the end of the chosen quarter.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label>Tax year</Label>
            <Select value={taxYear} onValueChange={setTaxYear}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {taxYears.map((ty) => (
                  <SelectItem key={ty} value={ty}>{ty}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Quarter</Label>
            <Select value={quarter} onValueChange={(v) => setQuarter(v as Quarter)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Q1", "Q2", "Q3", "Q4"] as const).map((q) => (
                  <SelectItem key={q} value={q}>{q}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Badge variant="outline">
              {new Date(period.periodStartDate).toLocaleDateString("en-GB")} – {new Date(period.periodEndDate).toLocaleDateString("en-GB")}
            </Badge>
            {existing ? <Badge>{existing.status}{existing.hmrcReference ? ` · ${existing.hmrcReference}` : ""}</Badge> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Income and expenses from your transactions</CardTitle>
          <CardDescription>
            {(rows ?? []).length} transaction(s) in this period.{" "}
            <Link className="underline" href="/dashboard/transactions">Manage transactions</Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expense</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.length ? breakdown.map((row) => (
                <TableRow key={row.category}>
                  <TableCell>{row.category}</TableCell>
                  <TableCell className="text-right">{row.count}</TableCell>
                  <TableCell className="text-right">{formatGbp(row.income)}</TableCell>
                  <TableCell className="text-right">{formatGbp(row.expense)}</TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">No transactions in this period.</TableCell>
                </TableRow>
              )}
              <TableRow>
                <TableCell className="font-medium" colSpan={2}>Turnover / expenses sent to HMRC</TableCell>
                <TableCell className="text-right font-medium">{formatGbp(totals.income)}</TableCell>
                <TableCell className="text-right font-medium">{formatGbp(totals.expense)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium" colSpan={2}>Net profit</TableCell>
                <TableCell className="text-right font-medium" colSpan={2}>{formatGbp(totals.profit)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="flex-col items-start gap-3">
          {blocker ? <p className="text-sm text-destructive">{blocker}</p> : null}
          <div className="flex items-start gap-2">
            <Checkbox
              id="quarterly-declaration"
              checked={declarationAccepted}
              onCheckedChange={(value) => setDeclarationAccepted(value === true)}
            />
            <Label htmlFor="quarterly-declaration" className="text-sm leading-6">
              I confirm that the information I am providing is correct and complete to the best of my knowledge.
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Button disabled={!declarationAccepted || Boolean(blocker) || busy} onClick={submitQuarterly}>
              {busy ? "Submitting…" : "Submit to HMRC"}
            </Button>
            {result ? (
              <span className={result.kind === "ok" ? "text-sm" : "text-sm text-destructive"}>{result.text}</span>
            ) : null}
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
