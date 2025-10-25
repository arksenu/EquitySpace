'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

/**
 * Example Authentication Component
 * This component demonstrates:
 * - Sign up with email
 * - Sign in with email
 * - Sign in with OAuth (Google, GitHub, etc.)
 * - Password reset
 */
export default function AuthExample() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null)

  const supabase = createClient()
  const router = useRouter()

  // Sign up with email
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({
        type: 'success',
        text: 'Check your email for the confirmation link!'
      })
    }
    setLoading(false)
  }

  // Sign in with email
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({ type: 'success', text: 'Signed in successfully!' })
      router.refresh()
    }
    setLoading(false)
  }

  // Sign in with OAuth provider
  const handleOAuthSignIn = async (provider: 'google' | 'github' | 'discord') => {
    setLoading(true)

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    }
    setLoading(false)
  }

  // Send password reset email
  const handlePasswordReset = async () => {
    if (!email) {
      setMessage({ type: 'error', text: 'Please enter your email first' })
      return
    }

    setLoading(true)
    setMessage(null)

    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({
        type: 'success',
        text: 'Check your email for the password reset link!'
      })
    }
    setLoading(false)
  }

  return (
    <div className="p-8 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">Supabase Authentication Example</h1>

      {/* Message Display */}
      {message && (
        <div className={`p-3 rounded mb-4 ${message.type === 'error'
            ? 'bg-red-100 text-red-700'
            : 'bg-green-100 text-green-700'
          }`}>
          {message.text}
        </div>
      )}

      {/* Email/Password Form */}
      <form className="space-y-4 mb-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            placeholder="your@email.com"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            placeholder="••••••••"
            required
          />
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handleSignIn}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            Sign In
          </button>
          <button
            onClick={handleSignUp}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            Sign Up
          </button>
        </div>

        <button
          type="button"
          onClick={handlePasswordReset}
          disabled={loading}
          className="w-full text-sm text-blue-600 hover:underline"
        >
          Forgot Password?
        </button>
      </form>

      {/* OAuth Providers */}
      <div className="border-t pt-6">
        <p className="text-sm text-gray-600 mb-3">Or sign in with:</p>
        <div className="space-y-2">
          <button
            onClick={() => handleOAuthSignIn('google')}
            disabled={loading}
            className="w-full px-4 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
          >
            Continue with Google
          </button>
          <button
            onClick={() => handleOAuthSignIn('github')}
            disabled={loading}
            className="w-full px-4 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
          >
            Continue with GitHub
          </button>
          <button
            onClick={() => handleOAuthSignIn('discord')}
            disabled={loading}
            className="w-full px-4 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
          >
            Continue with Discord
          </button>
        </div>
      </div>
    </div>
  )
}
