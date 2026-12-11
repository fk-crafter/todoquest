import { useGSAP } from '@gsap/react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Gamepad2 } from 'lucide-react'
import { useRef } from 'react'
import FaqSection from '@/components/FaqSection'
import Hero from '@/components/Hero'
import HowItWorksSection from '@/components/HowItWorksSection'
import ProblemSection from '@/components/ProblemSection'
import SocialProofSection from '@/components/SocialProofSection'
import { useAudio } from '@/context/AudioContext'
import { useSession } from '@/lib/auth'
import { useLocale, useTranslations } from '@/lib/i18n'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

export const Route = createFileRoute('/$locale/')({
  component: Home,
})

function Home() {
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const locale = useLocale()
  const { status } = useSession()
  const { playSfx } = useAudio()
  const tLanding = useTranslations('Landing')

  useGSAP(
    () => {
      const sections = gsap.utils.toArray<HTMLElement>('.reveal-section')

      sections.forEach((section) => {
        gsap.from(section, {
          y: 60,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        })
      })
    },
    { scope: containerRef },
  )

  const handleStart = () => {
    playSfx('/click-sound.wav')
    setTimeout(() => {
      if (status === 'authenticated') {
        void navigate({ to: `/${locale}/tasks` })
      } else {
        void navigate({ to: `/${locale}/auth` })
      }
    }, 200)
  }

  return (
    <main ref={containerRef} className="relative w-full">
      <div className="sticky top-0 h-screen w-full z-0">
        <Hero />
      </div>

      <div className="relative z-10 bg-gray-900 min-h-screen rounded-t-[3rem] shadow-[0_-20px_50px_rgba(0,0,0,0.7)] border-t-4 border-gray-700 px-6 py-24">
        <div className="max-w-5xl mx-auto flex flex-col gap-32">
          <ProblemSection />
          <HowItWorksSection />
          <SocialProofSection />
          <FaqSection />

          <section className="reveal-section flex flex-col items-center justify-center text-center py-12 border-t border-gray-800 px-4">
            <h2 className="text-xl md:text-3xl font-bold mb-8 text-white font-press">
              {tLanding('readyTitle')}
            </h2>
            <button
              onClick={handleStart}
              className="px-4 py-4 text-sm md:text-xl cursor-pointer bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg border-4 border-black shadow-[6px_6px_0px_black] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0px_black] transition-all flex items-center justify-center gap-3 font-press whitespace-nowrap"
            >
              <Gamepad2 className="w-6 h-6 md:w-8 md:h-8" />
              {tLanding('bottomCta')}
            </button>
          </section>
        </div>
      </div>
    </main>
  )
}
