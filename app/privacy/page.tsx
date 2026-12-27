import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Privacy policy — MTD2" }

// Placeholders in [brackets] must be filled with the operator's real details before production.
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-sm leading-6 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1 [&_a]:underline">
      <h1>Privacy policy</h1>
      <p>Last updated: [date]</p>

      <h2>Who we are</h2>
      <p>
        MTD2 is software for self-employed people to keep business records and send quarterly updates to HM Revenue
        &amp; Customs (HMRC) under Making Tax Digital for Income Tax. It is provided by [company name], company number
        [number], registered office [address] (&quot;we&quot;). We are the data controller for the personal data described
        here. ICO registration number: [number]. Contact: [email].
      </p>

      <h2>What we collect and why</h2>
      <ul>
        <li>
          <strong>Account details</strong> (name, email address, sign-in records) — to create and secure your account.
        </li>
        <li>
          <strong>Tax identifiers and business details</strong> (National Insurance number, Unique Taxpayer Reference,
          business name, HMRC business ID, accounting period) — so the software can send your updates to HMRC.
        </li>
        <li>
          <strong>Business transactions</strong> you upload (dates, descriptions, amounts, categories) — to work out the
          income and expense totals in your quarterly updates.
        </li>
        <li>
          <strong>Submission records</strong> (what was sent to HMRC, when, and HMRC&apos;s reference) and an activity log —
          so you and we have a record of what was filed.
        </li>
        <li>
          <strong>HMRC access tokens</strong> — issued by HMRC when you authorise MTD2. They are stored encrypted. We never
          see or store your HMRC (Government Gateway or One Login) sign-in details.
        </li>
        <li>
          <strong>Fraud prevention data</strong> (device ID, IP address, screen and browser details, time zone) — HMRC
          requires this to be sent with every request by law.
        </li>
        <li>
          <strong>Receipt images</strong> you choose to upload — kept with the related transaction.
        </li>
      </ul>
      <p>
        Lawful basis: performance of our contract with you, and compliance with a legal obligation (fraud prevention
        data required by HMRC).
      </p>

      <h2>Who processes your data for us</h2>
      <ul>
        <li>HMRC — receives the submissions you make through MTD2.</li>
        <li>Clerk — account sign-in and user management.</li>
        <li>Convex — database where your business details, transactions and records are stored.</li>
        <li>Vercel — hosts the application.</li>
        <li>Cloudflare R2 — stores receipt images you upload.</li>
        <li>Groq — only when you choose &quot;Classify with AI&quot;: transaction descriptions and amounts are sent to suggest categories.</li>
      </ul>
      <p>Data locations: [regions for each provider]. Where data leaves the UK, [safeguard used].</p>

      <h2>How long we keep it</h2>
      <p>[Retention periods — e.g. records kept for as long as HMRC requires business records to be kept.]</p>

      <h2>Your rights</h2>
      <p>
        You can ask to access, correct, export or delete your data, or object to how we use it, by emailing [email]. You
        can withdraw MTD2&apos;s access to HMRC at any time. You can complain to the Information Commissioner&apos;s Office
        (ico.org.uk).
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit, HMRC tokens are encrypted when stored, and each customer&apos;s data is kept separate
        so it can only be reached from their own account. To report a security problem, email [security email].
      </p>

      <p>
        <Link href="/terms">Terms and conditions</Link>
      </p>
    </main>
  )
}
