"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useSearchParams } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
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

const breakdown = [
  { category: "Sales", income: 28000, expense: 0 },
  { category: "Cost of goods sold", income: 0, expense: 9400 },
  { category: "Motor costs", income: 0, expense: 1200 },
  { category: "Office costs", income: 0, expense: 780 },
  { category: "Professional fees", income: 0, expense: 430 },
]

export default function QuarterlyPage() {
  const searchParams = useSearchParams()
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const upsertPeriod = useMutation(api.periods.upsertPeriod)
  const insertLog = useMutation(api.periods.insertLog)
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const currentBusiness = businesses?.[0]
  const [taxYear, setTaxYear] = useState("2025-26")
  const [period, setPeriod] = useState("Q1")
  const [declarationAccepted, setDeclarationAccepted] = useState(false)
  const [submissionReference, setSubmissionReference] = useState("")
  const nino = currentBusiness?.nino ?? "QQ123456C"
  const businessId = currentBusiness?.businessId ?? "XAIS12345678910"

  const totals = useMemo(() => {
    const totalIncome = breakdown.reduce((sum, item) => sum + item.income, 0)
    const totalExpense = breakdown.reduce((sum, item) => sum + item.expense, 0)
    return { totalIncome, totalExpense, netProfit: totalIncome - totalExpense }
  }, [])

  useEffect(() => {
    const queryTaxYear = searchParams.get("taxYear")
    const queryPeriod = searchParams.get("period")
    if (queryTaxYear === "2025-26" || queryTaxYear === "2026-27") {
      setTaxYear(queryTaxYear)
    }
    if (queryPeriod === "Q1" || queryPeriod === "Q2" || queryPeriod === "Q3" || queryPeriod === "Q4") {
      setPeriod(queryPeriod)
    }
  }, [searchParams])

  const submitQuarterly = async () => {
    const payload = {
      periodIncome: {
        turnover: totals.totalIncome,
        other: 0,
      },
      periodExpenses: {
        consolidatedExpenses: totals.totalExpense,
      },
    }
    const response = await fetch("/api/hmrc/quarterly", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
      body: JSON.stringify({
        nino,
        businessId,
        taxYear,
        periodId: period,
        payload,
      }),
    })
    if (response.ok) {
      const reference = `HMRC-Q-${Date.now().toString().slice(-8)}`
      setSubmissionReference(reference)
      if (userId) {
        await upsertPeriod({
          clerkUserId: userId,
          businessId,
          periodKey: `${taxYear}-${period}`,
          taxYear,
          period,
          status: "submitted",
          hmrcReference: reference,
          payload,
        })
        await insertLog({
          clerkUserId: userId,
          action: "quarterly_submitted",
          entity: "period",
          entityId: `${taxYear}-${period}`,
          meta: { reference },
        })
      }
      return
    }
    setSubmissionReference("Submission failed")
  }

  
  return (
    <div className="px-4 lg:px-6 grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Quarterly update</CardTitle>
          <CardDescription>Select period, review totals, then submit to HMRC.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label>Tax year</Label>
            <Select value={taxYear} onValueChange={setTaxYear}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2025-26">2025-26</SelectItem>
                <SelectItem value="2026-27">2026-27</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Period</Label>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Q1">Q1</SelectItem>
                <SelectItem value="Q2">Q2</SelectItem>
                <SelectItem value="Q3">Q3</SelectItem>
                <SelectItem value="Q4">Q4</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Badge variant="outline">{taxYear} · {period}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Income and expense breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expense</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.map((row) => (
                <TableRow key={row.category}>
                  <TableCell>{row.category}</TableCell>
                  <TableCell className="text-right">{row.income.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{row.expense.toFixed(2)}</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="font-medium">Totals</TableCell>
                <TableCell className="text-right font-medium">{totals.totalIncome.toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium">{totals.totalExpense.toFixed(2)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Net profit</TableCell>
                <TableCell className="text-right font-medium" colSpan={2}>
                  {totals.netProfit.toFixed(2)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="flex-col items-start gap-3">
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
            <Button
              disabled={!declarationAccepted}
              onClick={submitQuarterly}
            >
              Submit to HMRC
            </Button>
            {submissionReference ? <Badge>{submissionReference}</Badge> : null}
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
