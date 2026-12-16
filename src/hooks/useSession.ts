"use client"

import { createContext, useContext, useEffect, useState } from 'react'

export type SessionUser = { id: string; email: string }

export function useSessionState() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const res = await fetch('/api/auth/session', { cache: 'no-store' })
        if (!cancelled) {
          if (res.ok) {
            const data = await res.json()
            setUser(data.user)
          } else {
            setUser(null)
          }
        }
      } catch {
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  return { user, loading, setUser }
}


export const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error("Session provider missing")
  return session
}
