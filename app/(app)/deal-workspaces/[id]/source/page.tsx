'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles } from 'lucide-react';

// Types
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolInvocations?: ToolInvocation[];
}

interface ToolInvocation {
  toolName: string;
  args: any;
  result?: any;
  state: 'call' | 'result';
}

const AIAgent = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // API Keys - In production, these should come from environment variables
  const OPENAI_API_KEY = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
  const EXA_API_KEY = process.env.NEXT_PUBLIC_EXA_API_KEY;

  console.log(OPENAI_API_KEY, EXA_API_KEY);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Exa search function
  const searchCompany = async (companyName: string, query: string, count: number = 5) => {
    try {
      // Create webset
      const createResponse = await fetch('https://api.exa.ai/websets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': EXA_API_KEY,
        },
        body: JSON.stringify({
          search: {
            query: `${companyName} ${query}`,
            count: count,
          },
          enrichments: [
            {
              description: 'Extract key information about the company',
              format: 'string',
            },
            {
              description: 'Estimate the company founding year if available',
              format: 'number',
            },
          ],
        }),
      });

      if (!createResponse.ok) {
        throw new Error('Failed to create webset');
      }

      const websetData = await createResponse.json();
      const websetId = websetData.id;

      // Poll for completion
      let isComplete = false;
      let attempts = 0;
      const maxAttempts = 30;

      while (!isComplete && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const statusResponse = await fetch(`https://api.exa.ai/websets/${websetId}`, {
          headers: {
            'x-api-key': EXA_API_KEY,
          },
        });

        const statusData = await statusResponse.json();
        
        if (statusData.status === 'idle' || statusData.status === 'completed') {
          isComplete = true;
        }
        
        attempts++;
      }

      // Get items
      const itemsResponse = await fetch(`https://api.exa.ai/websets/${websetId}/items?limit=${count}`, {
        headers: {
          'x-api-key': EXA_API_KEY,
        },
      });

      const itemsData = await itemsResponse.json();

      return {
        websetId,
        items: itemsData.data?.map((item: any) => ({
          title: item.title,
          url: item.url,
          snippet: item.snippet || item.text,
          enrichments: item.enrichments,
        })) || [],
      };
    } catch (error) {
      console.error('Exa search error:', error);
      return { error: 'Failed to search company information', details: error };
    }
  };

  // OpenAI chat function
  const callOpenAI = async (conversationMessages: Message[], useTools: boolean = true) => {
    const tools = useTools ? [
      {
        type: 'function',
        function: {
          name: 'searchCompany',
          description: 'Search for information about a specific company using Exa. Use this when the user asks about company details, research, funding, or any company-specific information.',
          parameters: {
            type: 'object',
            properties: {
              companyName: {
                type: 'string',
                description: 'The name of the company to research',
              },
              query: {
                type: 'string',
                description: 'Specific query about the company (e.g., "funding rounds", "recent news", "leadership team")',
              },
              count: {
                type: 'number',
                description: 'Number of results to return',
                default: 5,
              },
            },
            required: ['companyName', 'query'],
          },
        },
      },
    ] : undefined;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are a helpful AI assistant with access to company research capabilities via Exa. 
            
When users ask about companies, use the searchCompany function to gather real-time information.
When having normal conversations, respond naturally and helpfully.

Always provide clear, concise, and well-structured responses. When presenting company research,
organize the information logically and cite your sources.`,
          },
          ...conversationMessages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
        ],
        tools,
        tool_choice: useTools ? 'auto' : undefined,
      }),
    });

    if (!response.ok) {
      throw new Error('OpenAI API call failed');
    }

    return await response.json();
  };

  const handleSubmit = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const allMessages = [...messages, userMessage];
      let response = await callOpenAI(allMessages);
      
      const assistantMessage = response.choices[0].message;
      const toolInvocations: ToolInvocation[] = [];

      // Handle tool calls
      if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
        for (const toolCall of assistantMessage.tool_calls) {
          if (toolCall.function.name === 'searchCompany') {
            const args = JSON.parse(toolCall.function.arguments);
            
            toolInvocations.push({
              toolName: 'searchCompany',
              args,
              state: 'call',
            });

            // Execute the tool
            const result = await searchCompany(args.companyName, args.query, args.count || 5);
            
            toolInvocations[toolInvocations.length - 1].result = result;
            toolInvocations[toolInvocations.length - 1].state = 'result';

            // Call OpenAI again with the tool result
            const followUpMessages = [
              ...allMessages,
              {
                role: 'assistant',
                content: assistantMessage.content || '',
                tool_calls: assistantMessage.tool_calls,
              },
              {
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify(result),
              },
            ];

            response = await callOpenAI(followUpMessages as Message[], false);
          }
        }
      }

      const finalMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.choices[0].message.content || 'No response generated.',
        toolInvocations: toolInvocations.length > 0 ? toolInvocations : undefined,
      };

      setMessages(prev => [...prev, finalMessage]);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please check your API keys and try again.',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#f5f5f3]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#d4d4d4] bg-white">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#ab6b3e]" />
          <span className="font-medium text-[#1f1f1f]">AI Agent</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full py-12 px-4">
              <Sparkles className="w-12 h-12 text-[#ab6b3e] mb-4 opacity-40" />
              <h2 className="text-2xl font-light text-[#1f1f1f] mb-2">How can I help you today?</h2>
              <p className="text-sm text-[#656565] text-center">
                Ask me anything or request company research using Exa
              </p>
            </div>
          )}
          
          {messages.map((message) => (
            <div
              key={message.id}
              className={`py-8 px-6 animate-in fade-in duration-500 ${
                message.role === 'assistant' ? 'bg-white border-b border-[#e8e8e8]' : ''
              }`}
            >
              <div className="max-w-3xl mx-auto">
                <div className="flex gap-4">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-md flex items-center justify-center font-medium text-sm ${
                    message.role === 'user' 
                      ? 'bg-[#5a5a5a] text-white' 
                      : 'bg-[#ab6b3e] text-white'
                  }`}>
                    {message.role === 'user' ? 'Y' : 'A'}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    {message.toolInvocations && message.toolInvocations.length > 0 && (
                      <div className="mb-4 space-y-2">
                        {message.toolInvocations.map((tool, idx) => (
                          <div key={idx} className="text-sm text-[#656565] bg-[#f5f5f3] rounded-lg p-3 border border-[#e8e8e8] animate-in slide-in-from-top duration-300">
                            <div className="font-medium text-[#1f1f1f] mb-1">
                              {tool.toolName === 'searchCompany' ? '🔍 Researching company...' : '💬 Processing...'}
                            </div>
                            {tool.state === 'result' && tool.result && !tool.result.error && (
                              <div className="text-xs mt-2 space-y-1">
                                {tool.result.items && (
                                  <div className="text-[#2d7a4d]">✓ Found {tool.result.items.length} results</div>
                                )}
                              </div>
                            )}
                            {tool.state === 'result' && tool.result && tool.result.error && (
                              <div className="text-xs mt-2 text-red-600">
                                Error: {tool.result.error}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="prose prose-sm max-w-none">
                      <div className="text-[#1f1f1f] whitespace-pre-wrap leading-relaxed">
                        {message.content}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="py-8 px-6 bg-white border-b border-[#e8e8e8] animate-in fade-in duration-300">
              <div className="max-w-3xl mx-auto">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-[#ab6b3e] text-white flex items-center justify-center font-medium text-sm">
                    A
                  </div>
                  <div className="flex items-center gap-2 text-[#656565]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-[#d4d4d4] bg-white">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message AI Agent..."
              className="w-full resize-none rounded-xl border border-[#d4d4d4] bg-white px-4 py-3 pr-12 text-[#1f1f1f] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#ab6b3e] focus:border-transparent transition-all"
              rows={1}
              disabled={isLoading}
              style={{ minHeight: '52px', maxHeight: '200px' }}
            />
            <button
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
              className="absolute right-2 bottom-2 p-2 rounded-lg bg-[#ab6b3e] text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#8d5a32] transition-colors active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#999] text-center mt-2">
            AI Agent can make mistakes. Consider checking important information.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AIAgent;