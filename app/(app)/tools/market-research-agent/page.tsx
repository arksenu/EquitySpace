'use client';

import React, { useState } from 'react';
import { ArrowLeft, TrendingUp, Search, Send, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MarketResearchPage() {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setIsProcessing(true);
    // Simulate API call to Stack AI
    setTimeout(() => {
      setResults(`Research results for: "${inputText}"\n\nThis would connect to Stack AI's Market Research Agent API to provide detailed financial and market insights.`);
      setIsProcessing(false);
    }, 2000);
  };

  const exampleQueries = [
    'AAPL stock performance analysis',
    'SPY ETF market outlook',
    'Tesla quarterly earnings impact',
    'Cryptocurrency market trends 2024',
  ];

  const handleExampleClick = (example: string) => {
    setInputText(example);
  };

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/tools')}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:bg-accent hover:text-accent-foreground h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-medium">Stock/ETF/Instrument Query</h1>
                <p className="text-sm text-muted-foreground">in-0</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Description */}
        <div className="mb-8">
          <h2 className="text-lg font-medium mb-2">Description</h2>
          <p className="text-muted-foreground">
            Enter a stock ticker, ETF symbol, or market instrument name to research.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="space-y-4">
            <div>
              <label htmlFor="input" className="text-sm font-medium block mb-2">
                Input text
              </label>
              <div className="relative">
                <textarea
                  id="input"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Enter a stock ticker, ETF symbol, or describe what you want to research..."
                  className="w-full min-h-[200px] p-4 rounded-lg border border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
                  disabled={isProcessing}
                />
                <div className="absolute bottom-4 right-4">
                  <button
                    type="submit"
                    disabled={!inputText.trim() || isProcessing}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:pointer-events-none h-10 w-10"
                  >
                    {isProcessing ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-background border-t-transparent"></div>
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Character Count */}
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <span>{inputText.length} characters</span>
              {inputText.length > 400 && (
                <span className="text-warning">Consider keeping queries under 400 characters for best results</span>
              )}
            </div>
          </div>
        </form>

        {/* Example Queries */}
        <div className="mb-8">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Example Queries
          </h3>
          <div className="flex flex-wrap gap-2">
            {exampleQueries.map((example, index) => (
              <button
                key={index}
                onClick={() => handleExampleClick(example)}
                className="inline-flex items-center rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Results Section */}
        {results && (
          <div className="mt-8 p-6 rounded-lg border bg-card">
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Research Results</h3>
            </div>
            <div className="prose dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap text-sm">{results}</pre>
            </div>
          </div>
        )}

        {/* Info Section */}
        <div className="mt-8 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900">
          <div className="flex gap-3">
            <div className="shrink-0">
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-sm text-blue-900 dark:text-blue-100">
              <p className="font-medium mb-1">About Market Research Agent</p>
              <p className="text-blue-800 dark:text-blue-200">
                This tool uses Stack AI's Market Research Agent to provide comprehensive financial analysis.
                It can analyze stock performance, ETF trends, market indicators, and provide insights based on
                real-time data from multiple financial sources.
              </p>
            </div>
          </div>
        </div>

        {/* API Integration Info */}
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            Powered by{' '}
            <a
              href="https://www.stack-ai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Stack AI
            </a>
            {' '}Market Research API
          </p>
        </div>
      </div>
    </div>
  );
}
