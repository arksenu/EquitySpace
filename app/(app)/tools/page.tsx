'use client';

import React, { useState, useMemo } from 'react';
import { Search, FileText, TrendingUp, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';

// --- Type Definitions ---
type Tool = {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  category: string;
};

// --- Mock Tools Data ---
const initialTools: Tool[] = [
  {
    id: 'advanced-due-diligence',
    name: 'Advanced Due Diligence',
    title: 'Advanced Due Diligence',
    description: 'Execute advanced due diligence over financial documents and write to Excel',
    icon: <FileText className="h-6 w-6" />,
    category: 'Analysis',
  },
  {
    id: 'market-research-agent',
    name: 'Market Research Agent',
    title: 'Market Research Agent',
    description: 'Assistant for financial and market research',
    icon: <TrendingUp className="h-6 w-6" />,
    category: 'Research',
  },
];

// --- Main Page Component ---
export default function ToolsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [tools] = useState<Tool[]>(initialTools);
  const router = useRouter();

  // --- Filter Logic ---
  const filteredTools = useMemo(() => {
    const lowerCaseSearch = searchTerm.toLowerCase().trim();
    if (!lowerCaseSearch) {
      return tools;
    }
    return tools.filter(
      (tool) =>
        tool.title.toLowerCase().includes(lowerCaseSearch) ||
        tool.description.toLowerCase().includes(lowerCaseSearch) ||
        tool.category.toLowerCase().includes(lowerCaseSearch)
    );
  }, [searchTerm, tools]);

  // --- Navigate to Tool ---
  const navigateToTool = (toolId: string) => {
    router.push(`/tools/${toolId}`);
  };

  // --- Render Main Page ---
  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 sm:p-8 md:p-12">
      <div className="max-w-7xl mx-auto">

        <header className="flex flex-col md:flex-row justify-between items-center mb-10 md:mb-16 gap-6">
          <div>
            <h1 className="text-3xl font-light tracking-tight">
              Stack AI Tools
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage and configure your AI-powered tools
            </p>
          </div>

          <div className="flex w-full md:w-auto items-center gap-4">
            {/* Search Bar */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search tools..."
                className="pl-9 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Settings Button */}
            <button
              className="inline-flex items-center justify-center rounded-md text-sm font-light ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 shrink-0"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Tools Grid */}
        <main>
          {filteredTools.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  className="rounded-2xl border bg-card text-card-foreground shadow-sm hover:shadow-md cursor-pointer transition-all duration-200"
                  onClick={() => navigateToTool(tool.id)}
                >
                  <div className="p-6">
                    <div className="flex items-start gap-3 mb-4">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        {tool.icon}
                      </div>
                      <div className="flex-1">
                        <h2 className="text-lg font-medium">{tool.title}</h2>
                        <span className="text-xs text-muted-foreground">
                          {tool.category}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {tool.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Empty state
            <div className="text-center py-20">
              <h3 className="text-lg font-medium">
                No Tools Found
              </h3>
              <p className="text-muted-foreground mt-2">
                {`Your search for "${searchTerm}" did not match any tools.`}
              </p>
            </div>
          )}
        </main>

      </div>
    </div>
  );
}
