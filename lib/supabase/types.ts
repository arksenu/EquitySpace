/**
 * TypeScript definitions for PE Analyst Hackathon Demo
 * Supabase database schema for workspaces with sourced companies and chat
 */

// Database schema types
export type Database = {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string
          name: string
          title: string
          description: string | null
          industry: string | null
          meta: WorkspaceMeta
          sourced_companies: Company[]
          sourced_chat: ChatMessage[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          title: string
          description?: string | null
          industry?: string | null
          meta?: WorkspaceMeta
          sourced_companies?: Company[]
          sourced_chat?: ChatMessage[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          title?: string
          description?: string | null
          industry?: string | null
          meta?: WorkspaceMeta
          sourced_companies?: Company[]
          sourced_chat?: ChatMessage[]
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}

// Workspace metadata - now contains additional optional fields
export interface WorkspaceMeta {
  target_check_size?: string
  focus_areas?: string[]
  [key: string]: any
}

// Company object structure
export interface Company {
  id: string
  name: string
  domain: string
  sector: string
  stage: string
  kpis: {
    arr?: number
    growth_rate?: number
    burn_rate?: number
    [key: string]: any
  }
  sources: Array<{
    type: string
    url: string
    [key: string]: any
  }>
  metadata: {
    employees?: number
    founded?: string
    hq?: string
    [key: string]: any
  }
  last_refreshed_at: string
}

// Chat message structure
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  ts: string
  company_refs: string[]
  metadata?: Record<string, any>
}

// Type aliases for convenience
export type Workspace = Database['public']['Tables']['workspaces']['Row']
export type WorkspaceInsert = Database['public']['Tables']['workspaces']['Insert']
export type WorkspaceUpdate = Database['public']['Tables']['workspaces']['Update']
