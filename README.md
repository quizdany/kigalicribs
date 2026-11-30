# TuraKGL

Homes for rent in Kigali, directly from property owners. Next.js 15 (App Router), Tailwind 4 and Supabase.

## Run locally

```bash
npm install
npm run dev
```

Create `.env.local` first:

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Everything |
| `SUPABASE_SERVICE_ROLE_KEY` | Viewing requests, owner inbox, admin queues, listing expiry, the assistant's knowledge search |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap and link previews (defaults to the Vercel URL) |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | The AI conversation on `/assistant` and the marketing agents (optional: `OPENAI_EMBEDDING_MODEL`) |
| `CRON_SECRET` | Scheduled jobs: listing expiry and the daily marketing agents run |
| MoMo / Airtel keys | Payments, see `docs/setup/PAYMENT_SETUP.md` |

## Database

SQL lives in `supabase/`. For a new project run `SETUP_DATABASE.sql`, then the `supabase-*.sql` files. `supabase-agent-requests.sql` is required for viewing requests, reports and support messages, `supabase-knowledge-rag.sql` for the assistant's knowledge search, and `supabase-marketing-agents.sql` for the marketing drafts queue.

In Supabase, under Authentication → URL Configuration, set the Site URL to your production domain and add your preview and localhost URLs to Redirect URLs.

## AI assistant (RAG)

The assistant on `/assistant` uses two tools:

- `search_properties` – live listings from Supabase
- `search_knowledge` – RAG over the help, terms and privacy pages, with cited sources

Retrieval combines pgvector and BM25 (reciprocal rank fusion) and falls back to BM25 if the vector store is unavailable. Details in [docs/RAG.md](docs/RAG.md).

Setup:

1. Run `supabase/supabase-knowledge-rag.sql` in Supabase.
2. Set `OPENAI_API_KEY`, `OPENAI_MODEL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (optional: `OPENAI_EMBEDDING_MODEL`).
3. `npm run knowledge:ingest` – re-run after editing `src/lib/knowledge/sources.ts`.
4. `npm run knowledge:eval` to check retrieval, `npm test` for tests.

## Layout

- `src/app` pages and API routes
- `src/components` shared UI (header, footer, listing card, page shell, contact and payment flows)
- `src/lib` Supabase clients, payments, marketplace rules and the assistant's knowledge base
- `supabase` SQL scripts
- `docs/setup` older setup notes

## Marketing agents

Two agents write drafts into an approval queue at `/admin/marketing` (admins only). Nothing is published automatically.

- **Listing Promoter** turns an available listing into captions (Kinyarwanda and English), a WhatsApp Status line, a video shot list and hashtags.
- **Growth Analyst** reads the week's listings, viewing requests, contact unlocks and payments and writes a one-page report.

`vercel.json` runs them every day at 05:00 UTC: up to two new listings a day, and the report on Sundays. The code is in `src/lib/marketing-agents.ts`.
