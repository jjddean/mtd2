"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@clerk/nextjs"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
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
  const upsertBusiness = useMutation(api.businesses.upsertBusiness)
  const [nino, setNino] = useState("")
  const [utr, setUtr] = useState("")
  const [businessName, setBusinessName] = useState("")
  const [type, setType] = useState("self-employment")
  const [accountingMethod, setAccountingMethod] = useState("cash")
  const [tradingStartDate, setTradingStartDate] = useState("")

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!userId || !nino || !utr || !businessName || !tradingStartDate) return
    await upsertBusiness({
      clerkUserId: userId,
      nino,
      utr,
      businessName,
      businessType: type as "self-employment" | "uk-property",
      accountingMethod: accountingMethod as "cash" | "accruals",
      tradingStartDate,
    })
    router.push("/dashboard")
  }

  return (
    <div className="px-4 lg:px-6">
      <Card className="mx-auto max-w-3xl">
        <CardHeader>
          <CardTitle>MTD onboarding</CardTitle>
          <CardDescription>
            Complete this once after connecting HMRC. You can edit this later in Settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="nino">NINO</Label>
              <Input id="nino" value={nino} onChange={(e) => setNino(e.target.value)} placeholder="QQ123456C" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="utr">UTR</Label>
              <Input id="utr" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="1234567890" />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="businessName">Business name</Label>
              <Input
                id="businessName"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Acme Trading Ltd"
              />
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
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit">Save and continue</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
