import type { ReactNode } from 'react'
import { SessionProvider } from '@/lib/auth'

export default function SessionWrapper({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
