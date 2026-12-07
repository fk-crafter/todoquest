import { createHmac, timingSafeEqual } from 'node:crypto'
import { createFileRoute } from '@tanstack/react-router'
import type { Session, SessionUser } from '@/lib/auth'

const SESSION_COOKIE = 'tq_session'
const CALLBACK_COOKIE = 'tq_oauth_cb'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30

function getSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    'todoquest-dev-secret'
  )
}

function getBackendUrl(): string {
  return (
    process.env.BACKEND_URL ||
    process.env.VITE_BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    'http://localhost:5001'
  )
}

function signValue(payload: string): string {
  const encoded = Buffer.from(payload, 'utf8').toString('base64url')
  const signature = createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${signature}`
}

function verifyValue(signed: string): string | null {
  const parts = signed.split('.')
  if (parts.length !== 2) return null
  const [encoded, signature] = parts
  const expected = createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(signature)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null
  }

  return Buffer.from(encoded, 'base64url').toString('utf8')
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {}
  return cookieHeader.split(';').reduce<Record<string, string>>((acc, pair) => {
    const idx = pair.indexOf('=')
    if (idx === -1) return acc
    const key = pair.slice(0, idx).trim()
    const val = pair.slice(idx + 1).trim()
    acc[key] = decodeURIComponent(val)
    return acc
  }, {})
}

function buildCookie(
  name: string,
  value: string,
  maxAge: number,
  isSecure: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  if (isSecure) {
    parts.push('Secure')
  }
  return parts.join('; ')
}

function readSessionFromRequest(request: Request): Session | null {
  const cookies = parseCookies(request.headers.get('cookie'))
  const raw = cookies[SESSION_COOKIE]
  if (!raw) return null
  const verified = verifyValue(raw)
  if (!verified) return null
  try {
    const parsed = JSON.parse(verified) as Session
    if (!parsed?.accessToken || !parsed?.user?.id) return null
    return parsed
  } catch {
    return null
  }
}

async function syncSocialUser(profile: {
  email: string
  name?: string | null
  image?: string | null
}): Promise<Session | null> {
  const res = await fetch(`${getBackendUrl()}/api/auth/social`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: profile.email,
      name: profile.name || 'Aventurier',
    }),
  })

  if (!res.ok) return null

  const data = (await res.json()) as {
    access_token?: string
    user?: SessionUser
  }

  if (!data.access_token || !data.user) return null

  return {
    accessToken: data.access_token,
    user: {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      image: data.user.image ?? profile.image ?? null,
      xp: data.user.xp ?? 0,
      level: data.user.level ?? 1,
      gender: data.user.gender,
      isOnboarded: data.user.isOnboarded,
      role: data.user.role,
      class: data.user.class,
    },
  }
}

async function handleGithubCallback(
  code: string,
  redirectUri: string,
): Promise<Session | null> {
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  })

  const tokenData = (await tokenRes.json()) as { access_token?: string }
  if (!tokenData.access_token) return null

  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/json',
    },
  })

  const userData = (await userRes.json()) as {
    email?: string | null
    name?: string | null
    login?: string
    avatar_url?: string | null
  }

  let email = userData.email
  if (!email) {
    const emailsRes = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
    })
    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as Array<{
        email: string
        primary: boolean
        verified: boolean
      }>
      email =
        emails.find((e) => e.primary && e.verified)?.email ||
        emails.find((e) => e.verified)?.email ||
        emails[0]?.email ||
        null
    }
  }

  if (!email) return null

  return syncSocialUser({
    email,
    name: userData.name || userData.login || 'Aventurier',
    image: userData.avatar_url ?? null,
  })
}

async function handleGoogleCallback(
  code: string,
  redirectUri: string,
): Promise<Session | null> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  })

  const tokenData = (await tokenRes.json()) as { access_token?: string }
  if (!tokenData.access_token) return null

  const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  })

  const userData = (await userRes.json()) as {
    email?: string
    name?: string
    picture?: string
  }

  if (!userData.email) return null

  return syncSocialUser({
    email: userData.email,
    name: userData.name || 'Aventurier',
    image: userData.picture ?? null,
  })
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const splat = params._splat || ''
        const url = new URL(request.url)
        const isSecure = url.protocol === 'https:'

        if (splat === 'session') {
          const session = readSessionFromRequest(request)
          return Response.json({ session })
        }

        if (splat === 'signin/github') {
          const callbackUrl = url.searchParams.get('callbackUrl') || '/'
          const redirectUri = `${url.origin}/api/auth/callback/github`
          const authUrl = new URL('https://github.com/login/oauth/authorize')
          authUrl.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID || '')
          authUrl.searchParams.set('redirect_uri', redirectUri)
          authUrl.searchParams.set('scope', 'read:user user:email')

          return new Response(null, {
            status: 302,
            headers: {
              Location: authUrl.toString(),
              'Set-Cookie': buildCookie(CALLBACK_COOKIE, callbackUrl, 600, isSecure),
            },
          })
        }

        if (splat === 'signin/google') {
          const callbackUrl = url.searchParams.get('callbackUrl') || '/'
          const redirectUri = `${url.origin}/api/auth/callback/google`
          const authUrl = new URL(
            'https://accounts.google.com/o/oauth2/v2/auth',
          )
          authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID || '')
          authUrl.searchParams.set('redirect_uri', redirectUri)
          authUrl.searchParams.set('response_type', 'code')
          authUrl.searchParams.set('scope', 'openid email profile')

          return new Response(null, {
            status: 302,
            headers: {
              Location: authUrl.toString(),
              'Set-Cookie': buildCookie(CALLBACK_COOKIE, callbackUrl, 600, isSecure),
            },
          })
        }

        if (splat === 'callback/github' || splat === 'callback/google') {
          const code = url.searchParams.get('code')
          const cookies = parseCookies(request.headers.get('cookie'))
          const callbackUrl = cookies[CALLBACK_COOKIE] || '/'
          const provider = splat === 'callback/github' ? 'github' : 'google'
          const redirectUri = `${url.origin}/api/auth/callback/${provider}`

          if (!code) {
            return new Response(null, {
              status: 302,
              headers: { Location: '/fr/auth' },
            })
          }

          const session =
            provider === 'github'
              ? await handleGithubCallback(code, redirectUri)
              : await handleGoogleCallback(code, redirectUri)

          if (!session) {
            return new Response(null, {
              status: 302,
              headers: { Location: '/fr/auth' },
            })
          }

          const headers = new Headers({ Location: callbackUrl })
          headers.append(
            'Set-Cookie',
            buildCookie(
              SESSION_COOKIE,
              signValue(JSON.stringify(session)),
              MAX_AGE_SECONDS,
              isSecure,
            ),
          )
          headers.append(
            'Set-Cookie',
            buildCookie(CALLBACK_COOKIE, '', 0, isSecure),
          )

          return new Response(null, { status: 302, headers })
        }

        return Response.json({ error: 'Route non trouvée' }, { status: 404 })
      },

      POST: async ({ request, params }) => {
        const splat = params._splat || ''
        const url = new URL(request.url)
        const isSecure = url.protocol === 'https:'

        if (splat === 'session') {
          const body = (await request.json()) as { session?: Session | null }
          if (!body.session?.accessToken || !body.session.user?.id) {
            return Response.json(
              { error: 'Session invalide' },
              { status: 400 },
            )
          }
          return Response.json(
            { ok: true },
            {
              headers: {
                'Set-Cookie': buildCookie(
                  SESSION_COOKIE,
                  signValue(JSON.stringify(body.session)),
                  MAX_AGE_SECONDS,
                  isSecure,
                ),
              },
            },
          )
        }

        if (splat === 'signout') {
          return Response.json(
            { ok: true },
            {
              headers: {
                'Set-Cookie': buildCookie(SESSION_COOKIE, '', 0, isSecure),
              },
            },
          )
        }

        return Response.json({ error: 'Route non trouvée' }, { status: 404 })
      },
    },
  },
})
