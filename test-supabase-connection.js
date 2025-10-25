// Quick test script to verify Supabase connection
// Run with: node test-supabase-connection.js

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase environment variables!');
  console.log('Please ensure you have set:');
  console.log('- NEXT_PUBLIC_SUPABASE_URL');
  console.log('- NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

console.log('Testing Supabase connection...');
console.log('URL:', SUPABASE_URL);
console.log('Key:', SUPABASE_ANON_KEY.substring(0, 20) + '...');

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
  try {
    // Try to fetch workspaces
    const { data, error } = await supabase
      .from('workspaces')
      .select('id, title, industry')
      .limit(5);

    if (error) {
      console.error('❌ Error connecting to Supabase:', error);
      return;
    }

    console.log('✅ Successfully connected to Supabase!');
    console.log(`Found ${data?.length || 0} workspaces:`);

    if (data && data.length > 0) {
      data.forEach((workspace, index) => {
        console.log(`  ${index + 1}. ${workspace.title} (${workspace.industry})`);
      });
    } else {
      console.log('  (No workspaces found - database is empty or table needs to be created)');
    }
  } catch (err) {
    console.error('❌ Unexpected error:', err);
  }
}

testConnection();
