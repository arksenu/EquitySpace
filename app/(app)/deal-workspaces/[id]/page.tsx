'use client';

import { useEffect, useState, use } from 'react';
import { useRouter, notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

interface PageProps {
  params: Promise<{ id: string }>;
}

interface Workspace {
  id: string;
  title: string;
  industry: string;
  description: string;
  created_at: string;
  sourced_companies: any[];
  sourced_chat: any[];
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default function WorkspacePage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWorkspace = async () => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !data) {
        notFound();
        return;
      }

      if (data.sourced_chat.length > 0) {
        router.push(`/deal-workspaces/${id}/source`);
        return;
      }

      setWorkspace(data);
      setIsLoading(false);
    };

    fetchWorkspace();
  }, [id, router]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Skeleton className="h-40 w-80 rounded-lg" />
      </div>
    );
  }

  if (!workspace) return null;

  return (
    <div className="flex justify-center items-center min-h-screen p-6 bg-background">
      <Card className="w-full max-w-lg border-none shadow-sm">
        <CardHeader>
          <CardTitle className="text-3xl font-semibold">{workspace.title}</CardTitle>
          <CardDescription className="text-muted-foreground capitalize">
            {workspace.industry}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <p className="text-base leading-relaxed">{workspace.description}</p>

          <Separator />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Created</span>
            <span>{new Date(workspace.created_at).toLocaleDateString()}</span>
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Companies Sourced</span>
            <span className="font-medium text-foreground">
              {workspace.sourced_companies.length}
            </span>
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Chat Messages</span>
            <span className="font-medium text-foreground">
              {workspace.sourced_chat.length}
            </span>
          </div>

          <Separator />

          <div className="flex gap-4 pt-4">
            <Button
              className="flex-1"
              onClick={() => router.push('/lbo-assistant')}
            >
              LBO Agent
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() =>
                router.push(`/deal-workspaces/${workspace.id}/source`)
              }
            >
              Sourcing Agent
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
