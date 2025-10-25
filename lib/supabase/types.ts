/**
 * TypeScript definitions for your Supabase database.
 * 
 * You can generate these types automatically from your Supabase project:
 * 1. Install the Supabase CLI: npm install -g supabase
 * 2. Login to Supabase: npx supabase login
 * 3. Generate types: npx supabase gen types typescript --project-id your-project-id > lib/supabase/types.ts
 * 
 * Or use the online generator:
 * https://supabase.com/dashboard/project/_/api/default
 */

// Example type definitions - replace these with your actual database schema
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          email: string | null
          full_name: string | null
          avatar_url: string | null
          username: string | null
        }
        Insert: {
          id: string
          created_at?: string
          updated_at?: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          username?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          username?: string | null
        }
      }
      // Add more tables here as needed
      posts: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          title: string
          content: string | null
          published: boolean
          author_id: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          title: string
          content?: string | null
          published?: boolean
          author_id?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          title?: string
          content?: string | null
          published?: boolean
          author_id?: string | null
        }
      }
    }
    Views: {
      // Add views here
    }
    Functions: {
      // Add functions here
    }
    Enums: {
      // Add enums here
    }
  }
}
