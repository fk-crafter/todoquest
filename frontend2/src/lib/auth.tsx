import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { BACKEND_URL } from '@/lib/utils'

export interface SessionUser {
  id: string
  name?: string | null
  email?: string | null
  image?: string | null
  xp: number
  level: number
  gender?: string
  isOnboarded?: boolean
  role?: string
  class?: string
}

export interface Session {
  user: SessionUser
  accessToken: string
}

export type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface SignInOptions {
  redirect?: boolean
  callbackUrl?: string
  email?: string
  password?: string
}

export interface SignInResult {
  error?: string
  ok: boolean
  status: number
  url?: string | null
}

export interface SignOutOptions {
  redirect?: boolean
  callbackUrl?: string
}

interface SessionContextValue {
  data: Session | null
  status: SessionStatus
  update: (data?: Partial<Session>) => Promise<Session | null>
}

const STORAGE_KEY = 'todoquest_session'
const SESSION_EVENT = 'todoquest:session-change'

function readStoredSession(): Session | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if (!parsed?.accessToken || !parsed?.user?.id) return null
    return parsed
  } catch {
    return null
  }
}

function writeStoredSession(session: Session | null) {
  if (typeof window === 'undefined') return
  if (session) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } else {
    window.localStorage.removeItem(STORAGE_KEY)
  }
  window.dispatchEvent(
    new CustomEvent<Session | null>(SESSION_EVENT, { detail: session }),
  )
}

async function fetchServerOAuthSession(): Promise<Session | null> {
  if (typeof window === 'undefined') return null
  try {
    const res = await fetch('/api/auth/session', {
      credentials: 'include',
    })
    if (!res.ok) return null
    const data = (await res.json()) as { session?: Session | null }
    if (data?.session?.accessToken && data.session.user?.id) {
      return data.session
    }
    return null
  } catch {
    return null
  }
}

const SessionContext = createContext<SessionContextValue>({
  data: null,
  status: 'loading',
  update: async () => null,
})

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<SessionStatus>('loading')

  useEffect(() => {
    let cancelled = false

    const hydrate = async () => {
      let current = readStoredSession()
      const oauthSession = await fetchServerOAuthSession()

      if (oauthSession) {
        current = oauthSession
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(oauthSession))
        }
      }

      if (cancelled) return

      if (!current) {
        setSession(null)
        setStatus('unauthenticated')
        return
      }

      setSession(current)
      setStatus('authenticated')

      try {
        const res = await fetch(`${BACKEND_URL}/api/users/me`, {
          headers: {
            Authorization: `Bearer ${current.accessToken}`,
          },
        })

        if (cancelled) return

        if (res.status === 401) {
          writeStoredSession(null)
          setSession(null)
          setStatus('unauthenticated')
          return
        }

        if (res.ok) {
          const freshUser = (await res.json()) as Partial<SessionUser>
          const refreshed: Session = {
            ...current,
            user: {
              ...current.user,
              id: freshUser.id ?? current.user.id,
              name: freshUser.name ?? current.user.name,
              email: freshUser.email ?? current.user.email,
              image: freshUser.image ?? current.user.image,
              xp: freshUser.xp ?? current.user.xp,
              level: freshUser.level ?? current.user.level,
              gender: freshUser.gender ?? current.user.gender,
              isOnboarded: freshUser.isOnboarded ?? current.user.isOnboarded,
              role: freshUser.role ?? current.user.role,
              class: freshUser.class ?? current.user.class,
            },
          }
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed))
          }
          setSession(refreshed)
        }
      } catch {
        return
      }
    }

    void hydrate()

    const handleSessionEvent = (event: Event) => {
      const custom = event as CustomEvent<Session | null>
      const next = custom.detail ?? null
      setSession(next)
      setStatus(next ? 'authenticated' : 'unauthenticated')
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const next = readStoredSession()
      setSession(next)
      setStatus(next ? 'authenticated' : 'unauthenticated')
    }

    window.addEventListener(SESSION_EVENT, handleSessionEvent)
    window.addEventListener('storage', handleStorage)

    return () => {
      cancelled = true
      window.removeEventListener(SESSION_EVENT, handleSessionEvent)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const update = useCallback(
    async (patch?: Partial<Session>): Promise<Session | null> => {
      const base = session ?? readStoredSession()
      if (!base) return null

      const updated: Session = {
        ...base,
        ...patch,
        user: {
          ...base.user,
          ...(patch?.user ?? {}),
        },
      }

      writeStoredSession(updated)
      setSession(updated)
      setStatus('authenticated')

      try {
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ session: updated }),
        })
      } catch {
        return updated
      }

      return updated
    },
    [session],
  )

  const value = useMemo<SessionContextValue>(
    () => ({
      data: session,
      status,
      update,
    }),
    [session, status, update],
  )

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  return useContext(SessionContext)
}

export async function signIn(
  provider: 'credentials' | 'github' | 'google' | string,
  options?: SignInOptions,
): Promise<SignInResult | undefined> {
  if (provider === 'github' || provider === 'google') {
    if (typeof window !== 'undefined') {
      const callbackUrl = options?.callbackUrl || '/'
      window.location.href = `/api/auth/signin/${provider}?callbackUrl=${encodeURIComponent(callbackUrl)}`
    }
    return undefined
  }

  if (!options?.email || !options?.password) {
    return {
      ok: false,
      status: 400,
      error: 'Identifiants manquants',
    }
  }

  try {
    const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: options.email,
        password: options.password,
      }),
    })

    const data = (await res.json()) as {
      access_token?: string
      message?: string
      user?: SessionUser
    }

    if (!res.ok || !data.access_token || !data.user) {
      return {
        ok: false,
        status: res.status || 401,
        error: data.message || 'Identifiants invalides',
      }
    }

    const nextSession: Session = {
      accessToken: data.access_token,
      user: {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        image: data.user.image,
        xp: data.user.xp ?? 0,
        level: data.user.level ?? 1,
        gender: data.user.gender,
        isOnboarded: data.user.isOnboarded,
        role: data.user.role,
        class: data.user.class,
      },
    }

    writeStoredSession(nextSession)

    try {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ session: nextSession }),
      })
    } catch {
      void 0
    }

    if (options.redirect !== false && typeof window !== 'undefined') {
      window.location.href = options.callbackUrl || '/'
    }

    return {
      ok: true,
      status: 200,
      url: options.callbackUrl || null,
    }
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'Impossible de contacter le serveur',
    }
  }
}

export async function signOut(options?: SignOutOptions): Promise<void> {
  writeStoredSession(null)

  try {
    await fetch('/api/auth/signout', {
      method: 'POST',
      credentials: 'include',
    })
  } catch {
    void 0
  }

  if (options?.redirect !== false && typeof window !== 'undefined') {
    window.location.href = options?.callbackUrl || '/'
  }
}
