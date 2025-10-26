'use client';

import React, { useState } from 'react';
import { ArrowLeft, TrendingUp, Search, Send, Sparkles, AlertCircle, CheckCircle, Loader2, Copy, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MarketResearchPage() {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const [copySuccess, setCopySuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setIsProcessing(true);
    setError('');
    setResults(null);

    try {
      const response = await fetch('/api/tools/market-research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: inputText.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      if (data.success && data.result) {
        setResults(data.result);
      } else {
        throw new Error('No results returned from the API');
      }
    } catch (error: any) {
      console.error('Market research error:', error);
      setError(error.message || 'An error occurred while processing your request');
    } finally {
      setIsProcessing(false);
    }
  };

  const exampleQueries = [
    'AAPL',
    'TSLA',
    'SPY',
    'NVDA',
  ];

  const handleExampleClick = (example: string) => {
    setInputText(example);
  };

  const copyToClipboard = async () => {
    if (!results) return;

    try {
      const textToCopy = typeof results === 'string' ? results : JSON.stringify(results, null, 2);
      await navigator.clipboard.writeText(textToCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const downloadResults = () => {
    if (!results) return;

    const textToDownload = typeof results === 'string' ? results : JSON.stringify(results, null, 2);
    const blob = new Blob([textToDownload], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `market-research-${inputText.replace(/\s+/g, '-')}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Function to format markdown for display
  const formatMarkdown = (text: any) => {
    // Ensure we have a string to work with
    if (!text) return '';

    // Convert to string if it's not already
    let formatted = typeof text === 'string' ? text : String(text);

    // Safety check - if conversion failed or resulted in problematic values
    if (!formatted || formatted === 'undefined' || formatted === 'null') {
      return '<p class="text-muted-foreground">No content available</p>';
    }

    try {
      // Split into lines for processing
      const lines = formatted.split('\n');
      const processedLines: string[] = [];
      let inList = false;
      let listType: 'ul' | 'ol' | null = null;

      for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        const trimmedLine = line.trim();

        // Skip empty lines but add spacing
        if (trimmedLine === '') {
          // Close any open list
          if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
            inList = false;
            listType = null;
          }
          processedLines.push('<div class="h-4"></div>');
          continue;
        }

        // Handle headers - must be at start of line
        if (trimmedLine.startsWith('# ')) {
          if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
            inList = false;
            listType = null;
          }
          processedLines.push(`<h1 class="text-2xl font-bold mb-4 mt-6 text-foreground">${trimmedLine.substring(2)}</h1>`);
          continue;
        } else if (trimmedLine.startsWith('## ')) {
          if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
            inList = false;
            listType = null;
          }
          processedLines.push(`<h2 class="text-xl font-bold mb-3 mt-5 text-foreground">${trimmedLine.substring(3)}</h2>`);
          continue;
        } else if (trimmedLine.startsWith('### ')) {
          if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
            inList = false;
            listType = null;
          }
          processedLines.push(`<h3 class="text-lg font-semibold mb-2 mt-4 text-foreground">${trimmedLine.substring(4)}</h3>`);
          continue;
        }

        // Handle horizontal rules
        if (trimmedLine === '---' || trimmedLine === '***' || trimmedLine === '___') {
          if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
            inList = false;
            listType = null;
          }
          processedLines.push('<hr class="my-6 border-t border-border"/>');
          continue;
        }

        // Handle bullet points
        if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
          const content = trimmedLine.substring(2);
          if (!inList || listType !== 'ul') {
            if (inList && listType === 'ol') {
              processedLines.push('</ol>');
            }
            processedLines.push('<ul class="list-disc pl-6 space-y-2 my-3">');
            inList = true;
            listType = 'ul';
          }
          processedLines.push(`<li class="text-foreground">${processInlineMarkdown(content)}</li>`);
          continue;
        }

        // Handle numbered lists
        const numberedMatch = trimmedLine.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          const content = numberedMatch[2];
          if (!inList || listType !== 'ol') {
            if (inList && listType === 'ul') {
              processedLines.push('</ul>');
            }
            processedLines.push('<ol class="list-decimal pl-6 space-y-2 my-3">');
            inList = true;
            listType = 'ol';
          }
          processedLines.push(`<li class="text-foreground">${processInlineMarkdown(content)}</li>`);
          continue;
        }

        // Close any open list if this is a regular paragraph
        if (inList) {
          processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
          inList = false;
          listType = null;
        }

        // Handle blockquotes
        if (trimmedLine.startsWith('>')) {
          const content = trimmedLine.substring(1).trim();
          processedLines.push(`<blockquote class="border-l-4 border-primary/30 pl-4 py-1 my-3 text-muted-foreground italic">${processInlineMarkdown(content)}</blockquote>`);
          continue;
        }

        // Regular paragraph
        processedLines.push(`<p class="mb-3 text-foreground leading-relaxed">${processInlineMarkdown(trimmedLine)}</p>`);
      }

      // Close any remaining open list
      if (inList) {
        processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
      }

      return processedLines.join('\n');
    } catch (error) {
      console.error('Error formatting markdown:', error);
      // If formatting fails, return the original text in a safe way
      return `<pre class="whitespace-pre-wrap font-mono text-sm p-4 bg-muted/50 rounded-lg">${String(text)}</pre>`;
    }
  };

  // Helper function to process inline markdown (bold, italic, links, code)
  const processInlineMarkdown = (text: string): string => {
    let processed = text;

    // Escape HTML characters first
    processed = processed
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    // Handle inline code (backticks) - do this before other formatting
    processed = processed.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 bg-muted rounded text-sm font-mono">$1</code>');

    // Handle links [text](url)
    processed = processed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">$1</a>');

    // Handle bold text **text** or __text__
    processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>');
    processed = processed.replace(/__([^_]+)__/g, '<strong class="font-semibold">$1</strong>');

    // Handle italic text *text* or _text_ (careful not to match URLs)
    // Use a simpler pattern that's more widely supported
    processed = processed.replace(/(\s|^)\*([^*\n]+)\*(\s|$)/g, '$1<em class="italic">$2</em>$3');
    processed = processed.replace(/(\s|^)_([^_\n]+)_(\s|$)/g, '$1<em class="italic">$2</em>$3');

    // Handle strikethrough ~~text~~
    processed = processed.replace(/~~([^~]+)~~/g, '<del class="line-through">$1</del>');

    return processed;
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
            Enter a stock ticker symbol (e.g., AAPL, TSLA, NVDA) or ETF symbol (e.g., SPY, QQQ) to get comprehensive market research and analysis.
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
                  placeholder="Enter a stock ticker (e.g., AAPL, TSLA, SPY)..."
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

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 rounded-lg border bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  Error
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="mb-6 p-4 rounded-lg border bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
              <p className="text-sm text-blue-900 dark:text-blue-100">
                Analyzing {inputText}... This may take a moment.
              </p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {results && (
          <div className="mt-8">
            {/* Success Banner */}
            <div className="mb-4 p-4 rounded-lg border bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <p className="text-sm font-medium text-green-900 dark:text-green-100">
                    Market Research Complete
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:bg-accent hover:text-accent-foreground h-8 px-3"
                    title="Copy to clipboard"
                  >
                    {copySuccess ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-1" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    onClick={downloadResults}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:bg-accent hover:text-accent-foreground h-8 px-3"
                    title="Download as markdown"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Download
                  </button>
                </div>
              </div>
            </div>

            {/* Results Content */}
            <div className="p-6 rounded-lg border bg-card">
              <div className="flex items-center gap-2 mb-4">
                <Search className="h-5 w-5 text-primary" />
                <h3 className="font-medium text-lg">Research Results for {inputText}</h3>
              </div>

              {/* Markdown Content */}
              <div className="prose dark:prose-invert max-w-none">
                <div
                  className="markdown-content"
                  dangerouslySetInnerHTML={{ __html: formatMarkdown(results) }}
                />
              </div>

              <style jsx>{`
                .markdown-content {
                  font-size: 0.95rem;
                  line-height: 1.7;
                  color: inherit;
                }
                .markdown-content h1 {
                  border-bottom: 2px solid var(--border);
                  padding-bottom: 0.5rem;
                }
                .markdown-content h2 {
                  border-bottom: 1px solid var(--border);
                  padding-bottom: 0.3rem;
                }
                .markdown-content a {
                  word-break: break-word;
                }
                .markdown-content ul,
                .markdown-content ol {
                  margin: 1rem 0;
                }
                .markdown-content li {
                  margin: 0.5rem 0;
                }
                .markdown-content blockquote {
                  font-style: italic;
                  opacity: 0.9;
                }
                .markdown-content code {
                  font-size: 0.85em;
                }
                .markdown-content hr {
                  margin: 2rem 0;
                }
              `}</style>

              {/* Raw View Toggle */}
              <details className="mt-6 border-t pt-4">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors">
                  View raw markdown
                </summary>
                <pre className="mt-4 p-4 bg-muted/50 rounded-lg overflow-x-auto text-xs">
                  {typeof results === 'string' ? results : JSON.stringify(results, null, 2)}
                </pre>
              </details>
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

        {/* API Key Warning */}
        {!process.env.NEXT_PUBLIC_STACK_AI_API_KEY && (
          <div className="mt-8 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-amber-900 dark:text-amber-100 mb-1">
                  API Configuration Required
                </p>
                <p className="text-amber-800 dark:text-amber-200">
                  To use this tool, ensure your Stack AI API key is configured in your environment variables:
                </p>
                <code className="block mt-2 p-2 bg-amber-100 dark:bg-amber-900/30 rounded text-xs">
                  NEXT_PUBLIC_STACK_AI_API_KEY=your_api_key_here
                </code>
                <p className="text-amber-800 dark:text-amber-200 mt-2">
                  Add this to your <code className="font-mono">.env.local</code> file and restart the development server.
                </p>
              </div>
            </div>
          </div>
        )}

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
