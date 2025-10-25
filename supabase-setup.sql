-- Supabase Database Setup Script for PE Analyst Hackathon Demo
-- Run this in your Supabase SQL editor to create the workspaces table

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing table if it exists (for clean setup)
DROP TABLE IF EXISTS public.workspaces CASCADE;

-- Create workspaces table with JSONB fields for companies and chat
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  industry TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  sourced_companies JSONB NOT NULL DEFAULT '[]'::jsonb,
  sourced_chat JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS workspaces_name_idx ON public.workspaces(name);
CREATE INDEX IF NOT EXISTS workspaces_industry_idx ON public.workspaces(industry);
CREATE INDEX IF NOT EXISTS workspaces_created_at_idx ON public.workspaces(created_at DESC);
CREATE INDEX IF NOT EXISTS workspaces_sourced_companies_idx ON public.workspaces USING GIN(sourced_companies);
CREATE INDEX IF NOT EXISTS workspaces_sourced_chat_idx ON public.workspaces USING GIN(sourced_chat);

-- Disable RLS for hackathon demo (no authentication needed)
ALTER TABLE public.workspaces DISABLE ROW LEVEL SECURITY;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS set_workspaces_updated_at ON public.workspaces;
CREATE TRIGGER set_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enable realtime for workspaces table (optional - for live updates)
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspaces;

-- Insert demo workspaces with sample data
INSERT INTO public.workspaces (name, title, description, industry, meta, sourced_companies, sourced_chat)
VALUES 
  (
    'Healthcare Tech Pipeline',
    'Q4 2025 Healthcare Technology Opportunities',
    'Sourcing and evaluating high-growth healthcare technology startups with strong ARR metrics and Series A/B potential',
    'Healthcare Technology',
    '{"target_check_size": "5-10M", "focus_areas": ["Digital Health", "MedTech", "Healthcare AI"]}'::jsonb,
    '[
      {
        "id": "cmp_001",
        "name": "MedTech Solutions",
        "domain": "medtechsolutions.com",
        "sector": "Healthcare",
        "stage": "Series A",
        "kpis": {"arr": 3500000, "growth_rate": 0.15, "burn_rate": 250000},
        "sources": [{"type": "exa", "url": "https://example.com/medtech"}],
        "metadata": {"employees": 45, "founded": "2021", "hq": "San Francisco, CA"},
        "last_refreshed_at": "2025-10-25T19:00:00Z"
      },
      {
        "id": "cmp_002",
        "name": "HealthAI Analytics",
        "domain": "healthai.io",
        "sector": "Healthcare",
        "stage": "Seed",
        "kpis": {"arr": 1200000, "growth_rate": 0.25, "burn_rate": 150000},
        "sources": [{"type": "exa", "url": "https://example.com/healthai"}],
        "metadata": {"employees": 18, "founded": "2023", "hq": "Austin, TX"},
        "last_refreshed_at": "2025-10-25T19:00:00Z"
      }
    ]'::jsonb,
    '[
      {
        "id": "msg_001",
        "role": "user",
        "content": "Find healthcare startups with >$1M ARR",
        "ts": "2025-10-25T18:00:00Z",
        "company_refs": []
      },
      {
        "id": "msg_002",
        "role": "assistant",
        "content": "Found 2 healthcare startups matching your criteria. MedTech Solutions has $3.5M ARR with 15% growth, and HealthAI Analytics shows $1.2M ARR with 25% growth.",
        "ts": "2025-10-25T18:01:00Z",
        "company_refs": ["cmp_001", "cmp_002"]
      }
    ]'::jsonb
  ),
  (
    'FinTech Growth Companies',
    'High-Growth FinTech Investment Opportunities',
    'Identifying and analyzing fintech companies with disruptive technology, strong growth metrics, and Series B/C potential',
    'Financial Technology',
    '{"target_check_size": "10-20M", "focus_areas": ["Payments", "Banking Infrastructure", "Crypto/DeFi", "InsurTech"]}'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb
  ),
  (
    'Enterprise SaaS',
    'B2B SaaS Platform Investments',
    'Evaluating enterprise SaaS companies with proven product-market fit, strong unit economics, and expansion potential',
    'Enterprise Software',
    '{"target_check_size": "15-30M", "focus_areas": ["AI/ML Platforms", "DevOps", "Security", "Data Infrastructure"]}'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb
  );

-- Verify the setup
SELECT 
  id,
  name,
  title,
  description,
  industry,
  jsonb_array_length(sourced_companies) as company_count,
  jsonb_array_length(sourced_chat) as message_count,
  created_at
FROM public.workspaces
ORDER BY created_at DESC;
