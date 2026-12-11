import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import { Toaster } from 'react-hot-toast'
import MusicToggleButton from '@/components/MusicToggleButton'
import OnboardingGuard from '@/components/OnboardingGuard'
import QueryProvider from '@/components/QueryProvider'
import RegisterServiceWorker from '@/components/RegisterServiceWorker'
import SessionWrapper from '@/components/SessionWrapper'
import ThemeProvider from '@/components/ThemeProvider'
import { AudioProvider } from '@/context/AudioContext'
import { TutorialProvider } from '@/context/TutorialContext'
import { I18nProvider, normalizeLocale } from '@/lib/i18n'
import stylesCss from '../styles.css?url'

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
      <h1 className="text-2xl font-bold">404 - Page not found</h1>
    </div>
  )
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content:
          'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
      },
      { name: 'theme-color', content: '#111827' },
      { title: 'TodoQuest' },
      {
        name: 'description',
        content: 'Transforme tes tâches en aventures RPG !',
      },
      { name: 'application-name', content: 'TodoQuest' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      {
        name: 'apple-mobile-web-app-status-bar-style',
        content: 'black-translucent',
      },
      { name: 'apple-mobile-web-app-title', content: 'TodoQuest' },
      { property: 'og:site_name', content: 'TodoQuest' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: '/og-image.png' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: '/og-image.png' },
    ],
    links: [
      { rel: 'stylesheet', href: stylesCss },
      { rel: 'manifest', href: '/manifest.json' },
      { rel: 'icon', href: '/favicon.png' },
      { rel: 'apple-touch-icon', href: '/icon-192.png' },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
})

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const firstSegment = pathname.split('/').filter(Boolean)[0]
  const locale = normalizeLocale(firstSegment)

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body
        className="bg-gray-900 text-white min-h-screen font-press"
        suppressHydrationWarning
      >
        <I18nProvider locale={locale}>
          <AudioProvider>
            <MusicToggleButton />
            <SessionWrapper>
              <QueryProvider>
                <ThemeProvider>
                  <TutorialProvider>
                    <OnboardingGuard>
                      <Outlet />
                    </OnboardingGuard>
                  </TutorialProvider>
                </ThemeProvider>
              </QueryProvider>
            </SessionWrapper>
          </AudioProvider>
          <RegisterServiceWorker />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3500,
              style: {
                background: '#111827',
                color: '#f3f4f6',
                border: '1px solid #374151',
                borderRadius: '12px',
                padding: '12px 16px',
                fontSize: '12px',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
              },
              success: {
                style: {
                  border: '1px solid rgba(34, 197, 94, 0.45)',
                },
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#111827',
                },
              },
              error: {
                style: {
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                },
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#111827',
                },
              },
            }}
          />
        </I18nProvider>
        <Scripts />
      </body>
    </html>
  )
}
