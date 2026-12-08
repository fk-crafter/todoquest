import { useQuery } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { useSession } from '@/lib/auth'
import { BACKEND_URL } from '@/lib/utils'

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession()

  const fetchTheme = async () => {
    if (!session?.accessToken) return null

    const res = await fetch(`${BACKEND_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    })
    return res.json()
  }

  const { data: user } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchTheme,
    enabled: !!session?.accessToken,
  })

  useEffect(() => {
    const root = document.documentElement

    if (user?.equippedTheme) {
      root.setAttribute('data-theme', user.equippedTheme)
    } else {
      root.removeAttribute('data-theme')
    }
  }, [user?.equippedTheme])

  return <>{children}</>
}
