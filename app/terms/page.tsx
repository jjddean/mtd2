import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Terms and conditions — MTD2" }

// Placeholders in [brackets] must be filled with the operator's real details before production.
export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-sm leading-6 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1 [&_a]:underline">
      <h1>Terms and conditions</h1>
      <p>Last updated: [date]</p>

      <h2>The service</h2>
      <p>
        MTD2 is provided by [company name] (&quot;we&quot;). It lets self-employed people keep digital records and send
        quarterly updates to HMRC under Making Tax Digital for Income Tax, and see HMRC&apos;s in-year tax calculation.
        MTD2 does not send the end-of-year tax return.
      </p>

      <h2>Your responsibilities</h2>
      <ul>
        <li>The figures you send to HMRC are your responsibility. Check them before you submit.</li>
        <li>You must only connect MTD2 to your own HMRC account, or one you are authorised to act for.</li>
        <li>Keep your sign-in details secure and tell us at [email] if you think your account has been misused.</li>
        <li>Keep your own business records as HMRC requires.</li>
      </ul>

      <h2>Our responsibilities</h2>
      <ul>
        <li>We send what you submit to HMRC and show you HMRC&apos;s response and reference.</li>
        <li>We protect your data as set out in our <Link href="/privacy">privacy policy</Link>.</li>
        <li>We tell you about changes to these terms before they take effect.</li>
      </ul>

      <h2>HMRC</h2>
      <p>
        MTD2 connects to HMRC with your permission, which you give on HMRC&apos;s own sign-in page. You can withdraw it at
        any time. MTD2 is not provided by HMRC.
      </p>

      <h2>Availability and liability</h2>
      <p>
        We aim to keep MTD2 available but cannot promise it will always be. HMRC&apos;s services may also be unavailable.
        Submit in good time before deadlines. [Liability terms.]
      </p>

      <h2>Ending the service</h2>
      <p>
        You can stop using MTD2 and ask us to delete your data at any time by emailing [email].
      </p>

      <h2>Contact</h2>
      <p>[company name], [address], [email].</p>
      <p>These terms are governed by the law of England and Wales.</p>
    </main>
  )
}
