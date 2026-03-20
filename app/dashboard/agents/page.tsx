"use client"

import { useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useFraudHeaders } from "@/components/providers/fraud-context-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function AgentsPage() {
  const { userId } = useAuth()
  const { getHeaders } = useFraudHeaders()
  const insertLog = useMutation(api.periods.insertLog)
  const addClient = useMutation(api.agents.addClient)
  const updateObligations = useMutation(api.agents.updateObligations)
  const clients = useQuery(api.agents.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const [authorisationCode, setAuthorisationCode] = useState("")
  const [nino, setNino] = useState("")
  const [status, setStatus] = useState("")

  const refreshObligations = async (client: NonNullable<typeof clients>[number]) => {
    const from = "2025-04-06"
    const to = "2026-04-05"
    const response = await fetch(`/api/hmrc/obligations?nino=${client.nino}&from=${from}&to=${to}`, {
      headers: {
        "X-FPH-Context": JSON.stringify(getHeaders()),
      },
    })
    if (!response.ok) {
      setStatus(`Failed to fetch obligations for ${client.nino}`)
      return
    }
    const body = await response.json()
    const count = Array.isArray(body?.obligations)
      ? body.obligations.length
      : Array.isArray(body?.obligationDetails)
        ? body.obligationDetails.length
        : 0
    await updateObligations({
      id: client._id,
      obligations: count,
      tokenStatus: "active",
    })
    if (userId) {
      await insertLog({
        clerkUserId: userId,
        action: "agent_obligations_refreshed",
        entity: "agent_client",
        entityId: String(client._id),
        meta: { nino: client.nino, obligations: count },
      })
    }
    setStatus(`Updated obligations for ${client.nino}`)
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Add client</CardTitle>
          <CardDescription>Use HMRC authorisation code and NINO to onboard delegated clients.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="authorisationCode">Authorisation code</Label>
            <Input
              id="authorisationCode"
              value={authorisationCode}
              onChange={(e) => setAuthorisationCode(e.target.value)}
              placeholder="AUTH-XXXX"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="nino">Client NINO</Label>
            <Input id="nino" value={nino} onChange={(e) => setNino(e.target.value)} placeholder="QQ123456C" />
          </div>
          <div className="flex items-end">
            <Button
              onClick={async () => {
                if (!userId || !authorisationCode || !nino) return
                const id = await addClient({
                  clerkUserId: userId,
                  nino,
                  authorisationCode,
                  tokenStatus: "pending",
                })
                await insertLog({
                  clerkUserId: userId,
                  action: "agent_client_added",
                  entity: "agent_client",
                  entityId: String(id),
                  meta: { nino, authorisationCode },
                })
                setAuthorisationCode("")
                setNino("")
                setStatus(`Added client ${nino}`)
              }}
            >
              Add client
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Authorised clients</CardTitle>
          <CardDescription>Manage delegated access tokens and obligations by client.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NINO</TableHead>
                <TableHead>Authorisation code</TableHead>
                <TableHead>Open obligations</TableHead>
                <TableHead>Delegated token</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(clients ?? []).map((client) => (
                <TableRow key={client._id}>
                  <TableCell>{client.nino}</TableCell>
                  <TableCell>{client.authorisationCode}</TableCell>
                  <TableCell>{client.obligations}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{client.tokenStatus === "active" ? "Active" : "Pending"}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => refreshObligations(client)}>
                      Refresh obligations
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {status ? <Badge variant="outline">{status}</Badge> : null}
    </div>
  )
}
