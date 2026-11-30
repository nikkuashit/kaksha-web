/**
 * ConfettiCelebration Component
 * Success animation using canvas-confetti
 * Bursts from center with school colors
 */

import { useEffect } from 'react'
import confetti from 'canvas-confetti'

interface ConfettiCelebrationProps {
  trigger?: boolean
  duration?: number
  onComplete?: () => void
}

export function ConfettiCelebration({
  trigger = false,
  duration = 2000,
  onComplete,
}: ConfettiCelebrationProps) {
  useEffect(() => {
    if (!trigger) return

    const colors = ['#34C759', '#007AFF', '#FFD700'] // Green, Blue, Gold

    const end = Date.now() + duration

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors,
      })

      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors,
      })

      if (Date.now() < end) {
        requestAnimationFrame(frame)
      } else {
        onComplete?.()
      }
    }

    // Initial burst from center
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: colors,
    })

    // Continuous confetti from sides
    frame()

    // Cleanup
    return () => {
      confetti.reset()
    }
  }, [trigger, duration, onComplete])

  return null // This component doesn't render anything visible
}

/**
 * Trigger confetti celebration programmatically
 */
export function triggerConfetti(options?: {
  duration?: number
  particleCount?: number
}) {
  const { duration = 2000, particleCount = 100 } = options || {}
  const colors = ['#34C759', '#007AFF', '#FFD700']

  // Center burst
  confetti({
    particleCount,
    spread: 70,
    origin: { y: 0.6 },
    colors,
  })

  // Side bursts
  const end = Date.now() + duration

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors,
    })

    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors,
    })

    if (Date.now() < end) {
      requestAnimationFrame(frame)
    }
  }

  frame()
}
