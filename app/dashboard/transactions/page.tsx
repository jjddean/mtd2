"use client"

import { useEffect, useMemo, useState } from "react"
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

type Transaction = {
  _id?: string
  id: string
  date: string
  description: string
  debit: number
  credit: number
  category?: string
  vatCode?: string
  confidence?: number
  reasoning?: string
  reviewed?: boolean
}

type IndexedHit = {
  document?: {
    id: string
    date: string
    description: string
    debit: number
    credit: number
    category?: string
    vatCode?: string
    reviewed?: boolean
  }
}

const categoryOptions = [
  "Sales",
  "Cost of goods sold",
  "Motor costs",
  "Office costs",
  "Travel",
  "Repairs",
  "Rent and rates",
  "Professional fees",
  "Bank charges",
  "Other expenses",
]

const vatOptions = ["20%", "5%", "0%", "Exempt", "Outside scope"]

function parseDate(value: string) {
  const bits = value.split("/")
  if (bits.length !== 3) return value
  return `${bits[2]}-${bits[1].padStart(2, "0")}-${bits[0].padStart(2, "0")}`
}

function parseAmount(raw: string) {
  const value = Number(raw.replace(/,/g, "").trim())
  return Number.isNaN(value) ? 0 : value
}

function parseCsv(csv: string): Transaction[] {
  const rows = csv.split(/\r?\n/).filter(Boolean)
  if (!rows.length) return []
  const headers = rows[0].split(",").map((h) => h.trim().toLowerCase())
  const dateIndex = headers.findIndex((h) => h.includes("date"))
  const descriptionIndex = headers.findIndex((h) => h.includes("description") || h.includes("narrative"))
  const debitIndex = headers.findIndex((h) => h === "debit" || h.includes("withdrawal"))
  const creditIndex = headers.findIndex((h) => h === "credit" || h.includes("deposit"))
  return rows.slice(1).map((line, idx) => {
    const cols = line.split(",")
    return {
      id: `txn-${idx + 1}`,
      date: parseDate(cols[dateIndex] ?? ""),
      description: (cols[descriptionIndex] ?? "").trim(),
      debit: parseAmount(cols[debitIndex] ?? "0"),
      credit: parseAmount(cols[creditIndex] ?? "0"),
      reviewed: false,
    }
  })
}

function classifyTransaction(transaction: Transaction) {
  const text = transaction.description.toLowerCase()
  if (text.includes("amazon") || text.includes("stationery")) {
    return { category: "Office costs", vatCode: "20%", confidence: 0.9, reasoning: "Supplier pattern matched office spend." }
  }
  if (text.includes("shell") || text.includes("fuel")) {
    return { category: "Motor costs", vatCode: "20%", confidence: 0.86, reasoning: "Fuel keyword matched motor category." }
  }
  if (text.includes("stripe") || text.includes("payment") || transaction.credit > 0) {
    return { category: "Sales", vatCode: "20%", confidence: 0.82, reasoning: "Incoming payment identified as sales income." }
  }
  return { category: "Other expenses", vatCode: "Outside scope", confidence: 0.56, reasoning: "Low-signal classification, review recommended." }
}

export default function TransactionsPage() {
  const { userId } = useAuth()
  const businesses = useQuery(api.businesses.listByClerk, userId ? { clerkUserId: userId } : "skip")
  const currentBusiness = businesses?.[0]
  const markReviewed = useMutation(api.transactions.markReviewed)
  const removeTransaction = useMutation(api.transactions.remove)
  const { getHeaders } = useFraudHeaders()
  const [taxYear, setTaxYear] = useState("2025-26")
  const [period, setPeriod] = useState("Q1")
  const periodKey = `${taxYear}-${period}`
  const storedTransactions = useQuery(api.transactions.listByPeriod, { periodKey })
  const files = useQuery(
    api.files.listByPeriodForClerk,
    userId ? { clerkUserId: userId, periodKey } : "skip"
  )
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [lowConfidenceOnly, setLowConfidenceOnly] = useState(false)
  const [syncStatus, setSyncStatus] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Transaction[] | null>(null)
  const [selectedTransactionId, setSelectedTransactionId] = useState<string>("")

  useEffect(() => {
    if (!storedTransactions) return
    const mapped: Transaction[] = storedTransactions.map((row, index) => ({
      _id: String(row._id),
      id: String(row._id ?? `db-${index + 1}`),
      date: row.date,
      description: row.description,
      debit: row.debit,
      credit: row.credit,
      category: row.category,
      vatCode: row.vatCode,
      confidence: row.confidence,
      reasoning: row.reasoning,
      reviewed: row.reviewed,
    }))
    setTransactions(mapped)
  }, [storedTransactions])

  const reviewedCount = transactions.filter((t) => t.reviewed).length
  const displayRows = useMemo(
    () => (searchResults ?? transactions).filter((t) => (lowConfidenceOnly ? (t.confidence ?? 0) < 0.7 : true)),
    [transactions, searchResults, lowConfidenceOnly]
  )

  const handleFile = async (file?: File) => {
    if (!file) return
    const text = await file.text()
    const rows = parseCsv(text)
    setTransactions(rows)
    if (!userId || !rows.length) return
    const response = await fetch("/api/ingest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        periodKey,
        businessId: currentBusiness?.businessId,
        source: file.name,
        rows: rows.map((row) => ({
          date: row.date,
          description: row.description,
          debit: row.debit,
          credit: row.credit,
        })),
      }),
    })
    const body = await response.json()
    setSyncStatus(response.ok ? `Saved ${body.inserted} rows` : "Ingest failed")
  }

  const searchIndexed = async () => {
    const response = await fetch(`/api/search/transactions?q=${encodeURIComponent(searchQuery)}&periodKey=${encodeURIComponent(periodKey)}`)
    if (!response.ok) {
      setSyncStatus("Typesense search failed")
      return
    }
    const body = await response.json()
    const hits = (body.hits ?? []) as IndexedHit[]
    const mapped: Transaction[] = hits.map((hit, index) => ({
      id: hit.document?.id ?? `search-${index + 1}`,
      date: hit.document?.date ?? "",
      description: hit.document?.description ?? "",
      debit: Number(hit.document?.debit ?? 0),
      credit: Number(hit.document?.credit ?? 0),
      category: hit.document?.category,
      vatCode: hit.document?.vatCode,
      reviewed: hit.document?.reviewed,
    }))
    setSearchResults(mapped)
    setSyncStatus(`Search returned ${mapped.length} rows`)
  }

  const syncRowsToIndex = async (rows: Transaction[]) => {
    const payload = rows
      .filter((row) => row._id)
      .map((row) => ({
        id: String(row._id),
        periodKey,
        date: row.date,
        description: row.description,
        debit: row.debit,
        credit: row.credit,
        category: row.category,
        vatCode: row.vatCode,
        reviewed: Boolean(row.reviewed),
        businessId: currentBusiness?.businessId,
      }))
    if (!payload.length) return
    await fetch("/api/search/transactions/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: payload }),
    })
  }

  const uploadImage = async (file?: File) => {
    if (!file) return
    const formData = new FormData()
    formData.set("file", file)
    formData.set("periodKey", periodKey)
    if (selectedTransactionId) {
      formData.set("transactionId", selectedTransactionId)
    }
    const response = await fetch("/api/r2/upload", {
      method: "POST",
      body: formData,
    })
    if (!response.ok) {
      setSyncStatus("Image upload failed")
      return
    }
    setSyncStatus(selectedTransactionId ? `Uploaded ${file.name} to selected transaction` : `Uploaded ${file.name}`)
  }

  const openImage = async (key: string) => {
    const response = await fetch(`/api/r2/sign-url?key=${encodeURIComponent(key)}`)
    if (!response.ok) {
      setSyncStatus("Unable to open image")
      return
    }
    const body = await response.json()
    if (!body.url) {
      setSyncStatus("Signed URL missing")
      return
    }
    window.open(body.url, "_blank", "noopener,noreferrer")
  }

  const classifyWithAI = async () => {
    if (!transactions.length) return
    const response = await fetch("/api/classify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        rows: transactions.map((row) => ({
          id: row.id,
          date: row.date,
          description: row.description,
          debit: row.debit,
          credit: row.credit,
        })),
      }),
    })
    if (!response.ok) {
      setSyncStatus("AI classify failed, using fallback")
      setTransactions((prev) => prev.map((transaction) => ({ ...transaction, ...classifyTransaction(transaction) })))
      return
    }
    const body = await response.json()
    const byId = new Map((body.rows ?? []).map((item: Transaction) => [item.id, item]))
    const nextRows = transactions.map((transaction) => ({
      ...transaction,
      ...(byId.get(transaction.id) ?? classifyTransaction(transaction)),
    }))
    setTransactions(nextRows)
    await Promise.all(
      nextRows.map(async (row) => {
        if (!row._id) return
        await markReviewed({
          transactionId: row._id as any,
          reviewed: Boolean(row.reviewed),
          category: row.category,
          vatCode: row.vatCode,
          confidence: row.confidence,
          reasoning: row.reasoning,
        })
      })
    )
    await syncRowsToIndex(nextRows)
    setSyncStatus("AI classification complete")
  }

  const persistRow = async (row: Transaction, patch: Partial<Transaction>) => {
    setTransactions((prev) => prev.map((item) => (item.id === row.id ? { ...item, ...patch } : item)))
    if (!row._id) return
    await markReviewed({
      transactionId: row._id as any,
      reviewed: Boolean(patch.reviewed ?? row.reviewed),
      category: patch.category ?? row.category,
      vatCode: patch.vatCode ?? row.vatCode,
      confidence: patch.confidence ?? row.confidence,
      reasoning: patch.reasoning ?? row.reasoning,
    })
    await syncRowsToIndex([{ ...row, ...patch }])
  }

  const deleteRow = async (row: Transaction) => {
    if (!row._id) return
    await removeTransaction({ transactionId: row._id as any })
    await fetch("/api/search/transactions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [String(row._id)] }),
    })
    setTransactions((prev) => prev.filter((item) => item.id !== row.id))
    setSearchResults((prev) => (prev ? prev.filter((item) => item.id !== row.id) : prev))
    setSyncStatus("Transaction deleted")
  }

  return (
    <div className="px-4 lg:px-6 grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Upload transactions</CardTitle>
          <CardDescription>Import CSV using DD/MM/YYYY and debit/credit columns.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <label
            htmlFor="csv-input"
            className="flex min-h-28 cursor-pointer items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              handleFile(e.dataTransfer.files?.[0])
            }}
          >
            Drag and drop CSV here, or click to select file
          </label>
          <Input id="csv-input" type="file" accept=".csv" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <Input id="image-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => uploadImage(e.target.files?.[0])} />
          <div className="flex flex-wrap items-center gap-2">
            <Select value={taxYear} onValueChange={setTaxYear}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2025-26">2025-26</SelectItem>
                <SelectItem value="2026-27">2026-27</SelectItem>
              </SelectContent>
            </Select>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Q1">Q1</SelectItem>
                <SelectItem value="Q2">Q2</SelectItem>
                <SelectItem value="Q3">Q3</SelectItem>
                <SelectItem value="Q4">Q4</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={classifyWithAI} disabled={!transactions.length}>
              Classify with AI
            </Button>
            <Select
              value={selectedTransactionId || "none"}
              onValueChange={(value) => setSelectedTransactionId(value === "none" ? "" : value)}
            >
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Attach image to a transaction (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No transaction link</SelectItem>
                {transactions
                  .filter((row) => row._id)
                  .map((row) => (
                    <SelectItem key={row._id} value={String(row._id)}>
                      {row.date} • {row.description.slice(0, 36)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Search description/category (Typesense)"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-72"
            />
            <Button variant="outline" onClick={searchIndexed}>
              Search index
            </Button>
            {searchResults ? (
              <Button variant="ghost" onClick={() => setSearchResults(null)}>
                Clear search
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setLowConfidenceOnly((v) => !v)} disabled={!transactions.length}>
              {lowConfidenceOnly ? "Show all" : "Filter low confidence"}
            </Button>
            <Badge variant="outline">{reviewedCount} of {transactions.length} reviewed</Badge>
            {syncStatus ? <Badge variant="outline">{syncStatus}</Badge> : null}
            <Badge variant="outline">FPH ready: {getHeaders()["Gov-Client-Device-ID"] ? "Yes" : "No"}</Badge>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Uploaded images</CardTitle>
          <CardDescription>Images stored in Cloudflare R2 for this period.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {(files ?? []).length ? (
            (files ?? []).map((file) => (
              <div key={file._id} className="flex items-center justify-between">
                <span className="truncate">{file.filename}{file.transactionId ? ` • linked` : ""}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{Math.round(file.size / 1024)} KB</Badge>
                  <Button size="sm" variant="outline" onClick={() => openImage(file.key)}>
                    Open
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-muted-foreground">No images uploaded for this period.</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Review transactions</CardTitle>
          <CardDescription>Override categories and VAT codes inline before period submission.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>VAT</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Reasoning</TableHead>
                <TableHead>Reviewed</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayRows.length ? (
                displayRows.map((row) => (
                  <TableRow key={row._id ?? row.id}>
                    <TableCell>{row.date}</TableCell>
                    <TableCell className="max-w-52 truncate">{row.description}</TableCell>
                    <TableCell className="text-right">{row.debit.toFixed(2)}</TableCell>
                    <TableCell className="text-right">{row.credit.toFixed(2)}</TableCell>
                    <TableCell>
                      <Select
                        value={row.category ?? "Other expenses"}
                        onValueChange={(value) => persistRow(row, { category: value })}
                      >
                        <SelectTrigger className="w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={row.vatCode ?? "Outside scope"}
                        onValueChange={(value) => persistRow(row, { vatCode: value })}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {vatOptions.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>{row.confidence ? `${Math.round(row.confidence * 100)}%` : "-"}</TableCell>
                    <TableCell className="max-w-72 truncate">{row.reasoning ?? "-"}</TableCell>
                    <TableCell>
                      <Button
                        variant={row.reviewed ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => persistRow(row, { reviewed: !row.reviewed })}
                      >
                        {row.reviewed ? "Reviewed" : "Mark reviewed"}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Button variant="destructive" size="sm" onClick={() => deleteRow(row)} disabled={!row._id}>
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={10} className="text-muted-foreground text-center">
                    No transactions loaded.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
