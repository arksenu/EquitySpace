"use client";

import React, { useState } from 'react';
// Removed: import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { 
  PackageSearch, // Icon for "Source"
  Archive,       // Icon for "Existing"
  ArrowLeft,
  Loader2        // Spinner for loading
} from 'lucide-react';

// Import shadcn/ui components
// These paths assume the default "@/components/ui" alias
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent 
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// --- Constants ---
const INDUSTRIES = [
  "FinTech",
  "Healthcare",
  "Renewable Energy",
  "Logistics",
  "Aerospace",
  "Enterprise SaaS",
  "Consumer Tech",
  "Real Estate",
  "Manufacturing",
];

// --- Supabase Client Setup ---
// You MUST replace these with your actual Supabase URL and Anon Key
// Do not hardcode sensitive keys in production. Use environment variables.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL_HERE';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY_HERE';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Main Page Component ---

export default function CreateWorkspacePage() {
  // Removed: const router = useRouter();
  const [step, setStep] = useState(1);
  const [workspaceData, setWorkspaceData] = useState({
    type: '',
    title: '',
    description: '',
    industry: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Handles selecting the workspace type and moving to step 2
   */
  const handleTypeSelect = (type: string) => {
    setWorkspaceData(prev => ({ ...prev, type: type }));
    setStep(2);
  };

  /**
   * Handles form input changes
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setWorkspaceData(prev => ({ ...prev, [name]: value }));
  };

  /**
   * Handles the Select component's change
   */
  const handleIndustryChange = (value: string) => {
    setWorkspaceData(prev => ({ ...prev, industry: value }));
  };

  /**
   * Handles the final form submission
   */
  const handleSubmit = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // 1. Generate new UUID
    const newUuid = crypto.randomUUID();

    // 2. Final JSON data
    const finalData = {
      id: newUuid, // Assuming 'id' is the UUID column
      title: workspaceData.title,
      description: workspaceData.description,
      industry: workspaceData.industry,
      type: workspaceData.type, // From step 1
      created_at: new Date().toISOString(),
    };

    // 3. Print JSON to console
    console.log("Submitting Workspace Data:", JSON.stringify(finalData, null, 2));

    try {
      if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE' || SUPABASE_ANON_KEY === 'YOUR_SUPABASE_ANON_KEY_HERE') {
        throw new Error("Supabase client is not configured. Cannot submit.");
      }
      
      // 4. Submit to Supabase
      const { data, error: supabaseError } = await supabase
        .from('workspaces') // Your table name
        .insert([finalData])
        .select();

      if (supabaseError) {
        throw supabaseError;
      }

      // 5. Redirect on success
      // Use window.location for redirect to avoid Next.js router dependency in this environment
      window.location.href = `/deal-workspaces/${newUuid}`;

    } catch (err: any) {
      console.error('Submission error:', err.message);
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background p-4 sm:p-8 md:p-12">
      <div className={`${step === 1 ? 'max-w-4xl' : 'max-w-2xl'} mx-auto transition-all duration-300`}>
        
        {/* Step 1: Select Type */}
        {step === 1 && (
          <div className="text-center mt-64">
            <h1 className="text-6xl font-light tracking-tight text-foreground mb-4">
              Create a New Workspace
            </h1>
            <p className="text-muted-foreground mb-12 text-lg">
              Start by choosing the type of target you are sourcing.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Card 
                className="cursor-pointer hover:border-primary transition-all rounded-2xl"
                onClick={() => handleTypeSelect('source_target')}
              >
                <CardHeader className="items-center text-center">
                  <PackageSearch className="w-12 h-12 mb-4 text-primary items-center justify-center mx-auto" />
                  <CardTitle className="text-xl">Source Target</CardTitle>
                  <CardDescription className="pt-2">
                    Create a new workspace for a proprietary or sourced deal.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card 
                className="cursor-pointer hover:border-primary transition-all rounded-2xl"
                onClick={() => handleTypeSelect('existing_target')}
              >
                <CardHeader className="items-center text-center">
                  <Archive className="w-12 h-12 mb-4 text-primary mx-auto" />
                  <CardTitle className="text-xl">Existing Target</CardTitle>
                  <CardDescription className="pt-2">
                    Use an existing company or target from your database.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        )}

        {/* Step 2: Fill Details */}
        {step === 2 && (
          <Card className="w-full rounded-2xl">
            <CardHeader>
              <Button 
                variant="outline" 
                size="sm" 
                className="mb-4 w-fit"
                onClick={() => setStep(1)}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <CardTitle>Workspace Details</CardTitle>
              <CardDescription>
                Provide the core details for this new deal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e: React.FormEvent<HTMLFormElement>) => handleSubmit(e as any)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Title (e.g., Project Apex)</Label>
                  <Input 
                    id="title"
                    name="title"
                    value={workspaceData.title}
                    onChange={handleChange}
                    placeholder="Project Apex"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={workspaceData.description}
                    onChange={handleChange as any}
                    placeholder="A brief summary of the deal..."
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Select 
                    onValueChange={handleIndustryChange} 
                    value={workspaceData.industry}
                    required
                  >
                    <SelectTrigger id="industry">
                      <SelectValue placeholder="Select an industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRIES.map(industry => (
                        <SelectItem key={industry} value={industry}>
                          {industry}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  {isLoading ? 'Creating...' : 'Create Workspace'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

