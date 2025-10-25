# ROADMAP.md

## Objective

Build a demo fintech web app for PE analysts to source companies via a chatbot, review expandable result cards, and add companies into a workspace for continued, chat-driven enrichment.

## Core User Flow

1. User enters a natural-language query in the global chatbot: e.g., “tech startup, $3M ARR, healthcare, Series A”.
2. Agent queries discovery APIs, returns candidate list.
3. Results render as TweakCN cards with collapsed summary; expand to view key financials.
4. User adds selected companies to a chosen workspace.
5. In a workspace, user selects a company and opens the workspace chatbot.
6. Workspace chatbot receives existing company context and answers follow-ups by calling external APIs, storing new facts in metadata.

## Non-Goals (hackathon scope)

– Authentication and multi-user tenancy
– Complex role/permission models
– Full financial modeling; stick to lightweight projections/ratios

## Tech Stack

– Next.js (App Router)
– shadcn-ui + TweakCN components
– Supabase (Postgres, RLS disabled)
– Exa (company/web discovery)
– Reducto (summarization/extraction)

## Schema

Single table `workspaces` with minimal fields.

```sql
create table workspaces (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  meta jsonb not null default '{}'::jsonb,
  sourced_companies jsonb not null default '[]'::jsonb,
  sourced_chat jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### Company object

```json
{
  "id": "cmp_123",
  "name": "Acme Health",
  "domain": "acmehealth.com",
  "sector": "Healthcare",
  "stage": "Series A",
  "kpis": {"arr": 3000000},
  "sources": [{"type": "exa", "url": "https://..."}],
  "metadata": {"employees": 42},
  "last_refreshed_at": "2025-10-25T19:00:00Z"
}
```

### Chat message

```json
{
  "id": "msg_001",
  "role": "user",
  "content": "Project next 6 months ARR",
  "ts": "2025-10-25T19:00:00Z",
  "company_refs": ["cmp_123"]
}
```

## API Routes

* `POST /api/search` → { companies: Company[] }
* `POST /api/workspaces/:id/add-company` → append to `sourced_companies`
* `GET /api/workspaces/:id` → return workspace JSON
* `POST /api/workspaces/:id/chat` → append to `sourced_chat`

## UI

* Global chatbot page with search results as expandable cards
* Workspace page with company list and single chatbot

## Build Plan (2.5h)

* T+0:00–0:20: Create Next.js app, Supabase client, seed one workspace
* T+0:20–0:50: Implement search route (stub/mock Exa)
* T+0:50–1:20: Implement workspace list + add-company
* T+1:20–1:50: Implement workspace chatbot (append messages)
* T+1:50–2:30: Wire Exa/Reducto minimally, polish UI, run demo

## Demo Script

1. Query: “tech startup, $3M ARR, healthcare”
2. Show result cards, expand, add companies
3. Open workspace, select company, ask projection question
4. Show enriched answer and persisted data
