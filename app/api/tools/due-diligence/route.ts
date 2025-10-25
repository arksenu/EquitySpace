import { NextRequest, NextResponse } from 'next/server';

// Alternative: Use tmpfiles.org as a backup if file.io fails
async function uploadToTmpFiles(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('https://tmpfiles.org/api/v1/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`tmpfiles.org upload failed: ${response.status}`);
  }

  const data = await response.json();

  if (data.status === 'success' && data.data?.url) {
    // Convert the URL to direct download link
    // tmpfiles.org returns: https://tmpfiles.org/12345/filename
    // We need: https://tmpfiles.org/dl/12345/filename
    const directUrl = data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
    return directUrl;
  }

  throw new Error('tmpfiles.org upload failed');
}

// Upload to file.io
async function uploadToFileIO(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  const blob = new Blob([bytes], { type: file.type });

  const fileFormData = new FormData();
  fileFormData.append('file', blob, file.name);

  const fileIoResponse = await fetch('https://file.io/?expires=1d', {
    method: 'POST',
    body: fileFormData,
  });

  const responseText = await fileIoResponse.text();

  if (!fileIoResponse.ok) {
    throw new Error(`file.io returned status ${fileIoResponse.status}`);
  }

  let fileIoData;
  try {
    fileIoData = JSON.parse(responseText);
  } catch (e) {
    throw new Error('file.io returned non-JSON response');
  }

  if (fileIoData.success && fileIoData.link) {
    return fileIoData.link;
  }

  throw new Error('file.io upload failed');
}

export async function POST(request: NextRequest) {
  console.log('=== Due Diligence API Route Called ===');

  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    console.log(`Received ${files.length} file(s) for processing`);

    if (files.length === 0) {
      console.error('No files provided in request');
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    // Log file details
    files.forEach((file, index) => {
      console.log(`File ${index + 1}: ${file.name} (${file.size} bytes, type: ${file.type})`);
    });

    // Get Stack AI API key from environment
    const stackAiApiKey = process.env.NEXT_PUBLIC_STACK_AI_API_KEY;
    console.log('Stack AI API Key configured:', !!stackAiApiKey);

    if (!stackAiApiKey) {
      console.error('STACK AI API KEY NOT FOUND IN ENVIRONMENT VARIABLES');
      console.log('Available env vars:', Object.keys(process.env).filter(key => key.includes('STACK')));
      return NextResponse.json(
        { error: 'Stack AI API key not configured. Please add NEXT_PUBLIC_STACK_AI_API_KEY to your .env.local file' },
        { status: 500 }
      );
    }

    // Step 1: Upload files and get public URLs
    const fileUrls: string[] = [];

    for (const file of files) {
      let uploaded = false;
      let fileUrl = '';

      // Try file.io first
      try {
        console.log(`Attempting to upload ${file.name} to file.io...`);
        fileUrl = await uploadToFileIO(file);
        uploaded = true;
        console.log(`Successfully uploaded to file.io: ${fileUrl}`);
      } catch (fileIoError: any) {
        console.error(`file.io upload failed for ${file.name}:`, fileIoError.message);

        // Fallback to tmpfiles.org
        try {
          console.log(`Attempting to upload ${file.name} to tmpfiles.org as fallback...`);
          fileUrl = await uploadToTmpFiles(file);
          uploaded = true;
          console.log(`Successfully uploaded to tmpfiles.org: ${fileUrl}`);
        } catch (tmpFilesError: any) {
          console.error(`tmpfiles.org upload also failed for ${file.name}:`, tmpFilesError.message);
        }
      }

      if (!uploaded) {
        return NextResponse.json(
          {
            error: `Failed to upload ${file.name}. Both file hosting services are unavailable. Please try again later.`,
            details: 'File hosting services (file.io and tmpfiles.org) are currently unavailable'
          },
          { status: 503 }
        );
      }

      fileUrls.push(fileUrl);
    }

    console.log('All files uploaded successfully. URLs:', fileUrls);

    // Step 2: Call Stack AI API with the file URLs
    const stackAiUrl = "https://api.stack-ai.com/inference/v0/run/0f6941c5-f643-41a6-898e-dee64fefa544/68fd3c70b93a2ca0407b33ab";

    const stackAiPayload = {
      "doc-0": fileUrls,
      "user_id": `user_${Date.now()}` // Generate unique user ID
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

    // DEBUG: Log the EXACT structure
    console.log('Type of stackAiData:', typeof stackAiData);
    console.log('Keys in stackAiData:', Object.keys(stackAiData));
    console.log('Full stackAiData structure:', JSON.stringify(stackAiData, null, 2));

    // Check if the response is wrapped in another object
    const actualData = stackAiData.outputs || stackAiData.data || stackAiData;

    // Log what we received (for debugging)
    const outputKeys = Object.keys(actualData).filter(key => key.startsWith('out-'));
    console.log('Stack AI returned outputs:', outputKeys);

    // ONLY return out-6, nothing else
    let finalAnalysis;
    if (actualData['out-6']) {
      console.log('FOUND out-6! Extracting it now...');
      console.log('out-6 type:', typeof actualData['out-6']);
      console.log('out-6 content preview:', JSON.stringify(actualData['out-6']).substring(0, 200));

      // If out-6 is a string, just return it
      // If it's an object, stringify it
      finalAnalysis = typeof actualData['out-6'] === 'string'
        ? actualData['out-6']
        : JSON.stringify(actualData['out-6']);
    } else {
      console.warn('out-6 not found in response, looking for last output...');
      console.log('actualData keys:', Object.keys(actualData));

      // Find the highest numbered output
      const outputKeys = Object.keys(actualData)
        .filter(key => key.startsWith('out-'))
        .sort((a, b) => {
          const numA = parseInt(a.replace('out-', ''));
          const numB = parseInt(b.replace('out-', ''));
          return numB - numA;
        });

      if (outputKeys.length > 0) {
        const lastOutput = outputKeys[0];
        console.log(`Using ${lastOutput} as final output`);
        finalAnalysis = actualData[lastOutput];
      } else {
        console.log('No out- keys found, returning full response');
        finalAnalysis = JSON.stringify(actualData);
      }
    }

    return NextResponse.json({
      success: true,
      fileUrls: fileUrls,
      analysis: finalAnalysis  // This should ONLY be the out-6 content
    });

  } catch (error: any) {
    console.error('=== API ROUTE ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Full error:', error);

    // Make sure we always return a proper error response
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