import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAudio } from '@/context/AudioContext'
import { useLocale, useTranslations } from '@/lib/i18n'
import { BACKEND_URL } from '@/lib/utils'

const registerSchema = z.object({
  name: z.string().min(2, 'Le pseudo doit faire au moins 2 caractères'),
  email: z.string().email("Format d'email invalide"),
  password: z
    .string()
    .min(6, 'Le mot de passe doit faire au moins 6 caractères'),
})

type RegisterFormData = z.infer<typeof registerSchema>

export const Route = createFileRoute('/$locale/register')({
  component: RegisterPage,
})

function RegisterPage() {
  const t = useTranslations('Register')
  const locale = useLocale()
  const navigate = useNavigate()
  const { playSfx } = useAudio()
  const [error, setError] = useState('')
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterFormData) => {
    setError('')

    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, locale }),
      })

      const resData = (await res.json()) as { message?: string }

      if (!res.ok) {
        throw new Error(resData.message || t('errors.failed'))
      }

      setShowSuccessModal(true)
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError(t('errors.unknown'))
      }
    }
  }

  const playSound = () => {
    playSfx('/click-sound.wav')
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen relative p-4">
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-center">
        {t('title')}
      </h1>

      {error && (
        <p className="text-red-400 mb-4 font-bold text-center">{error}</p>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4 bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-xs md:w-80"
      >
        <div className="flex flex-col gap-1">
          <input
            type="text"
            placeholder={t('form.name')}
            {...register('name')}
            className="p-2 rounded bg-gray-700 text-white w-full"
          />
          {errors.name && (
            <span className="text-red-400 text-xs">{errors.name.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <input
            type="email"
            placeholder={t('form.email')}
            {...register('email')}
            className="p-2 rounded bg-gray-700 text-white w-full"
          />
          {errors.email && (
            <span className="text-red-400 text-xs">{errors.email.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <input
            type="password"
            placeholder={t('form.password')}
            {...register('password')}
            className="p-2 rounded bg-gray-700 text-white w-full"
          />
          {errors.password && (
            <span className="text-red-400 text-xs">
              {errors.password.message}
            </span>
          )}
        </div>

        <button
          onClick={playSound}
          type="submit"
          disabled={isSubmitting}
          className="p-2 bg-green-500 hover:bg-green-600 rounded text-white font-bold w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? t('form.submitting') : t('form.submit')}
        </button>
      </form>

      <p className="mt-4 text-gray-300 text-center">
        {t('footer.hasAccount')}{' '}
        <span
          onClick={() => {
            playSound()
            void navigate({ to: `/${locale}/auth` })
          }}
          className="text-blue-400 cursor-pointer hover:underline whitespace-nowrap"
        >
          {t('footer.login')}
        </span>
      </p>

      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 text-white p-6 rounded-lg shadow-lg w-full max-w-md text-center border border-gray-600">
            <h2 className="text-2xl font-bold mb-4 text-green-400">
              {t('modal.success')}
            </h2>
            <p className="mb-4 leading-relaxed text-gray-300">
              {t('modal.sentTo', { email: getValues('email') })}
            </p>
            <p className="text-sm text-gray-400 mb-6 italic">
              {t('modal.instruction')}
            </p>

            <button
              onClick={() => void navigate({ to: `/${locale}/auth` })}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded text-white font-bold w-full transition-colors"
            >
              {t('modal.backToLogin')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
