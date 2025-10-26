import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('=== Market Research API Route Called ===');

  try {
    const body = await request.json();
    const { query } = body;

    console.log(`Received query: ${query}`);

    if (!query || typeof query !== 'string') {
      console.error('No query provided in request');
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
      );
    }

    // Get Stack AI API key from environment
    const stackAiApiKey = process.env.NEXT_PUBLIC_STACK_AI_API_KEY;
    console.log('Stack AI API Key configured:', !!stackAiApiKey);

    if (!stackAiApiKey) {
      console.error('STACK AI API KEY NOT FOUND IN ENVIRONMENT VARIABLES');
      return NextResponse.json(
        { error: 'Stack AI API key not configured. Please add NEXT_PUBLIC_STACK_AI_API_KEY to your .env.local file' },
        { status: 500 }
      );
    }

    // Call Stack AI Market Research API
    const stackAiUrl = "https://api.stack-ai.com/inference/v0/run/0f6941c5-f643-41a6-898e-dee64fefa544/68fd5c79ec60f9241c953cf1";

    const stackAiPayload = {
      "in-0": query
    };

    console.log('Calling Stack AI API with payload:', stackAiPayload);

    const stackAiResponse = await fetch(stackAiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${stackAiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(stackAiPayload),
    });

    if (!stackAiResponse.ok) {
      const errorText = await stackAiResponse.text();
      console.error('Stack AI API error:', errorText);

      // Check if it's an auth error
      if (stackAiResponse.status === 401 || stackAiResponse.status === 403) {
        return NextResponse.json(
          {
            error: 'Stack AI authentication failed. Please check your API key.',
            details: errorText
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        {
          error: `Stack AI API error: ${stackAiResponse.status}`,
          details: errorText
        },
        { status: stackAiResponse.status }
      );
    }

    const stackAiData = await stackAiResponse.json();
    console.log('Stack AI response received successfully');

    // Extract the output - Stack AI returns data in outputs.out-0 structure
    let marketResearch;

    // First, check if there's an 'outputs' object
    if (stackAiData.outputs) {
      console.log('Found outputs object, extracting content...');

      // Look for out-0, out-1, etc. in the outputs object
      const outputKeys = Object.keys(stackAiData.outputs)
        .filter(key => key.startsWith('out-'))
        .sort((a, b) => {
          const numA = parseInt(a.replace('out-', ''));
          const numB = parseInt(b.replace('out-', ''));
          return numB - numA;
        });

      if (outputKeys.length > 0) {
        const lastOutput = outputKeys[0];
        console.log(`Using outputs.${lastOutput} as final output`);
        marketResearch = stackAiData.outputs[lastOutput];
      } else {
        // If no out- keys, try to get any value from outputs
        const outputValues = Object.values(stackAiData.outputs);
        if (outputValues.length > 0) {
          marketResearch = outputValues[0];
        }
      }
    }
    // Fallback: check for out- fields at root level
    else {
      const outputKeys = Object.keys(stackAiData)
        .filter(key => key.startsWith('out-'))
        .sort((a, b) => {
          const numA = parseInt(a.replace('out-', ''));
          const numB = parseInt(b.replace('out-', ''));
          return numB - numA;
        });

      if (outputKeys.length > 0) {
        const lastOutput = outputKeys[0];
        console.log(`Using ${lastOutput} as final output`);
        marketResearch = stackAiData[lastOutput];
      } else {
        console.log('No output keys found, returning full response');
        marketResearch = stackAiData;
      }
    }

    // Clean up the response based on its type
    if (typeof marketResearch === 'string') {
      // Remove wrapping quotes if present
      if (marketResearch.startsWith('"') && marketResearch.endsWith('"')) {
        marketResearch = marketResearch.substring(1, marketResearch.length - 1);
      }

      // Unescape common escape sequences
      marketResearch = marketResearch.replace(/\\n/g, '\n');
      marketResearch = marketResearch.replace(/\\"/g, '"');
      marketResearch = marketResearch.replace(/\\'/g, "'");
      marketResearch = marketResearch.replace(/\\\\/g, '\\');
      marketResearch = marketResearch.replace(/\\t/g, '\t');
    } else if (typeof marketResearch === 'object' && marketResearch !== null) {
      // If it's an object, try to extract text content if it has a common field
      if (marketResearch.text) {
        marketResearch = marketResearch.text;
      } else if (marketResearch.content) {
        marketResearch = marketResearch.content;
      } else if (marketResearch.result) {
        marketResearch = marketResearch.result;
      }
      // If it's still an object, convert to string
      if (typeof marketResearch === 'object') {
        marketResearch = JSON.stringify(marketResearch, null, 2);
      }
    }

    // Final safety check
    if (!marketResearch) {
      console.error('No market research data extracted from response');
      marketResearch = 'Unable to extract market research data. Please try again.';
    }

    console.log('Returning market research data');

    return NextResponse.json({
      success: true,
      query: query,
      result: marketResearch
    });

  } catch (error: any) {
    console.error('=== API ROUTE ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    const errorMessage = error.message || 'An unexpected error occurred';

    return NextResponse.json(
      {
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
