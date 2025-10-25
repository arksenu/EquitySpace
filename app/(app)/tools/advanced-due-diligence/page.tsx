'use client';

import React, { useState } from 'react';
import { ArrowLeft, Upload, FileText, AlertCircle, CheckCircle, Loader2, ChevronDown, ChevronUp, TrendingUp, FileSpreadsheet, Shield, DollarSign } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AnalysisSection {
  title: string;
  content: string;
  icon: React.ReactNode;
}

export default function DueDiligencePage() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
    'Debt and Liquidity': true,
    'MD&A': false,
    'Financial Statements': false,
    'Risk Factors': false
  });

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  };

  const handleFiles = (files: File[]) => {
    const validFiles = files.filter(file => {
      const validTypes = [
        'application/pdf',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      return validTypes.includes(file.type);
    });

    setUploadedFiles(prevFiles => [...prevFiles, ...validFiles]);
    setError('');
    setResult(null);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prevFiles => prevFiles.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const toggleSection = (sectionTitle: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle]
    }));
  };

  const parseAnalysisIntoSections = (analysisText: string): AnalysisSection[] => {
    const sections: AnalysisSection[] = [];

    // Define section markers and their icons
    const sectionConfig = [
      {
        markers: ['**Debt and Liquidity**', 'Debt and Liquidity', 'Debt & Liquidity'],
        icon: <DollarSign className="h-5 w-5" />,
        title: 'Debt and Liquidity'
      },
      {
        markers: ['**MD&A**', 'MD&A', "Management's Discussion and Analysis"],
        icon: <TrendingUp className="h-5 w-5" />,
        title: 'MD&A'
      },
      {
        markers: ['**Financial Statements**', 'Financial Statements', 'Financial Statement'],
        icon: <FileSpreadsheet className="h-5 w-5" />,
        title: 'Financial Statements'
      },
      {
        markers: ['**Risk Factors**', 'Risk Factors', 'Risk Factor', 'Risks'],
        icon: <Shield className="h-5 w-5" />,
        title: 'Risk Factors'
      }
    ];

    // Convert to string if it's an object
    let textContent = typeof analysisText === 'string'
      ? analysisText
      : JSON.stringify(analysisText, null, 2);

    // Clean up common escape sequences first
    textContent = textContent.replace(/\\n/g, '\n');
    textContent = textContent.replace(/\\\"/g, '"');
    textContent = textContent.replace(/\\'/g, "'");
    textContent = textContent.replace(/\\\\/g, '\\');

    // If the entire response is wrapped in quotes, remove them
    if (textContent.startsWith('"') && textContent.endsWith('"')) {
      textContent = textContent.substring(1, textContent.length - 1);
    }

    // Find all section positions
    const sectionPositions: { index: number; config: any }[] = [];

    for (const config of sectionConfig) {
      let foundIndex = -1;

      // Try each marker variant
      for (const marker of config.markers) {
        const index = textContent.indexOf(marker);
        if (index !== -1) {
          foundIndex = index;
          break;
        }
      }

      if (foundIndex !== -1) {
        sectionPositions.push({ index: foundIndex, config });
      }
    }

    // Sort sections by their position in the text
    sectionPositions.sort((a, b) => a.index - b.index);

    // Extract content for each section
    for (let i = 0; i < sectionPositions.length; i++) {
      const current = sectionPositions[i];
      const next = sectionPositions[i + 1];

      // Find the actual marker text that was used
      let markerLength = 0;
      for (const marker of current.config.markers) {
        if (textContent.indexOf(marker, current.index) === current.index) {
          markerLength = marker.length;
          break;
        }
      }

      const startIndex = current.index + markerLength;
      const endIndex = next ? next.index : textContent.length;

      let content = textContent.substring(startIndex, endIndex).trim();

      // Clean up the content more aggressively
      content = content.replace(/^[:\-\s\\]+/, ''); // Remove leading special chars
      content = content.replace(/\*\*/g, ''); // Remove markdown bold
      content = content.replace(/^["']+|["']+$/g, ''); // Remove leading/trailing quotes
      content = content.replace(/\\"/g, '"'); // Fix escaped quotes
      content = content.replace(/\\'/g, "'"); // Fix escaped apostrophes
      content = content.replace(/\\\\/g, '\\'); // Fix escaped backslashes
      content = content.trim(); // Final trim

      // Remove any weird quote patterns at the start and end
      if (content.startsWith('": "') || content.startsWith('":"')) {
        content = content.substring(content.indexOf('"') + 1);
      }
      if (content.endsWith('",') || content.endsWith('"')) {
        content = content.substring(0, content.lastIndexOf('"'));
      }

      // Clean up any remaining quote patterns
      content = content.replace(/^:\s*"/, ''); // Remove leading ': "'
      content = content.replace(/",$/, ''); // Remove trailing '",'
      content = content.replace(/^"/, ''); // Remove leading quote
      content = content.replace(/"$/, ''); // Remove trailing quote

      // One more pass to clean up any lingering quotes
      content = content.trim();
      if (content.startsWith('": "')) {
        content = content.substring(4);
      }
      if (content.startsWith('"')) {
        content = content.substring(1);
      }
      if (content.endsWith('"')) {
        content = content.substring(0, content.length - 1);
      }

      // CRITICAL FIX: Remove JSON metadata artifacts
      // Look for patterns that indicate embedded JSON metadata
      // This typically appears at the end of content with patterns like:
      // - "citations": [
      // - "source_id": "
      // - "position": {
      // - }, "citations"
      // - # followed by numbers and periods (like "# 6. Other Information")

      // First, try to find where the actual content ends and metadata begins
      const metadataPatterns = [
        /[\.\)]\s*"\s*\}\s*[\},]/,  // End of sentence followed by JSON closing
        /[\.\)]\s*"\s*,\s*"citations"/i,  // End followed by "citations"
        /[\.\)]\s*#\s*\d+\./,  // End followed by # number.
        /"?\s*\}\s*\},?\s*"?citations"?\s*:/i,  // JSON closing followed by citations
        /"\s*\}\s*\},?\s*{?\s*"id"\s*:/i,  // JSON closing followed by id field
        /"source_id"\s*:/i,  // source_id field
        /"supabase_signed_url"\s*:/i,  // supabase URL field
        /"position"\s*:\s*\{/i,  // position object
        /"knowledge_base_id"\s*:/i,  // knowledge base field
        /"external_source_url"\s*:/i,  // external source field
        /"citation_source_type"\s*:/i,  // citation source type
        /"source_mime_type"\s*:/i,  // mime type field
        /"inode_id"\s*:/i,  // inode field
        /\|\s*Term Loan\s*[A-Z]\s*\|/,  // Table-like data with pipes
        /\|\s*----+/,  // Table separators
        /Outstanding Debt \(in thousands\)\s*\|/i,  // Specific table headers
      ];

      // Find the earliest occurrence of any metadata pattern
      let earliestMetadataIndex = content.length;
      for (const pattern of metadataPatterns) {
        const match = content.search(pattern);
        if (match !== -1 && match < earliestMetadataIndex) {
          earliestMetadataIndex = match;
        }
      }

      // Also check for the specific pattern where proper text ends and garbage begins
      // Look for a sentence ending (. or )) followed by weird patterns
      const sentenceEndPattern = /([.!?)\]]+)\s*(?:"\s*}|}\s*"|#\s*\d|"\s*,\s*"citations|\|\s*[-]+|Outstanding\s+Debt)/;
      const sentenceEndMatch = content.match(sentenceEndPattern);

      if (sentenceEndMatch && sentenceEndMatch.index !== undefined) {
        const endIndex = sentenceEndMatch.index + sentenceEndMatch[1].length;
        if (endIndex < earliestMetadataIndex) {
          earliestMetadataIndex = endIndex;
        }
      }

      // If we found metadata, truncate the content before it
      if (earliestMetadataIndex < content.length) {
        content = content.substring(0, earliestMetadataIndex).trim();
      }

      // Additional cleanup: remove any remaining artifacts at the end
      content = content.replace(/["}]+$/, ''); // Remove trailing quotes and braces
      content = content.replace(/,\s*$/, ''); // Remove trailing comma
      content = content.trim();

      sections.push({
        title: current.config.title,
        content: content || 'No data available for this section.',
        icon: current.config.icon
      });
    }

    // Add any missing sections with placeholders
    for (const config of sectionConfig) {
      if (!sections.find(s => s.title === config.title)) {
        sections.push({
          title: config.title,
          content: 'No data available for this section.',
          icon: config.icon
        });
      }
    }

    // If no sections were found at all, show the raw content
    if (sections.every(s => s.content === 'No data available for this section.')) {
      sections[0] = {
        title: 'Analysis Results',
        content: textContent,
        icon: <FileText className="h-5 w-5" />
      };
    }

    return sections;
  };

  const processDocuments = async () => {
    if (uploadedFiles.length === 0) return;

    setIsProcessing(true);
    setError('');
    setResult(null);

    try {
      setProcessingStatus('Uploading and processing documents...');

      // Create FormData with all files
      const formData = new FormData();
      uploadedFiles.forEach(file => {
        formData.append('files', file);
      });

      // Call our API route which handles file.io upload and Stack AI processing
      const response = await fetch('/api/tools/due-diligence', {
        method: 'POST',
        body: formData,
      });

      let data;
      const responseText = await response.text();

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch (e) {
        console.error('Failed to parse response:', e);
        console.error('Response text:', responseText);
        throw new Error('Server returned an invalid response. Check the terminal for server logs.');
      }

      if (!response.ok) {
        console.error('API Error Status:', response.status);
        console.error('API Error Data:', data);
        console.error('Response Text:', responseText);

        // Provide more detailed error messages
        if (response.status === 401) {
          throw new Error('Authentication failed. Please check your Stack AI API key in .env.local');
        } else if (response.status === 503) {
          throw new Error('File hosting services are temporarily unavailable. Please try again in a few moments.');
        } else if (response.status === 500 && data.error) {
          throw new Error(data.error);
        }
        throw new Error(data.error || `Server error (${response.status}). Check terminal logs for details.`);
      }

      if (data.success) {
        // Store the analysis result (already just out-6 from backend)
        setResult(data.analysis);
        setProcessingStatus('Processing complete!');

        // Clear files after successful processing
        setTimeout(() => {
          setUploadedFiles([]);
          setProcessingStatus('');
        }, 2000);
      } else {
        throw new Error(data.error || 'Processing failed');
      }

    } catch (error: any) {
      console.error('Processing error:', error);
      setError(error.message || 'An error occurred while processing the documents');
      setProcessingStatus('');
    } finally {
      setIsProcessing(false);
    }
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
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-medium">Advanced Due Diligence</h1>
                <p className="text-sm text-muted-foreground">Upload and analyze financial documents</p>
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
            Upload financial documents (PDF, Word, Excel) for advanced due diligence analysis.
            Documents will be securely processed using Stack AI's advanced analytics engine.
          </p>
        </div>

        {/* File Upload Area */}
        <div
          className={`
            border-2 border-dashed rounded-lg p-8 text-center transition-colors mb-6
            ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 dark:border-gray-600'}
          `}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />

          <div className="mb-4">
            <h3 className="text-lg font-medium mb-2">Upload Documents</h3>
            <p className="text-sm text-muted-foreground">
              Drag and drop your files here, or click to browse
            </p>
          </div>

          <input
            type="file"
            id="fileInput"
            className="hidden"
            onChange={handleFileInput}
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx"
            disabled={isProcessing}
          />

          <label
            htmlFor="fileInput"
            className={`inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 cursor-pointer ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''
              }`}
          >
            <Upload className="mr-2 h-4 w-4" />
            Browse files
          </label>

          <p className="text-xs text-muted-foreground mt-4">
            Supported formats: PDF, Word (.doc, .docx), Excel (.xls, .xlsx)
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Maximum file size: 100MB per file
          </p>
        </div>

        {/* Uploaded Files List */}
        {uploadedFiles.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-medium mb-3">Uploaded Files ({uploadedFiles.length})</h3>
            <div className="space-y-2">
              {uploadedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  {!isProcessing && (
                    <button
                      onClick={() => removeFile(index)}
                      className="text-sm text-destructive hover:text-destructive/80 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Processing Status */}
        {processingStatus && (
          <div className="mb-6 p-4 rounded-lg border bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
              <p className="text-sm text-blue-900 dark:text-blue-100">
                {processingStatus}
              </p>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 rounded-lg border bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  Error processing documents
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Results Display */}
        {result && (
          <div className="mb-6 space-y-4">
            {/* Success Header */}
            <div className="p-4 rounded-lg border bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <h3 className="text-lg font-medium text-green-900 dark:text-green-100">
                    Analysis Complete
                  </h3>
                </div>
                <div className="text-sm text-green-700 dark:text-green-300">
                  {(() => {
                    const sections = parseAnalysisIntoSections(result);
                    const validSections = sections.filter(s => s.content !== 'No data available for this section.').length;
                    return `${validSections} of ${sections.length} sections analyzed`;
                  })()}
                </div>
              </div>
            </div>

            {/* Analysis Sections */}
            {(() => {
              const sections = parseAnalysisIntoSections(result);
              return sections.map((section, index) => (
                <div key={index} className="rounded-lg border bg-card shadow-sm overflow-hidden">
                  {/* Section Header */}
                  <button
                    onClick={() => toggleSection(section.title)}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        {section.icon}
                      </div>
                      <h3 className="text-lg font-semibold">{section.title}</h3>
                    </div>
                    {expandedSections[section.title] ? (
                      <ChevronUp className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    )}
                  </button>

                  {/* Section Content */}
                  {expandedSections[section.title] && (
                    <div className="border-t px-6 py-6">
                      <div className="text-base leading-relaxed text-gray-700 dark:text-gray-300">
                        {section.content}
                      </div>
                    </div>
                  )}
                </div>
              ));
            })()}

            {/* Export Options */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => {
                  const blob = new Blob([typeof result === 'string' ? result : JSON.stringify(result, null, 2)], {
                    type: 'application/json'
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `due-diligence-${Date.now()}.json`;
                  a.click();
                }}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-4"
              >
                <FileText className="mr-2 h-4 w-4" />
                Export Analysis
              </button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          <button
            onClick={() => router.push('/tools')}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            Back to Tools
          </button>
          <button
            onClick={processDocuments}
            disabled={uploadedFiles.length === 0 || isProcessing}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:pointer-events-none h-10 px-4 py-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Analyze Documents
              </>
            )}
          </button>
        </div>

        {/* API Info */}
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
      </div>
    </div>
  );
}