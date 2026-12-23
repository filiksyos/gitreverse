import Link from "next/link";
import { UmamiPrivacyChoice } from "@/components/umami-privacy-choice";
export const metadata = { title: "Analytics privacy" };
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-6 py-12 text-zinc-900">
      <Link href="/" className="text-sm underline">Back to GitReverse</Link>
      <h1 className="text-3xl font-bold">Analytics privacy</h1>
      <p>GitReverse uses Vercel Web Analytics and Umami Cloud to understand website traffic and improve the experience. Umami receives sanitized page categories and interaction events, not prompts, repository names, pasted links, query strings or account details.</p>
      <p>Umami uses network information such as IP address and browser user agent to produce anonymous traffic statistics. Our Umami integration does not set tracking cookies, use persistent visitor identifiers, record sessions or retarget visitors. Its data is hosted in the European region.</p>
      <p>We may review aggregate traffic statistics with prospective buyers. No individual visitor records will be shared for that purpose.</p>
      <UmamiPrivacyChoice />
      <p className="text-sm">The setting applies to Umami. We also respect browser Do Not Track and Global Privacy Control signals for Umami. See <a href="https://umami.is/privacy" className="underline">Umami's privacy policy</a> and <a href="https://vercel.com/docs/analytics/privacy-policy" className="underline">Vercel's analytics privacy information</a>. For privacy questions, contact <a className="underline" href="mailto:contact@gitmvp.com">contact@gitmvp.com</a>.</p>
    </main>
  );
}
