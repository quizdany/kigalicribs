import { z } from 'zod'
import { requestUser, sameOrigin } from '@/lib/agent-tools'
import { isAdmin, serviceClient } from '@/lib/agent-store'
import { agentsConfigured, listingsNeedingDrafts, runAnalyst, runPromoter } from '@/lib/marketing-agents'

// A model call can take longer than the default serverless limit.
export const maxDuration = 60

async function admin(req: Request) {
  const user = await requestUser(req)
  return user && (await isAdmin(user.client, user.id)) ? user : null
}
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

// The approval queue: newest drafts first, with the listing each one is about.
export async function GET(req: Request) {
  if (!(await admin(req))) return json({ error: 'Admin sign-in required.' }, 403)
  try {
    const db = serviceClient()
    const { data: drafts, error } = await db
      .from('marketing_drafts')
      .select('id,agent,property_id,content,metrics,status,reviewed_at,created_at')
      .order('created_at', { ascending: false })
      .limit(60)
    if (error) throw error
    const ids = [...new Set((drafts || []).map((d) => d.property_id).filter(Boolean))]
    const { data: listings } = ids.length ? await db.from('properties').select('id,title,district,price,images').in('id', ids) : { data: [] }
    const byId = new Map((listings || []).map((l) => [l.id, l]))
    return json({
      configured: agentsConfigured(),
      waiting: (await listingsNeedingDrafts(50)).length,
      drafts: (drafts || []).map((d) => ({ ...d, listing: d.property_id ? byId.get(d.property_id) || null : null })),
    })
  } catch (e) {
    console.error('Marketing queue failed', e)
    return json({ error: 'Unable to load the queue. Has supabase/supabase-marketing-agents.sql been run?' }, 503)
  }
}

const runSchema = z.discriminatedUnion('agent', [
  z.object({ agent: z.literal('listing_promoter'), propertyId: z.string().uuid().optional() }).strict(),
  z.object({ agent: z.literal('growth_analyst') }).strict(),
])

// Run an agent now. The Promoter takes one listing, or the next listing without a draft.
export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await admin(req))) return json({ error: 'Forbidden' }, 403)
  if (!agentsConfigured()) return json({ error: 'Set OPENAI_API_KEY and OPENAI_MODEL on the server to run the agents.' }, 503)
  const parsed = runSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: 'Invalid request.' }, 400)
  try {
    if (parsed.data.agent === 'growth_analyst') return json({ id: await runAnalyst() }, 201)
    const propertyId = parsed.data.propertyId || (await listingsNeedingDrafts(1))[0]
    if (!propertyId) return json({ error: 'Every available listing with photos already has a draft.' }, 409)
    return json({ id: await runPromoter(propertyId) }, 201)
  } catch (e) {
    console.error('Marketing agent run failed', e)
    return json({ error: e instanceof Error ? e.message : 'The agent run failed.' }, 502)
  }
}

const reviewSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'approved', 'rejected', 'posted']),
  // Edited text fields, merged into the stored draft.
  content: z.record(z.union([z.string().max(4000), z.array(z.string().max(600)).max(12)])).optional(),
}).strict()

// Approve, reject, mark as posted, or save edits.
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'Forbidden' }, 403)
  const user = await admin(req)
  if (!user) return json({ error: 'Forbidden' }, 403)
  const parsed = reviewSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: 'Invalid update.' }, 400)
  try {
    const db = serviceClient()
    const { data: current, error } = await db.from('marketing_drafts').select('content').eq('id', parsed.data.id).maybeSingle()
    if (error) throw error
    if (!current) return json({ error: 'Draft not found.' }, 404)
    const { error: updateError } = await db
      .from('marketing_drafts')
      .update({
        status: parsed.data.status,
        content: { ...current.content, ...(parsed.data.content || {}) },
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
    if (updateError) throw updateError
    return json({ success: true })
  } catch (e) {
    console.error('Marketing draft update failed', e)
    return json({ error: 'Unable to save the change.' }, 503)
  }
}
