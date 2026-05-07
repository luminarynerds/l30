/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useRef, useCallback, useEffect } from 'react'

/**
 * Generates an urgent alarm tone using Web Audio API.
 * Two-tone pattern (800Hz/600Hz alternating) loops until stopped.
 */
export function useAlertAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscillatorRef = useRef<OscillatorNode | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isPlayingRef = useRef(false)

  const start = useCallback(() => {
    if (isPlayingRef.current) return
    isPlayingRef.current = true

    const ctx = new AudioContext()
    audioCtxRef.current = ctx

    const gain = ctx.createGain()
    gain.gain.value = 0.3
    gain.connect(ctx.destination)

    const osc = ctx.createOscillator()
    osc.type = 'square'
    osc.frequency.value = 800
    osc.connect(gain)
    osc.start()
    oscillatorRef.current = osc

    let high = true
    intervalRef.current = setInterval(() => {
      if (oscillatorRef.current) {
        high = !high
        oscillatorRef.current.frequency.value = high ? 800 : 600
      }
    }, 500)
  }, [])

  const stop = useCallback(() => {
    isPlayingRef.current = false
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (oscillatorRef.current) {
      oscillatorRef.current.stop()
      oscillatorRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  return { start, stop, isPlaying: isPlayingRef.current }
}
