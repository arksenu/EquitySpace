'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Search, Plus } from 'lucide-react';
import Loading from '@/components/loading/loading'
import { useRouter } from 'next/navigation'

// --- Type Definition ---
// Based on your provided schema
type Workspace = {
  id: string;
  name: string;
  title: string;
  description: string | null;
  industry: string | null;
  meta: any; // JSONB
  sourced_companies: any; // JSONB
  sourced_chat: any; // JSONB
  created_at: string;
  updated_at: string;
};

// --- Supabase Client Setup ---
// Initialize the client once at the module level
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let supabase: any | null = null; // Use 'any' as SupabaseClient type isn't imported
let supabaseError: string | null = null;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  supabaseError = 'Supabase URL or Anon Key is not set in environment variables.';
  console.warn(supabaseError);
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/**
 * Fetches workspace data from the 'workspaces' table in Supabase.
 */
async function getWorkspaces() {
  if (supabaseError || !supabase) {
    return { data: null, error: new Error(supabaseError || 'Supabase client not initialized.') };
  }
  
  try {
    const { data, error } = await supabase
      .from('workspaces')
      .select('*');

    if (error) {
      throw error;
    }

    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching workspaces:', error.message);
    return { data: null, error };
  }
}

// --- Inline Loading Component ---
// Replaces the imported '@/components/loading/loading'
const InlineLoading = () => (
  
  <Loading />
);

// --- Main Page Component ---

export default function DealWorkspacePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Removed: const router = useRouter();
  // 'next/navigation' is not available in this environment.

  // --- Data Fetching Effect ---
  useEffect(() => {
    async function fetchWorkspaces() {
      if (supabaseError) {
        setError(supabaseError);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const { data, error } = await getWorkspaces();
      if (error) {
        setError(error.message);
      } else if (data) {
        setWorkspaces(data);
      }
      setIsLoading(false);
    }
    fetchWorkspaces();
  }, []); // Empty dependency array means this runs once on mount

  // --- Filter Logic ---
  const filteredDeals = useMemo(() => {
    const lowerCaseSearch = searchTerm.toLowerCase().trim();
    if (!lowerCaseSearch) {
      return workspaces;
    }
    return workspaces.filter(
      (deal) =>
        (deal.title && deal.title.toLowerCase().includes(lowerCaseSearch)) ||
        (deal.industry && deal.industry.toLowerCase().includes(lowerCaseSearch))
    );
  }, [searchTerm, workspaces]);


  // --- Render Loading State ---
  if (isLoading) {
    return <InlineLoading />;
  }

  // --- Render Error State ---
  // Replaced shadcn/ui Card with standard HTML and Tailwind
  if (error) {
    return (
      <div className="min-h-screen w-full bg-background p-4 sm:p-8 md:p-12 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-card text-card-foreground border shadow-lg">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-destructive">Error</h2>
          </div>
          <div className="p-6 pt-0">
            <p>Failed to load workspaces:</p>
            <div className="mt-2 font-mono text-sm text-red-800 bg-red-100 p-3 rounded-lg">
              {error}
            </div>
            <p className="mt-4 text-muted-foreground text-sm">
              Please check your console and ensure your Supabase connection details are correct.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- Render Main Page ---
  // Replaced shadcn/ui components with standard HTML and Tailwind
  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 sm:p-8 md:p-12">
      <div className="max-w-7xl mx-auto">
        
        <header className="flex flex-col md:flex-row justify-between items-center mb-10 md:mb-16 gap-6">
          <h1 className="text-3xl font-light tracking-tight">
            Deal Workspaces
          </h1>
          
          <div className="flex w-full md:w-auto items-center gap-4">
            {/* Search Bar */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search title or industry..."
                className="pl-9 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Create Button */}
            <button
              className="inline-flex items-center justify-center rounded-md text-sm font-light ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 flex-shrink-0"
              // onClick logic removed as router is not available
              onClick={() => router.push('/deal-workspaces/create')}
              disabled // Disable button as routing is not available
              title="Routing is disabled in this environment"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Workspace
            </button>
          </div>
        </header>

        {/* Deals Grid */}
        <main>
          {filteredDeals.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDeals.map((deal) => (
                <div key={deal.id} className="rounded-2xl border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
                  <div className="p-6">
                    <div className="flex justify-between items-start gap-4">
                      <h2 className="text-lg font-light">{deal.title}</h2>
                      <span className="flex-shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-light transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                        {deal.industry || 'N/A'}
                      </span>
                    </div>
                  </div>
                  <div className="p-6 pt-0">
                    <p className="text-sm text-muted-foreground">
                      {deal.description || 'No description provided.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Empty state
            <div className="text-center py-20">
              <h3 className="text-lg font-medium">
                {workspaces.length === 0 ? "No Workspaces Found" : "No Deals Found"}
              </h3>
              <p className="text-muted-foreground mt-2">
                {workspaces.length === 0
                  ? "There are no workspaces in your database."
                  : `Your search for "${searchTerm}" did not match any deals.`}
              </p>
            </div>
          )}
        </main>
        
      </div>
    </div>
  );
}

