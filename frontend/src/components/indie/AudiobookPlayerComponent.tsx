/**
 * Audiobook Player Component
 * HTML5 audio player with custom controls and playback tracking
 */

import { useEffect, useRef, useState, useCallback } from 'react'
import { Play, Pause, SkipBack, SkipForward, Volume2, Settings2 } from 'lucide-react'
import { formatDuration, updatePlaybackPosition } from '@/api/indie-audiobook-api'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

interface AudiobookPlayerProps {
  borrowId: number
  streamUrl: string
  initialPosition?: number
  duration?: number | null
  chapters?: Array<{ title: string; start_time_seconds: number; duration_seconds: number }>
  onComplete?: () => void
  autoSaveInterval?: number // milliseconds, default 30000 (30 seconds)
}

export function AudiobookPlayerComponent({
  borrowId,
  streamUrl,
  initialPosition = 0,
  duration,
  chapters = [],
  onComplete,
  autoSaveInterval = 30000,
}: AudiobookPlayerProps) {
  const { t } = useTranslation()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(initialPosition)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const saveIntervalRef = useRef<NodeJS.Timeout>()

  // Mutation for saving playback position
  const savePositionMutation = useMutation({
    mutationFn: (position: number) => updatePlaybackPosition(borrowId, position),
    onError: () => {
      // Silent fail - don't annoy user with save errors
    },
  })

  // Auto-save playback position
  useEffect(() => {
    saveIntervalRef.current = setInterval(() => {
      if (isPlaying && audioRef.current) {
        savePositionMutation.mutate(Math.floor(audioRef.current.currentTime))
      }
    }, autoSaveInterval)

    return () => {
      if (saveIntervalRef.current) {
        clearInterval(saveIntervalRef.current)
      }
    }
  }, [borrowId, isPlaying, autoSaveInterval, savePositionMutation])

  // Resume from saved position
  useEffect(() => {
    if (audioRef.current && initialPosition > 0) {
      audioRef.current.currentTime = initialPosition
    }
  }, [initialPosition])

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return

    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play().catch(() => {
        toast.error(t('components.indie.audiobookPlayer.failedToPlayAudio'))
      })
    }
    setIsPlaying(!isPlaying)
  }, [isPlaying])

  const skip = useCallback((seconds: number) => {
    if (!audioRef.current) return
    audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime + seconds)
  }, [])

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)

      // Check for completion (>95%)
      if (duration && audioRef.current.currentTime / duration > 0.95) {
        onComplete?.()
      }
    }
  }, [duration, onComplete])

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value)
    setVolume(vol)
    if (audioRef.current) {
      audioRef.current.volume = vol
    }
  }

  const handlePlaybackRateChange = (rate: number) => {
    setPlaybackRate(rate)
    if (audioRef.current) {
      audioRef.current.playbackRate = rate
    }
  }

  const toggleMute = () => {
    if (!audioRef.current) return
    if (isMuted) {
      audioRef.current.volume = volume
      setIsMuted(false)
    } else {
      audioRef.current.volume = 0
      setIsMuted(true)
    }
  }

  const completionPercentage = duration ? (currentTime / duration) * 100 : 0

  return (
    <div className="audiobook-player bg-brand-cream dark:bg-earth-800 rounded-lg p-6 space-y-4 border border-brand-border dark:border-earth-700">
      <audio
        ref={audioRef}
        src={streamUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => {
          setIsPlaying(false)
          onComplete?.()
        }}
        onLoadedMetadata={() => {
          if (initialPosition > 0 && audioRef.current) {
            audioRef.current.currentTime = initialPosition
          }
        }}
        preload="metadata"
        crossOrigin="anonymous"
      />

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="relative h-2 bg-brand-dark/10 dark:bg-earth-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-accent transition-all duration-100"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={(e) => {
            const time = parseFloat(e.target.value)
            if (audioRef.current) {
              audioRef.current.currentTime = time
              setCurrentTime(time)
            }
          }}
          className="w-full h-1 bg-brand-border dark:bg-earth-700 rounded-lg appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, var(--accent-orange) 0%, var(--accent-orange) ${completionPercentage}%, var(--border-light) ${completionPercentage}%, var(--border-light) 100%)`,
          }}
        />
        <div className="flex justify-between text-xs text-brand-dark/70 dark:text-brand-cream/70">
          <span>{formatDuration(Math.floor(currentTime))}</span>
          <span>{duration ? formatDuration(Math.floor(duration)) : '--:--'}</span>
        </div>
      </div>

      {/* Completion Percentage */}
      <div className="text-center text-sm font-medium text-brand-dark dark:text-brand-cream">
        {Math.round(completionPercentage)}% complete
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        {/* Skip Back */}
        <button
          onClick={() => skip(-15)}
          className="p-2 hover:bg-brand-dark/10 dark:hover:bg-earth-700 rounded-lg transition-colors"
          title={t('components.indie.audiobookPlayer.skipSecondsBackShiftLeft')}
        >
          <SkipBack className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
        </button>

        {/* Play/Pause */}
        <button
          onClick={togglePlay}
          className="p-3 bg-brand-accent text-white rounded-full hover:bg-brand-accent/90 transition-colors shadow-md"
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        >
          {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
        </button>

        {/* Skip Forward */}
        <button
          onClick={() => skip(15)}
          className="p-2 hover:bg-brand-dark/10 dark:hover:bg-earth-700 rounded-lg transition-colors"
          title={t('components.indie.audiobookPlayer.skipSecondsForwardShiftRight')}
        >
          <SkipForward className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
        </button>
      </div>

      {/* Settings */}
      <div className="flex items-center justify-between gap-4 pt-2 border-t border-brand-border dark:border-earth-700">
        {/* Speed Control */}
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-brand-dark dark:text-brand-cream" />
          <select
            value={playbackRate}
            onChange={(e) => handlePlaybackRateChange(parseFloat(e.target.value))}
            className="text-sm px-2 py-1 rounded bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 text-brand-dark dark:text-brand-cream"
          >
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1">1x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
        </div>

        {/* Volume Control */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="p-1 hover:bg-brand-dark/10 dark:hover:bg-earth-700 rounded transition-colors"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            <Volume2 className={`w-4 h-4 ${isMuted ? 'opacity-50' : 'text-brand-dark dark:text-brand-cream'}`} />
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-20 h-1 bg-brand-border dark:bg-earth-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Chapter Select */}
        {chapters.length > 0 && (
          <select
            onChange={(e) => {
              const time = parseFloat(e.target.value)
              if (audioRef.current) {
                audioRef.current.currentTime = time
                setCurrentTime(time)
              }
            }}
            className="text-sm px-2 py-1 rounded bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 text-brand-dark dark:text-brand-cream"
          >
            <option value="">Chapters</option>
            {chapters.map((ch, i) => (
              <option key={i} value={ch.start_time_seconds}>
                {ch.title}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  )
}
