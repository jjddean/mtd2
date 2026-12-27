import { notFound } from "next/navigation"
import { getEnvironment } from "@/lib/hmrc/client"

// The sandbox journey is sandbox only; the production app is an HMRC in-year product.
export default function Layout({ children }: { children: React.ReactNode }) {
  if (getEnvironment() === "production") notFound()
  return children
}
