"use client"

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Brand } from "@/components/market-shell"
import { marketRedirect } from '@/lib/redirect'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

function LoginForm() {
  const router = useRouter()
  const search = useSearchParams()
  const redirect = marketRedirect(search.get('redirect'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const registered = search.get('registered') === '1'

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || 'Login failed')
      }
      router.push(redirect)
      router.refresh()
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Login failed'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-svh flex items-center justify-center p-4">
      <Card className="auth w-full max-w-sm">
        <CardHeader>
          <Brand />
          <CardTitle className="pt-4 text-2xl">Login</CardTitle>
        </CardHeader>
        <CardContent>
          {registered && (
            <div className="mb-3 text-sm text-emerald-600">Registration successful. Please login.</div>
          )}
          {error && (
            <div className="mb-3 text-sm text-red-600">{error}</div>
          )}
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label className="block text-sm mb-1">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm mb-1">Password</label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
            <div className="text-sm text-center">
              No account?{' '}
              <Link className="underline" href={`/register?redirect=${encodeURIComponent(redirect)}`}>
                Register
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-svh flex items-center justify-center p-4">Loading...</div>}>
      <LoginForm />
    </Suspense>
  )
}
