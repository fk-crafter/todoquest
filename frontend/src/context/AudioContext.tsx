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

const AudioContext = createContext<AudioContextType | undefined>(undefined)

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [source, setSource] = useState('/title-sound.wav')
  const [volume, setVolume] = useState(0.5)

  useEffect(() => {
    const nav = navigator as Navigator & {
      audioSession?: { type: string }
    }
    if (nav.audioSession) {
      try {
        nav.audioSession.type = 'ambient'
      } catch {}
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

    if (isPlaying) {
      audio
        .play()
        .then(() => {})
        .catch((err) => console.log('Autoplay blocked:', err))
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

    if (isPlaying) {
      audioRef.current.play().catch((err) => console.log('Play error', err))
    } else {
      audioRef.current.pause()
    }
  }, [isPlaying])

  const toggleMusic = () => {
    setIsPlaying(!isPlaying)
  }

  const stopMusic = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      setIsPlaying(false)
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
