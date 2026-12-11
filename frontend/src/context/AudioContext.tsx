import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

type AudioContextType = {
  isPlaying: boolean
  volume: number
  toggleMusic: () => void
  stopMusic: () => void
  setMusicSource: (src: string) => void
  setVolume: (vol: number) => void
  playSfx: (src: string) => void
}

const AUDIO_ENABLED_KEY = 'todoquest_audio_enabled'
const AUDIO_VOLUME_KEY = 'todoquest_audio_volume'

const AudioContext = createContext<AudioContextType | undefined>(undefined)

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const isPlayingRef = useRef(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [source, setSource] = useState('/title-sound.wav')
  const [volume, setVolumeState] = useState(0.5)

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  useEffect(() => {
    const nav = navigator as Navigator & {
      audioSession?: { type: string }
    }
    if (nav.audioSession) {
      try {
        nav.audioSession.type = 'ambient'
      } catch {}
    }

    const savedEnabled = localStorage.getItem(AUDIO_ENABLED_KEY)
    const savedVolume = localStorage.getItem(AUDIO_VOLUME_KEY)

    if (savedVolume !== null) {
      const parsed = Number(savedVolume)
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        setVolumeState(parsed)
      }
    }

    if (savedEnabled === 'true') {
      setIsPlaying(true)
    }
  }, [])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    const audio = new Audio(source)
    audio.loop = true
    audio.volume = volume
    audioRef.current = audio

    if (isPlayingRef.current) {
      audio.play().catch(() => {})
    }

    return () => {
      audio.pause()
    }
  }, [source])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume
    }
  }, [volume])

  useEffect(() => {
    if (!audioRef.current) return

    if (!isPlaying) {
      audioRef.current.pause()
      return
    }

    let cleanupUnlock: (() => void) | undefined

    audioRef.current.play().catch(() => {
      const unlock = () => {
        if (isPlayingRef.current && audioRef.current) {
          audioRef.current.play().catch(() => {})
        }
        window.removeEventListener('pointerdown', unlock)
        window.removeEventListener('keydown', unlock)
      }
      window.addEventListener('pointerdown', unlock, { once: true })
      window.addEventListener('keydown', unlock, { once: true })
      cleanupUnlock = () => {
        window.removeEventListener('pointerdown', unlock)
        window.removeEventListener('keydown', unlock)
      }
    })

    return () => {
      cleanupUnlock?.()
    }
  }, [isPlaying])

  const setVolume = (vol: number) => {
    setVolumeState(vol)
    localStorage.setItem(AUDIO_VOLUME_KEY, String(vol))
  }

  const toggleMusic = () => {
    setIsPlaying((prev) => {
      const next = !prev
      localStorage.setItem(AUDIO_ENABLED_KEY, String(next))
      return next
    })
  }

  const stopMusic = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }

  const setMusicSource = (src: string) => {
    if (source === src) return
    setSource(src)
  }

  const playSfx = (src: string) => {
    if (!isPlaying || volume <= 0) return
    const sfx = new Audio(src)
    sfx.volume = volume
    sfx.play().catch(() => {})
  }

  return (
    <AudioContext.Provider
      value={{
        isPlaying,
        toggleMusic,
        stopMusic,
        setMusicSource,
        volume,
        setVolume,
        playSfx,
      }}
    >
      {children}
    </AudioContext.Provider>
  )
}

export const useAudio = () => {
  const context = useContext(AudioContext)
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider')
  }
  return context
}
