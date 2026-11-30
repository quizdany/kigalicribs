import { z } from 'zod'
import { serviceClient } from '@/lib/agent-store'
import { siteUrl } from '@/lib/site'

// Server-only. Agents draft; nothing they write is published until an admin approves it
// on /admin/marketing. Same model settings as the assistant (OPENAI_API_KEY, OPENAI_MODEL).

export const agentsConfigured = () => Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL)

const HOUSE_RULES = `You work for TuraKGL, a website where renters in Kigali, Rwanda find homes and contact the owner directly, with no broker commission.

Rules you always follow:
- Use only the facts in the data you are given. Never invent a feature, price, date, number or availability.
- Never include a phone number, email address or the owner's name.
- Rent is monthly, in Rwandan francs, written like "450,000 RWF".
- Plain, warm language. No hype words, no exclamation marks, no emoji.
- A listing is "verified" only if the data says so.`

type ResponseItem = { type: string; content?: { type: string; text?: string; refusal?: string }[] }

// One structured request: the JSON schema constrains the reply, then zod checks it again.
async function ask<T>(name: string, schema: Record<string, unknown>, validate: z.ZodType<T>, instructions: string, input: string): Promise<T> {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    signal: AbortSignal.timeout(50000),
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL,
      store: false,
      max_output_tokens: 4000,
      instructions,
      input,
      text: { format: { type: 'json_schema', name, schema, strict: true } },
    }),
  })
  if (!response.ok) throw new Error(`Model request failed (${response.status})`)
  const output: ResponseItem[] = (await response.json()).output || []
  const parts = output.flatMap((item) => item.content || [])
  if (parts.some((p) => p.type === 'refusal')) throw new Error('The model declined this request.')
  const text = parts.filter((p) => p.type === 'output_text').map((p) => p.text).join('')
  const parsed = validate.safeParse(JSON.parse(text || 'null'))
  if (!parsed.success) throw new Error('The model returned an answer that did not match the expected format.')
  return parsed.data
}

const strictObject = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const text = (description: string) => ({ type: 'string', description })
const list = (description: string) => ({ type: 'array', items: { type: 'string' }, description })

// ---------------------------------------------------------------------------
// Listing Promoter: one listing in, ready-to-post drafts out.
// ---------------------------------------------------------------------------

const promoterJsonSchema = strictObject({
  caption_rw: text('Social caption in Kinyarwanda, 2 to 4 short lines, ending with the listing link'),
  caption_en: text('The same caption in English, ending with the listing link'),
  whatsapp_status: text('One line under 120 characters for a WhatsApp Status card: place, type, rent'),
  video_script: list('4 to 6 shots for a 20 to 30 second walk-through video. The first shot shows the rent on screen'),
  hashtags: list('3 to 5 hashtags without the # sign, relevant to Kigali rentals and this neighbourhood'),
  review_note: text('One sentence for the human reviewer: anything missing or unclear in the listing that weakens the post. Empty string if nothing'),
})
const promoterSchema = z.object({
  caption_rw: z.string(),
  caption_en: z.string(),
  whatsapp_status: z.string(),
  video_script: z.array(z.string()),
  hashtags: z.array(z.string()),
  review_note: z.string(),
})
export type PromoterDraft = z.infer<typeof promoterSchema>

type ListingFacts = {
  id: string
  title: string
  description?: string | null
  price: number
  district?: string | null
  sector?: string | null
  property_type?: string | null
  bedrooms?: number | null
  bathrooms?: number | null
  amenities?: string[] | null
  images?: string[] | null
  listing_type?: string | null
  verification_status?: string | null
}

export async function draftListingPosts(listing: ListingFacts): Promise<PromoterDraft> {
  // Only public facts reach the model: no owner contact, no exact address.
  const facts = {
    title: listing.title,
    description: listing.description || '',
    monthly_rent_rwf: listing.price,
    district: listing.district,
    sector: listing.sector,
    type: listing.property_type,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    amenities: listing.amenities || [],
    photo_count: listing.images?.length || 0,
    verified: listing.verification_status === 'verified' && listing.listing_type !== 'basic',
    link: `${siteUrl}/properties/${listing.id}`,
  }
  return ask(
    'listing_posts',
    promoterJsonSchema,
    promoterSchema,
    `${HOUSE_RULES}

Your job: turn one listing into social media drafts that make a renter want to open the link. Lead with the place and the rent. Mention "no commission" or "directly from the owner" once. Write Kinyarwanda as a Kigali resident would speak it, not as a translation of the English.`,
    `Write the drafts for this listing.\n\n${JSON.stringify(facts, null, 2)}`,
  )
}

// ---------------------------------------------------------------------------
// Growth Analyst: the week's numbers in, a one-page report out.
// ---------------------------------------------------------------------------

const analystJsonSchema = strictObject({
  headline: text('The single most important thing about this week, in one sentence with its number'),
  summary: text('3 to 5 sentences on what happened, comparing this week with last week'),
  going_well: list('Up to 3 points, each citing a number from the data'),
  needs_attention: list('Up to 3 points, each citing a number from the data'),
  recommendation: text('One concrete action for the coming week and why'),
})
const analystSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  going_well: z.array(z.string()),
  needs_attention: z.array(z.string()),
  recommendation: z.string(),
})
export type AnalystReport = z.infer<typeof analystSchema>

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

async function count(table: string, filter: (q: any) => any) {
  const { count: n, error } = await filter(serviceClient().from(table).select('*', { count: 'exact', head: true }))
  if (error) throw error
  return n || 0
}

export async function collectWeeklyMetrics() {
  const [week, prev] = [daysAgo(7), daysAgo(14)]
  const db = serviceClient()
  const between = (col: string, from: string, to?: string) => (q: any) => (to ? q.gte(col, from).lt(col, to) : q.gte(col, from))

  const { data: live, error } = await db.from('properties').select('district,verification_status').eq('status', 'available').limit(5000)
  if (error) throw error
  const byDistrict: Record<string, number> = {}
  for (const p of live || []) byDistrict[p.district || 'Unknown'] = (byDistrict[p.district || 'Unknown'] || 0) + 1

  const requests = async (kind: string, from: string, to?: string) => count('agent_requests', (q) => between('created_at', from, to)(q.eq('kind', kind)))
  const { data: paid, error: payError } = await db.from('payments').select('amount,purpose').eq('status', 'completed').gte('created_at', week)
  if (payError) throw payError

  return {
    period: { from: week.slice(0, 10), to: new Date().toISOString().slice(0, 10) },
    listings: {
      live_now: live?.length || 0,
      verified_now: (live || []).filter((p) => p.verification_status === 'verified').length,
      live_by_district: byDistrict,
      added_this_week: await count('properties', between('created_at', week)),
      added_last_week: await count('properties', between('created_at', prev, week)),
    },
    viewing_requests: {
      this_week: await requests('viewing', week),
      last_week: await requests('viewing', prev, week),
      confirmed_this_week: await count('agent_requests', (q) => q.eq('kind', 'viewing').eq('status', 'confirmed').gte('replied_at', week)),
      still_unanswered: await count('agent_requests', (q) => q.eq('kind', 'viewing').eq('status', 'pending')),
    },
    listing_reports_this_week: await requests('listing_report', week),
    contact_unlocks: {
      this_week: await count('contact_unlocks', between('unlocked_at', week)),
      last_week: await count('contact_unlocks', between('unlocked_at', prev, week)),
    },
    revenue_rwf_this_week: (paid || []).reduce((sum, p) => sum + Number(p.amount || 0), 0),
    payments_this_week: paid?.length || 0,
  }
}
export type WeeklyMetrics = Awaited<ReturnType<typeof collectWeeklyMetrics>>

export async function writeWeeklyReport(metrics: WeeklyMetrics): Promise<AnalystReport> {
  return ask(
    'weekly_report',
    analystJsonSchema,
    analystSchema,
    `${HOUSE_RULES}

Your job: write the weekly growth report for the founder, who runs the business alone and reads this on a phone. The business needs listings first, then viewing requests that owners actually answer. Be direct. If a number is zero or too small to conclude anything, say so rather than guessing a cause.`,
    `Here are this week's numbers. Write the report.\n\n${JSON.stringify(metrics, null, 2)}`,
  )
}

// ---------------------------------------------------------------------------
// Runs: generate and store drafts for review.
// ---------------------------------------------------------------------------

const LISTING_COLUMNS = 'id,title,description,price,district,sector,property_type,bedrooms,bathrooms,amenities,images,listing_type,verification_status,status'

export async function runPromoter(propertyId: string) {
  const db = serviceClient()
  const { data: listing, error } = await db.from('properties').select(LISTING_COLUMNS).eq('id', propertyId).maybeSingle()
  if (error) throw error
  if (!listing) throw new Error('Listing not found.')
  if (listing.status !== 'available') throw new Error('Only available listings can be promoted.')
  const content = await draftListingPosts(listing)
  const { data, error: insertError } = await db.from('marketing_drafts').insert({ agent: 'listing_promoter', property_id: propertyId, content }).select('id').single()
  if (insertError) throw insertError
  return data.id as string
}

// Newest available listings that have photos and no draft yet.
export async function listingsNeedingDrafts(limit: number) {
  const db = serviceClient()
  const { data: drafted, error } = await db.from('marketing_drafts').select('property_id').eq('agent', 'listing_promoter').not('property_id', 'is', null).limit(5000)
  if (error) throw error
  const done = new Set((drafted || []).map((d) => d.property_id))
  const { data: listings, error: listError } = await db.from('properties').select('id,images').eq('status', 'available').order('created_at', { ascending: false }).limit(200)
  if (listError) throw listError
  return (listings || []).filter((p) => !done.has(p.id) && (p.images?.length || 0) > 0).slice(0, limit).map((p) => p.id as string)
}

export async function runAnalyst() {
  const metrics = await collectWeeklyMetrics()
  const content = await writeWeeklyReport(metrics)
  const { data, error } = await serviceClient().from('marketing_drafts').insert({ agent: 'growth_analyst', content, metrics }).select('id').single()
  if (error) throw error
  return data.id as string
}
