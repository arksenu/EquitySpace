'use client';

import { createClient } from '@/lib/supabase/client';
import { notFound } from 'next/navigation';
import type { Workspace } from '@/lib/supabase/types';
import { useRouter } from 'next/navigation';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function WorkspacePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  

  // Fetch workspace data
  const { data: workspace, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', id)
    .single();


  if (error || !workspace) {
    notFound();
  }

  if (workspace.sourced_chat.length) {
    // router.push('/deal-workspaces/[id]/source');
  }


  return (
    <div className="min-h-screen w-full bg-background p-4 sm:p-8 md:p-12">
      <div className="max-w-6xl mx-auto">
        {/* Temporary placeholder UI - will be replaced by team member */}
        <div className="bg-card rounded-lg p-6 shadow-sm">
          <h1 className="text-3xl font-semibold mb-2">{workspace.title}</h1>
          <p className="text-muted-foreground mb-4">{workspace.industry}</p>
          <p className="text-lg mb-6">{workspace.description}</p>

          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Workspace ID</p>
              <p className="font-mono text-sm">{workspace.id}</p>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Created</p>
              <p className="text-sm">{new Date(workspace.created_at).toLocaleString()}</p>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Companies Sourced</p>
              <p className="text-2xl font-semibold">{workspace.sourced_companies.length}</p>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Chat Messages</p>
              <p className="text-2xl font-semibold">{workspace.sourced_chat.length}</p>
            </div>
          </div>

          <div className="mt-8 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              🚧 This workspace page is under development. Full functionality coming soon!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
