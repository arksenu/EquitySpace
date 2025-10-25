'use client';

import React, { useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Search, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';

// Import shadcn/ui components
// These paths assume the default "@/components/ui" alias
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardDescription 
} from "@/components/ui/card";

// --- Supabase Function ---
// This is the requested function to fetch data from Supabase.
// It is not currently used by the component, which uses MOCK_DEALS instead.

/**
 * Fetches workspace data from the 'workspaces' table in Supabase.
 */
async function getWorkspaces() {
  // --- SUPABASE CLIENT SETUP ---
  // You MUST replace these with your actual Supabase URL and Anon Key
  // Do not hardcode sensitive keys in production. Use environment variables.
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL_HERE';
  const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY_HERE';

  if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE' || SUPABASE_ANON_KEY === 'YOUR_SUPABASE_ANON_KEY_HERE') {
    console.warn("Supabase client is not configured. 'getWorkspaces' will not function.");
    return { data: null, error: new Error('Supabase URL or Anon Key is not set.') };
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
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


// --- Mock Data ---
const MOCK_DEALS = [
  {
    id: 'deal-001',
    title: 'Project Apex',
    industry: 'FinTech',
    description: 'Growth equity investment in a next-generation payments processing platform.',
  },
  {
    id: 'deal-002',
    title: 'Quantum Health',
    industry: 'Healthcare',
    description: 'Series B funding for a digital health company specializing in AI-driven diagnostics.',
  },
  {
    id: 'deal-003',
    title: 'EcoVolt Solutions',
    industry: 'Renewable Energy',
    description: 'Acquisition of a leading manufacturer of utility-scale battery storage systems.',
  },
  {
    id: 'deal-004',
    title: 'BlueLine Logistics',
    industry: 'Logistics',
    description: 'Leveraged buyout of a regional cold-storage and transportation provider.',
  },
  {
    id: 'deal-005',
    title: 'AeroInnovate',
    industry: 'Aerospace',
    description: 'Seed round for a startup developing autonomous drone technology for agriculture.',
  },
  {
    id: 'deal-006',
    title: 'SaaSGrid',
    industry: 'Enterprise SaaS',
    description: 'Majority stake in a B2B software company for cloud infrastructure management.',
  },
];


// --- Main Page Component ---

export default function DealWorkspacePage() {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter deals based on search term (title or industry)
  const filteredDeals = useMemo(() => {
    const lowerCaseSearch = searchTerm.toLowerCase().trim();
    if (!lowerCaseSearch) {
      return MOCK_DEALS;
    }

    return MOCK_DEALS.filter(
      (deal) =>
        deal.title.toLowerCase().includes(lowerCaseSearch) ||
        deal.industry.toLowerCase().includes(lowerCaseSearch)
    );
  }, [searchTerm]);

  const router = useRouter();

  return (
    <div className="min-h-screen w-full bg-background p-4 sm:p-8 md:p-12">
      <div className="max-w-7xl mx-auto">
        
        {/* Header: Title, Search, and Create Button */}
        <header className="flex flex-col md:flex-row justify-between items-center mb-10 md:mb-16 gap-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Deal Workspaces
          </h1>
          
          <div className="flex w-full md:w-auto items-center gap-4">
            {/* Search Bar */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search title or industry..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Create Button */}
            <Button className="flex-shrink-0" onClick={() => {
              router.push('/deal-workspaces/create');
            }}>
              <Plus className="mr-2 h-4 w-4" />
              Create Workspace
            </Button>
          </div>
        </header>

        {/* Deals Grid */}
        <main>
          {filteredDeals.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDeals.map((deal) => (
                // Using the shadcn/ui Card components
                <Card key={deal.id} className="rounded-2xl hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start gap-4">
                      <CardTitle>{deal.title}</CardTitle>
                      {/* Using the shadcn/ui Badge component */}
                      <Badge variant="outline" className="flex-shrink-0">{deal.industry}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{deal.description}</CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            // Empty state when search yields no results
            <div className="text-center py-20">
              <h3 className="text-lg font-medium text-foreground">No Deals Found</h3>
              <p className="text-muted-foreground mt-2">
                Your search for "{searchTerm}" did not match any deals.
              F              </p>
            </div>
          )}
        </main>
        
      </div>
    </div>
  );
}

