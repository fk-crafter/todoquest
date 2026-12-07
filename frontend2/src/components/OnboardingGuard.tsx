import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'
import { useSession } from '@/lib/auth'
import { useLocale } from '@/lib/i18n'

export default function OnboardingGuard({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()
  const navigate = useNavigate()
  const locale = useLocale()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    if (status === 'loading') return

    if (session?.user) {
      const { isOnboarded, level, xp } = session.user
      const isNewUser = level <= 1 && xp === 0

      if (
        isOnboarded === false &&
        isNewUser &&
        !pathname.endsWith('/onboarding')
      ) {
        void navigate({ to: `/${locale}/onboarding` })
      }
    }
  }, [session, status, pathname, navigate, locale])

  return <>{children}</>
}
