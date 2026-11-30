import Link from 'next/link'
import PageShell from '@/components/PageShell'
import { helpQuestions } from '@/lib/knowledge/sources'

export const metadata = {
  title: 'Help and how it works',
  description: 'Answers about searching, contacting owners, viewing requests and listing a property on TuraKGL.',
  alternates: { canonical: '/help' },
}

// Same text the assistant searches, so the page and its answers never disagree.
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: helpQuestions.map((q) => ({ '@type': 'Question', name: q.title, acceptedAnswer: { '@type': 'Answer', text: q.body } })),
}

export default function HelpPage() {
  return (
    <PageShell
      title="Help and how it works"
      intro={<>Still stuck? Ask the <Link href="/assistant" className="font-semibold text-emerald-800 underline underline-offset-4">rental assistant</Link> or <Link href="/support" className="font-semibold text-emerald-800 underline underline-offset-4">contact support</Link>.</>}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <dl className="divide-y divide-gray-200">
        {helpQuestions.map((q) => (
          <div key={q.title} className="grid gap-2 py-6 md:grid-cols-[2fr_3fr] md:gap-12">
            <dt className="font-semibold text-gray-900">{q.title}</dt>
            <dd className="text-gray-600">{q.body}</dd>
          </div>
        ))}
      </dl>
    </PageShell>
  )
}
