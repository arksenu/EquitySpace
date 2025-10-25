
import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';
import Exa from 'exa-js';
import { z } from 'zod';

// Initialize Exa client
const exa = new Exa(process.env.EXA_API_KEY!);

// Define tools
const tools = {
  chat: {
    description: 'Have a normal conversation with the user',
    parameters: z.object({
      message: z.string().describe('The conversational response'),
    }),
    execute: async ({ message }: { message: string }) => {
      return { response: message };
    },
  },
  searchCompany: {
    description: 'Search for information about a specific company using Exa. Use this when the user asks about company details, research, funding, or any company-specific information.',
    parameters: z.object({
      companyName: z.string().describe('The name of the company to research'),
      query: z.string().describe('Specific query about the company (e.g., "funding rounds", "recent news", "leadership team")'),
      count: z.number().optional().default(5).describe('Number of results to return'),
    }),
    execute: async ({ companyName, query, count }: { companyName: string; query: string; count?: number }) => {
      try {
        const webset = await exa.websets.create({
          search: {
            query: `${companyName} ${query}`,
            count: count || 5,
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
        });

        // Wait for webset to complete
        const idleWebset = await exa.websets.waitUntilIdle(webset.id, {
          timeout: 60000,
          pollInterval: 2000,
        });

        // Get items
        const items = await exa.websets.items.list(webset.id, { limit: count || 5 });

        return {
          websetId: webset.id,
          items: items.data.map((item: any) => ({
            title: item.title,
            url: item.url,
            snippet: item.snippet,
            enrichments: item.enrichments,
          })),
          status: idleWebset.status,
        };
      } catch (error) {
        console.error('Exa search error:', error);
        return { error: 'Failed to search company information', details: error };
      }
    },
  },
};

// API handler for Next.js App Router
export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const result = await generateText({
      model: openai('gpt-4-turbo'),
      messages,
      tools,
      maxToolRoundtrips: 5,
      system: `You are a helpful AI assistant with access to company research capabilities via Exa. 
      
      When users ask about companies, use the searchCompany tool to gather real-time information.
      When having normal conversations, respond naturally and helpfully.
      
      Always provide clear, concise, and well-structured responses. When presenting company research,
      organize the information logically and cite your sources.`,
    });

    return Response.json({
      content: result.text,
      toolInvocations: result.toolCalls?.map((call: any) => ({
        toolName: call.toolName,
        args: call.args,
        result: result.toolResults?.find((r: any) => r.toolCallId === call.toolCallId)?.result,
        state: 'result',
      })),
    });
  } catch (error) {
    console.error('API error:', error);
    return Response.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}

// API handler for Next.js Pages Router
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages } = req.body;

    const result = await generateText({
      model: openai('gpt-4-turbo'),
      messages,
      tools,
      maxToolRoundtrips: 5,
      system: `You are a helpful AI assistant with access to company research capabilities via Exa. 
      
      When users ask about companies, use the searchCompany tool to gather real-time information.
      When having normal conversations, respond naturally and helpfully.
      
      Always provide clear, concise, and well-structured responses. When presenting company research,
      organize the information logically and cite your sources.`,
    });

    return res.status(200).json({
      content: result.text,
      toolInvocations: result.toolCalls?.map((call: any) => ({
        toolName: call.toolName,
        args: call.args,
        result: result.toolResults?.find((r: any) => r.toolCallId === call.toolCallId)?.result,
        state: 'result',
      })),
    });
  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Failed to process request' });
  }
}