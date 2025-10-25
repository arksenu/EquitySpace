'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import DueDiligencePage from '../advanced-due-diligence/page';
import MarketResearchPage from '../market-research-agent/page';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ToolPage() {
  const params = useParams();
  const router = useRouter();
  const toolId = params?.id as string;

  const renderToolContent = () => {
    switch (toolId) {
      case 'advanced-due-diligence':
        return <DueDiligencePage />;
      case 'market-research-agent':
        return <MarketResearchPage />;
      default:
        return (
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <h1 className="text-2xl font-medium mb-4">Tool Not Found</h1>
              <p className="text-muted-foreground mb-6">The tool "{toolId}" does not exist.</p>
              <button
                onClick={() => router.push('/tools')}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Tools
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen w-full">
      {renderToolContent()}
    </div>
  );
}
