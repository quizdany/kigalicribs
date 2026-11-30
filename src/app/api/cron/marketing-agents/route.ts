import { agentsConfigured, listingsNeedingDrafts, runAnalyst, runPromoter } from '@/lib/marketing-agents'

export const maxDuration = 60

// Daily schedule (see vercel.json): draft posts for new listings, and on Sundays write the
// weekly report. Everything lands in the approval queue; nothing is published from here.
// Vercel Cron calls this with "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!agentsConfigured()) return Response.json({ skipped: 'OPENAI_API_KEY or OPENAI_MODEL is not set' })

  try {
    // Two listings a run keeps this inside the time limit; the queue catches up day by day.
    const ids = await listingsNeedingDrafts(2)
    const jobs: Promise<string>[] = ids.map((id) => runPromoter(id))
    const sunday = new Date().getUTCDay() === 0
    if (sunday) jobs.push(runAnalyst())
    const results = await Promise.allSettled(jobs)
    const failed = results.filter((r) => r.status === 'rejected')
    for (const f of failed) console.error('Marketing agent job failed', (f as PromiseRejectedResult).reason)
    return Response.json({ drafted: results.length - failed.length, failed: failed.length, report: sunday })
  } catch (e) {
    console.error('Marketing agents cron failed', e)
    return Response.json({ error: 'Run failed' }, { status: 500 })
  }
}
