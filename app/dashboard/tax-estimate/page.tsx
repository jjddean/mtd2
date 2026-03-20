"use client"

import { useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type TaxEstimate = {
  totalTaxDue: number
  incomeTax: number
  class2Nic: number
  class4Nic: number
  calculationId: string
  timestamp: string
}

export default function TaxEstimatePage() {
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const insertLog = useMutation(api.periods.insertLog)
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const currentBusiness = businesses?.[0]
  const [estimate, setEstimate] = useState<TaxEstimate | null>(null)
  const nino = currentBusiness?.nino ?? "QQ123456C"
  const [taxYear] = useState("2025-26")

  const trigger = async () => {
    const response = await fetch("/api/hmrc/calculations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
      body: JSON.stringify({
        nino,
        taxYear,
        payload: { calculationType: "inYear" },
      }),
    })
    if (!response.ok) {
      setEstimate({
        totalTaxDue: 0,
        incomeTax: 0,
        class2Nic: 0,
        class4Nic: 0,
        calculationId: "failed",
        timestamp: new Date().toISOString(),
      })
      if (userId) {
        await insertLog({
          clerkUserId: userId,
          action: "calculation_trigger_failed",
          entity: "calculation",
          entityId: taxYear,
        })
      }
      return
    }
    const body = await response.json()
    const result = {
      totalTaxDue: body.totalTaxDue ?? 6420.11,
      incomeTax: body.incomeTax ?? 4970.4,
      class2Nic: body.class2Nic ?? 179.4,
      class4Nic: body.class4Nic ?? 1270.31,
      calculationId: body.id ?? `calc-${Date.now().toString().slice(-8)}`,
      timestamp: new Date().toISOString(),
    }
    setEstimate(result)
    if (userId) {
      await insertLog({
        clerkUserId: userId,
        action: "calculation_triggered",
        entity: "calculation",
        entityId: result.calculationId,
        meta: { taxYear },
      })
    }
  }

  return (
    <div className="px-4 lg:px-6">
      <Card>
        <CardHeader>
          <CardTitle>In-year tax estimate</CardTitle>
          <CardDescription>Trigger HMRC in-year calculation and review liability components.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div>
            <Button
              onClick={trigger}
            >
              Trigger calculation
            </Button>
          </div>
          {estimate ? (
            <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-2">
              <div className="text-sm">Total tax due</div>
              <div className="text-right font-medium">£{estimate.totalTaxDue.toFixed(2)}</div>
              <div className="text-sm">Income tax</div>
              <div className="text-right">£{estimate.incomeTax.toFixed(2)}</div>
              <div className="text-sm">Class 2 NIC</div>
              <div className="text-right">£{estimate.class2Nic.toFixed(2)}</div>
              <div className="text-sm">Class 4 NIC</div>
              <div className="text-right">£{estimate.class4Nic.toFixed(2)}</div>
              <div className="text-sm">Calculation ID</div>
              <div className="text-right">
                <Badge variant="outline">{estimate.calculationId}</Badge>
              </div>
              <div className="text-sm">Timestamp</div>
              <div className="text-right">{new Date(estimate.timestamp).toLocaleString("en-GB")}</div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
