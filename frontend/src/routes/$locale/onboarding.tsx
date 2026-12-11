import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAudio } from '@/context/AudioContext'
import { useSession } from '@/lib/auth'
import { useLocale, useTranslations } from '@/lib/i18n'
import { BACKEND_URL } from '@/lib/utils'

const onboardingSchema = z.object({
  pseudo: z
    .string()
    .min(2, 'Le pseudo doit faire au moins 2 caractères')
    .max(15, 'Le pseudo est trop long (max 15)')
    .regex(/^[a-zA-Z0-9_]+$/, 'Caractères alphanumériques seulement'),
})

type OnboardingForm = z.infer<typeof onboardingSchema>

export const Route = createFileRoute('/$locale/onboarding')({
  component: OnboardingPage,
})

function OnboardingPage() {
  const t = useTranslations('Onboarding')
  const locale = useLocale()
  const { data: session, update } = useSession()
  const navigate = useNavigate()
  const { playSfx } = useAudio()
  const [step, setStep] = useState(1)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    mode: 'onChange',
  })

  const pseudoValue = watch('pseudo')

  useEffect(() => {
    if (session?.user?.name) {
      setValue('pseudo', session.user.name)
    }
  }, [session, setValue])

  const playSound = () => {
    playSfx('/click-sound.wav')
  }

  const mutation = useMutation({
    mutationFn: async ({
      name,
      gender,
    }: {
      name: string
      gender: 'male' | 'female'
    }) => {
      const avatarImage =
        gender === 'male' ? 'char-male.png' : 'char-female.png'

      const res = await fetch(`${BACKEND_URL}/api/users/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.accessToken}`,
        },
        body: JSON.stringify({
          name,
          gender,
          image: avatarImage,
          isOnboarded: true,
        }),
      })

      if (!res.ok) throw new Error(t('errors.saveFailed'))

      if (session) {
        await update({
          ...session,
          user: {
            ...session.user,
            name,
            gender,
            image: avatarImage,
            isOnboarded: true,
          },
        })
      }
    },
    onSuccess: () => {
      void navigate({ to: `/${locale}/tasks` })
    },
    onError: (error) => {
      console.error('Erreur onboarding:', error)
      alert(t('errors.alert'))
    },
  })

  const handleNextStep = () => {
    playSound()
    setStep(2)
  }

  const handleFinish = (gender: 'male' | 'female') => {
    playSound()
    mutation.mutate({ name: pseudoValue, gender })
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white font-press flex flex-col items-center justify-center p-4">
      <div className="bg-gray-800 border-4 border-gray-600 p-8 rounded-xl shadow-2xl w-full max-w-md relative transition-all">
        <div className="flex justify-center mb-6 gap-2">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-2 w-1/2 rounded transition-colors duration-300 ${
                step >= s ? 'bg-yellow-400' : 'bg-gray-700'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <form
            onSubmit={handleSubmit(handleNextStep)}
            className="space-y-6 animate-fadeIn"
          >
            <h1 className="text-2xl text-yellow-400 text-center">
              {t('step1.title')}
            </h1>

            <div className="space-y-2">
              <input
                {...register('pseudo')}
                type="text"
                placeholder={t('step1.placeholder')}
                className="w-full bg-gray-900 border-2 border-gray-600 rounded p-4 text-center text-xl text-white focus:border-yellow-400 focus:outline-none placeholder-gray-600 transition-colors"
              />
              {errors.pseudo && (
                <p className="text-red-400 text-xs text-center">
                  {errors.pseudo.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!isValid}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded font-bold shadow-[0_4px_0_rgb(0,0,0,0.5)] active:shadow-none active:translate-y-1 transition-all"
            >
              {t('step1.nextButton')}
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <button
              className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors"
              onClick={() => {
                playSound()
                setStep(1)
              }}
              type="button"
            >
              <ArrowLeft size={24} />
            </button>

            <h1 className="text-2xl text-yellow-400 text-center mt-2">
              {t('step2.title')}
            </h1>

            <div className="grid grid-cols-2 gap-4">
              <CharacterCard
                gender="male"
                imgSrc="/char-male.png"
                label={t('step2.male')}
                colorClass="text-blue-400"
                borderColorClass="hover:border-blue-500"
                onClick={() => handleFinish('male')}
                isLoading={mutation.isPending}
              />

              <CharacterCard
                gender="female"
                imgSrc="/char-female.png"
                label={t('step2.female')}
                colorClass="text-pink-400"
                borderColorClass="hover:border-pink-500"
                onClick={() => handleFinish('female')}
                isLoading={mutation.isPending}
              />
            </div>

            {mutation.isPending && (
              <div className="flex items-center justify-center gap-2 text-gray-400 text-xs animate-pulse">
                <Loader2 className="animate-spin" size={16} />
                {t('step2.creating')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function CharacterCard({
  imgSrc,
  label,
  colorClass,
  borderColorClass,
  onClick,
  isLoading,
  gender,
}: {
  imgSrc: string
  label: string
  colorClass: string
  borderColorClass: string
  onClick: () => void
  isLoading: boolean
  gender: string
}) {
  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      className={`group p-4 rounded-xl border-4 border-gray-700 bg-gray-900 ${borderColorClass} hover:bg-gray-800 transition-all flex flex-col items-center gap-3 relative overflow-hidden`}
    >
      <div className="w-full aspect-square bg-gray-800 rounded-lg overflow-hidden border-2 border-gray-600 group-hover:scale-105 transition-transform relative">
        <img
          src={imgSrc}
          alt={gender}
          className="w-full h-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
      <span className={`font-bold ${colorClass} text-lg`}>{label}</span>
      {isLoading && <div className="absolute inset-0 bg-black/50 z-10" />}
    </button>
  )
}
