'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/supabase/types'

type Post = Database['public']['Tables']['posts']['Row']

/**
 * Example Client Component using Supabase
 * This component demonstrates:
 * - Fetching data from Supabase
 * - Real-time subscriptions
 * - Authentication state
 */
export default function ClientExample() {
  const [posts, setPosts] = useState<Post[]>([])
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    // Check authentication status
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }

    // Fetch posts
    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching posts:', error)
      } else {
        setPosts(data || [])
      }
      setLoading(false)
    }

    checkUser()
    fetchPosts()

    // Set up real-time subscription
    const channel = supabase
      .channel('posts-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        (payload) => {
          console.log('Change received!', payload)

          // Update local state based on the change
          if (payload.eventType === 'INSERT') {
            setPosts(prev => [payload.new as Post, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setPosts(prev => prev.map(post =>
              post.id === payload.new.id ? payload.new as Post : post
            ))
          } else if (payload.eventType === 'DELETE') {
            setPosts(prev => prev.filter(post => post.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  // Sign in with email
  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      console.error('Error signing in:', error)
    } else {
      setUser(data.user)
    }
  }

  // Sign out
  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Error signing out:', error)
    } else {
      setUser(null)
    }
  }

  // Create a new post
  const createPost = async (title: string, content: string) => {
    const { data, error } = await supabase
      .from('posts')
      .insert({
        title,
        content,
        author_id: user?.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating post:', error)
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Supabase Client Example</h1>

      {/* Auth Status */}
      <div className="mb-6 p-4 bg-gray-100 rounded">
        {user ? (
          <div>
            <p>Signed in as: {user.email}</p>
            <button
              onClick={signOut}
              className="mt-2 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <p>Not signed in</p>
        )}
      </div>

      {/* Posts List */}
      <div>
        <h2 className="text-xl font-semibold mb-3">Posts (Real-time updates)</h2>
        {posts.length === 0 ? (
          <p>No posts yet</p>
        ) : (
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
        )}
      </div>
    </div>
  )
}
