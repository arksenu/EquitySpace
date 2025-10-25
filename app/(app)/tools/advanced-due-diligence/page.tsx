'use client';

import React, { useState } from 'react';
import { ArrowLeft, Upload, FileText, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DueDiligencePage() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string>('');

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

  // Upload file to file.io and get public URL
  const uploadToFileIO = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('https://file.io', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to upload ${file.name} to file.io`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(`File.io upload failed for ${file.name}`);
    }

    return data.link;
  };

  const processDocuments = async () => {
    if (uploadedFiles.length === 0) return;

    setIsProcessing(true);
    setError('');
    setResult(null);

    try {
      // Step 1: Upload files to file.io and get public URLs
      setProcessingStatus('Uploading documents...');
      const uploadPromises = uploadedFiles.map(file => uploadToFileIO(file));
      const fileUrls = await Promise.all(uploadPromises);

      // Step 2: Call Stack AI API
      setProcessingStatus('Processing documents with Stack AI...');

      const API_URL = "https://api.stack-ai.com/inference/v0/run/0f6941c5-f643-41a6-898e-dee64fefa544/68fd3c70b93a2ca0407b33ab";

      // Get API key from environment variable
      const apiKey = process.env.NEXT_PUBLIC_STACK_AI_API_KEY;

      if (!apiKey) {
        throw new Error('Stack AI API key not configured. Please add NEXT_PUBLIC_STACK_AI_API_KEY to your environment variables.');
      }

      const headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      };

      const payload = {
        "doc-0": fileUrls,
        "user_id": `user_${Date.now()}` // Generate a unique user ID for this session
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Stack AI API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      setResult(data);
      setProcessingStatus('Processing complete!');

      // Clear files after successful processing
      setTimeout(() => {
        setUploadedFiles([]);
        setProcessingStatus('');
      }, 2000);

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
          <div className="mb-6 p-6 rounded-lg border bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
            <div className="flex items-start gap-3 mb-4">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
              <h3 className="text-lg font-medium text-green-900 dark:text-green-100">
                Analysis Complete
              </h3>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg">
              <pre className="text-sm whitespace-pre-wrap font-mono">
                {JSON.stringify(result, null, 2)}
              </pre>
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

        {/* API Key Info */}
        <div className="mt-8 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-amber-900 dark:text-amber-100 mb-1">
                API Configuration Required
              </p>
              <p className="text-amber-800 dark:text-amber-200">
                To use this tool, add your Stack AI API key to the environment variables:
              </p>
              <code className="block mt-2 p-2 bg-amber-100 dark:bg-amber-900/30 rounded text-xs">
                NEXT_PUBLIC_STACK_AI_API_KEY=your_api_key_here
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}