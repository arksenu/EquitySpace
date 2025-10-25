# PE Analyst Chatbot - Hackathon Setup

## Quick Setup (5 minutes)

### 1. Set up Supabase Database

1. Go to [app.supabase.com](https://app.supabase.com) and create a new project
2. Once created, go to **SQL Editor** in the left sidebar
3. Copy the entire contents of `supabase-setup.sql` and run it
4. This creates:
   - `workspaces` table with JSONB fields for companies and chat
   - Demo data with 3 workspaces (Healthcare, FinTech, SaaS)
   - Indexes for performance

### 2. Configure Environment Variables

1. In your Supabase project, go to **Settings → API**
2. Copy your credentials and create `.env.local`:

```bash
# Copy these values from Supabase Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://[YOUR-PROJECT].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Add your API keys for external services
EXA_API_KEY=your-exa-api-key-here
REDUCTO_API_KEY=your-reducto-api-key-here
```

### 3. Install & Run

```bash
# Install dependencies (if not already done)
npm install

# Run the development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Database Schema

The app uses a single `workspaces` table:

```sql
workspaces {
  id: uuid (primary key)
  name: text
  title: text (display title)
  description: text (detailed description)
  industry: text (industry focus)
  meta: jsonb (additional metadata)
  sourced_companies: jsonb (array of Company objects)
  sourced_chat: jsonb (array of ChatMessage objects)
  created_at: timestamptz
  updated_at: timestamptz
}
```

### Company Object Structure
```json
{
  "id": "cmp_123",
  "name": "Acme Health",
  "domain": "acmehealth.com",
  "sector": "Healthcare",
  "stage": "Series A",
  "kpis": {"arr": 3000000, "growth_rate": 0.15},
  "sources": [{"type": "exa", "url": "https://..."}],
  "metadata": {"employees": 42, "founded": "2021"},
  "last_refreshed_at": "2025-10-25T19:00:00Z"
}
```

### Chat Message Structure
```json
{
  "id": "msg_001",
  "role": "user",
  "content": "Find tech startups with >$3M ARR",
  "ts": "2025-10-25T19:00:00Z",
  "company_refs": ["cmp_123"]
}
```

## API Endpoints (to implement)

- `POST /api/search` - Search for companies via Exa
- `POST /api/workspaces/:id/add-company` - Add company to workspace
- `GET /api/workspaces/:id` - Get workspace with companies/chat
- `POST /api/workspaces/:id/chat` - Add message to workspace chat

## Tech Stack

- **Frontend**: Next.js 16 with App Router
- **UI**: shadcn-ui / TweakCN components
- **Database**: Supabase (Postgres with JSONB)
- **APIs**: Exa (company discovery), Reducto (summarization)

## Demo Data

The setup script creates 3 demo workspaces:

1. **Healthcare Tech Pipeline**
   - Title: Q4 2025 Healthcare Technology Opportunities
   - Industry: Healthcare Technology  
   - Contains 2 sample companies (MedTech Solutions, HealthAI Analytics)
   - Includes sample chat history

2. **FinTech Growth Companies**
   - Title: High-Growth FinTech Investment Opportunities
   - Industry: Financial Technology
   - Empty workspace ready for company sourcing

3. **Enterprise SaaS**
   - Title: B2B SaaS Platform Investments
   - Industry: Enterprise Software
   - Empty workspace ready for company sourcing

## Notes

- No authentication required (hackathon demo)
- RLS is disabled for simplicity
- All data stored in JSONB fields for flexibility
- Real-time subscriptions enabled on workspaces table
