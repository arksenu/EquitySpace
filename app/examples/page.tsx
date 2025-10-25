import { Suspense } from 'react'
import ServerExample from './server-example'
import ClientExample from './client-example'
import AuthExample from './auth-example'

/**
 * Example page showing how to use both Server and Client components with Supabase
 */
export default function ExamplesPage() {
  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Supabase Integration Examples</h1>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Authentication Example */}
        <div className="border rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Authentication</h2>
          <AuthExample />
        </div>

        {/* Server Component Example */}
        <div className="border rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Server Component</h2>
          <Suspense fallback={<div>Loading server data...</div>}>
            <ServerExample />
          </Suspense>
        </div>

        {/* Client Component Example */}
        <div className="border rounded-lg p-6 lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Client Component with Real-time</h2>
          <ClientExample />
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-12 p-6 bg-blue-50 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Setup Instructions</h2>
        <ol className="list-decimal list-inside space-y-2">
          <li>
            <strong>Get your Supabase credentials:</strong> Go to{' '}
            <a
              href="https://app.supabase.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              app.supabase.com
            </a>
          </li>
          <li>
            <strong>Create a new project</strong> or use an existing one
          </li>
          <li>
            <strong>Get your API keys:</strong> Go to Settings → API in your Supabase project
          </li>
          <li>
            <strong>Create .env.local file:</strong> Copy env.example to .env.local
          </li>
          <li>
            <strong>Add your credentials:</strong>
            <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
              <li>NEXT_PUBLIC_SUPABASE_URL = your project URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY = your anon/public key</li>
              <li>SUPABASE_SERVICE_ROLE_KEY = your service role key (optional, for admin operations)</li>
            </ul>
          </li>
          <li>
            <strong>Create database tables:</strong> Use the SQL editor in Supabase to create the 'profiles' and 'posts' tables
          </li>
          <li>
            <strong>Enable Row Level Security (RLS):</strong> Set up appropriate policies for your tables
          </li>
        </ol>

        <div className="mt-6 p-4 bg-yellow-100 rounded">
          <p className="text-sm">
            <strong>Note:</strong> The example components expect 'profiles' and 'posts' tables to exist in your database.
            You can modify the type definitions in /lib/supabase/types.ts to match your actual schema.
          </p>
        </div>
      </div>
    </div>
  )
}
