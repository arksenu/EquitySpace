import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/types'

type Post = Database['public']['Tables']['posts']['Row']

/**
 * Example Server Component using Supabase
 * This component demonstrates:
 * - Fetching data server-side
 * - Authentication check
 * - No client-side JavaScript needed for initial data
 */
export default async function ServerExample() {
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch posts
  const { data: posts, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) {
    console.error('Error fetching posts:', error)
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Error loading posts</h1>
        <p className="text-red-500">Failed to fetch posts from database</p>
      </div>
    )
  }

  // Fetch user profiles with posts (join example)
  const { data: postsWithAuthors } = await supabase
    .from('posts')
    .select(`
      *,
      profiles (
        username,
        avatar_url
      )
    `)
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Supabase Server Example</h1>

      {/* Auth Status */}
      <div className="mb-6 p-4 bg-gray-100 rounded">
        {user ? (
          <p>Viewing as: {user.email}</p>
        ) : (
          <p>Viewing as guest (not authenticated)</p>
        )}
      </div>

      {/* Posts List */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-3">Recent Posts</h2>
        {posts && posts.length > 0 ? (
          <ul className="space-y-2">
            {posts.map((post) => (
              <li key={post.id} className="p-3 border rounded">
                <h3 className="font-semibold">{post.title}</h3>
                {post.content && <p className="text-gray-600">{post.content}</p>}
                <p className="text-sm text-gray-400">
                  {new Date(post.created_at).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No posts found</p>
        )}
      </div>

      {/* Posts with Authors (Join Example) */}
      {postsWithAuthors && postsWithAuthors.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-3">Posts with Authors</h2>
          <ul className="space-y-2">
            {postsWithAuthors.map((post: any) => (
              <li key={post.id} className="p-3 border rounded">
                <h3 className="font-semibold">{post.title}</h3>
                {post.profiles && (
                  <p className="text-sm text-blue-600">
                    by {post.profiles.username || 'Anonymous'}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Server-rendered timestamp */}
      <p className="mt-8 text-sm text-gray-500">
        Server rendered at: {new Date().toISOString()}
      </p>
    </div>
  )
}
