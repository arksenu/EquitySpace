'use client';

import React, { useState, FormEvent, useRef, useEffect } from 'react';
import OpenAI from 'openai';
import Exa from 'exa-js';
import {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';
import {
  Bot,
  User,
  ArrowUp,
  Loader2,
  ExternalLink,
  Search,
} from 'lucide-react';

// --- API Client Initialization ---
// This is client-side. As requested, we're using NEXT_PUBLIC_ env vars.
// This is insecure for production but acceptable for your internal hackathon.

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

const exa = new Exa(process.env.NEXT_PUBLIC_EXA_API_KEY);

// --- OpenAI Tool Definition ---
// Schema to tell the model when to use our Exa search function.
const tools: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'searchExa',
      description:
        'Search Exa for real-time information, facts, or to answer specific questions about events, people, or topics. Use this for any query that seems to be looking for external knowledge, news, or recent data.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'The search query. e.g., "Top AI research labs" or "recent health tech funding rounds"',
          },
        },
        required: ['query'],
      },
    },
  },
];

// --- Type Definitions ---

// This is the shape of the Exa result data you provided
interface ExaResult {
  id: string;
  title: string;
  url: string;
  publishedDate?: string;
  author?: string | null;
}

// We use a custom message type to store different kinds of content
type MessageType = 'text' | 'agent-steps' | 'exa-results';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  type: MessageType;
  // Content can be a simple string, a list of steps, or a list of results
  content: string | string[] | ExaResult[];
}

// --- Helper Functions ---

/**
 * A simple promise-based delay
 */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Formats an ISO date string to a more readable format
 */
const formatDate = (isoString?: string): string => {
  if (!isoString) return 'N/A';
  try {
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (error) {
    return 'Invalid Date';
  }
};

/**
 * Extracts the hostname from a URL to show the "Source"
 */
const getHostname = (url?: string): string => {
  if (!url) return 'N/A';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (error) {
    return 'Invalid URL';
  }
};

// --- React Components for UI ---

/**
 * Renders the "agentic" glimmering text steps
 */
const AgentSteps: React.FC<{ steps: string[] }> = ({ steps }) => {
  return (
    <div className="flex flex-col space-y-3.5">
      {steps.map((step, index) => (
        <div key={index} className="flex items-center space-x-3">
          <Loader2 className="h-4 w-4 animate-spin text-neutral-500" />
          <span className="text-neutral-700 animate-pulse">{step}</span>
        </div>
      ))}
    </div>
  );
};

/**
 * Renders the minimal, brutalist table for Exa results
 */
const ExaResultsTable: React.FC<{ results: ExaResult[] }> = ({ results }) => {
  return (
    <div className="flex flex-col space-y-3">
      <div className="flex items-center space-x-3">
        <Search className="h-4 w-4 text-neutral-500" />
        <span className="text-neutral-700">Sourced Companies & Articles</span>
      </div>
      <div className="overflow-hidden rounded-md border border-neutral-300">
        <table className="min-w-full divide-y divide-neutral-300">
          <thead className="bg-neutral-50">
            <tr>
              <th
                scope="col"
                className="px-4 py-2.5 text-left text-sm font-medium text-neutral-600"
              >
                Title
              </th>
              <th
                scope="col"
                className="hidden px-4 py-2.5 text-left text-sm font-medium text-neutral-600 sm:table-cell"
              >
                Source
              </th>
              <th
                scope="col"
                className="hidden px-4 py-2.5 text-left text-sm font-medium text-neutral-600 lg:table-cell"
              >
                Published
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {results.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap px-4 py-3 text-sm text-neutral-800">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1.5 hover:text-blue-600 hover:underline"
                  >
                    <span>{item.title.substring(0, 60)}...</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-neutral-500 sm:table-cell">
                  {getHostname(item.url)}
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-neutral-500 lg:table-cell">
                  {formatDate(item.publishedDate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/**
 * Main Chatbot Page Component
 */
export default function Chatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new messages are added
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- Main Submit Handler ---
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    const userInput: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      type: 'text',
      content: input,
    };

    // Add user message to state
    const newMessages: ChatMessage[] = [...messages, userInput];
    setMessages(newMessages);
    setInput('');

    // --- Prepare messages for OpenAI API ---
    // The OpenAI API needs ChatCompletionMessageParam[], not our custom ChatMessage[]
    // We convert our rich state into the format OpenAI understands.
    const apiMessages: ChatCompletionMessageParam[] = newMessages
      .map((msg) => {
        // We only send 'text' content to the AI
        if (msg.type === 'text') {
          return { role: msg.role, content: msg.content as string };
        }
        // We skip agent steps and results, but we could summarize them
        // For simplicity, we'll just filter them out.
        return null;
      })
      .filter((msg): msg is ChatCompletionMessageParam => msg !== null);

    try {
      // --- First call to OpenAI: Decide to chat or use a tool ---
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: apiMessages,
        tools: tools,
        tool_choice: 'auto',
      });

      const responseMessage = response.choices[0].message;

      // --- SCENARIO 1: Tool Call (Agentic Search) ---
      if (responseMessage.tool_calls) {
        const toolCall = responseMessage.tool_calls[0];
        const args = JSON.parse(toolCall.function.arguments);
        const searchQuery = args.query;

        // This ID will let us update the "Thinking..." message
        const agentMessageId = (Date.now() + 1).toString();

        // 1. Add "Thinking..." step
        const agentStep1: ChatMessage = {
          id: agentMessageId,
          role: 'assistant',
          type: 'agent-steps',
          content: ['Thinking...'],
        };
        setMessages((prev) => [...prev, agentStep1]);
        await wait(700);

        // 2. Update to "Analyzing..." step
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === agentMessageId
              ? {
                  ...msg,
                  content: ['Thinking...', 'Analyzing request...'],
                }
              : msg
          )
        );
        await wait(1000);

        // 3. Update to "Sourcing..." step
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === agentMessageId
              ? {
                  ...msg,
                  content: [
                    'Thinking...',
                    'Analyzing request...',
                    `Searching the web for: "${searchQuery}"`,
                  ],
                }
              : msg
          )
        );

        // --- Actual Exa API Call ---
        const exaResults = await exa.search(searchQuery, {
          numResults: 5,
          useAutoprompt: true,
        });

        // 4. Add the Exa results table as a new message
        const exaResultsMessage: ChatMessage = {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          type: 'exa-results',
          content: exaResults.results as ExaResult[],
        };
        setMessages((prev) => [...prev, exaResultsMessage]);
        await wait(500);

        // 5. Update agent step to "Processing..."
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === agentMessageId
              ? {
                  ...msg,
                  content: [
                    'Thinking...',
                    'Analyzing request...',
                    `Searching the web for: "${searchQuery}"`,
                    'Processing information...',
                  ],
                }
              : msg
          )
        );

        // --- Second call to OpenAI: Summarize results ---
        const toolResponseMessage: ChatCompletionMessageParam = {
          tool_call_id: toolCall.id,
          role: 'tool',
          name: toolCall.function.name,
          content: JSON.stringify(exaResults.results),
        };

        // We need to include the original user message, the AI's tool call,
        // and our tool response for the AI to understand the context.
        const apiMessagesWithToolResponse = [
          ...apiMessages,
          responseMessage,
          toolResponseMessage,
        ];

        const finalResponse = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: apiMessagesWithToolResponse,
        });

        // 6. Add the final text answer
        const finalAnswerMessage: ChatMessage = {
          id: (Date.now() + 3).toString(),
          role: 'assistant',
          type: 'text',
          content: finalResponse.choices[0].message.content || 'Error.',
        };
        // We replace the "Processing..." message with the final answer
        setMessages((prev) => [
          ...prev.filter((msg) => msg.id !== agentMessageId), // Remove the steps
          finalAnswerMessage, // Add the final answer
        ]);
      } else {
        // --- SCENARIO 2: Regular Chat ---
        // No tool call, just add the assistant's chat reply
        const chatResponseMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          type: 'text',
          content: responseMessage.content || 'Sorry, I had an issue.',
        };
        setMessages((prev) => [...prev, chatResponseMessage]);
      }
    } catch (error) {
      console.error('An error occurred:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        type: 'text',
        content: 'Sorry, I encountered an error. Please try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- JSX Rendering ---
  return (
    <div className="flex h-screen flex-col bg-white text-neutral-900">
      {/* --- Chat History --- */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 pb-32 pt-12">
          {messages.length === 0 ? (
            <div className="text-center text-3xl font-medium text-neutral-300">
              Chat
            </div>
          ) : (
            <div className="flex flex-col space-y-10">
              {messages.map((msg) => (
                <div key={msg.id} className="flex flex-row space-x-4">
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-neutral-800 text-white'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="h-5 w-5" />
                    ) : (
                      <Bot className="h-5 w-5" />
                    )}
                  </div>
                  <div className="w-full min-w-0 pt-1.5">
                    <div className="font-medium">
                      {msg.role === 'user' ? 'You' : 'Assistant'}
                    </div>
                    <div className="prose prose-neutral mt-2 max-w-none text-neutral-800">
                      {/* Render content based on its type */}
                      {msg.type === 'text' && msg.content}
                      {msg.type === 'agent-steps' && (
                        <AgentSteps steps={msg.content as string[]} />
                      )}
                      {msg.type === 'exa-results' && (
                        <ExaResultsTable results={msg.content as ExaResult[]} />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* --- Input Form --- */}
      <div className="sticky bottom-0 w-full bg-white/80 pb-4 pt-2 backdrop-blur-md">
        <div className="mx-auto w-full max-w-3xl px-4">
          <form
            onSubmit={handleSubmit}
            className="relative flex items-center"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder="Ask me anything or search the web..."
              className="w-full rounded-lg border border-neutral-300 bg-neutral-100 p-4 pr-14 text-base placeholder-neutral-500 focus:border-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-neutral-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-neutral-500 transition-colors hover:bg-neutral-200 disabled:text-neutral-300 disabled:hover:bg-transparent"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}