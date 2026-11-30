/**
 * SlideToConfirm Component
 * Premium gesture-based confirmation for payment collection
 * Features:
 * - Slide gesture to confirm (prevents accidental clicks)
 * - Spring animation on incomplete slide
 * - 90% completion threshold
 * - Haptic-like visual feedback
 */

import { useState, useRef, useEffect } from 'react'
import { ArrowRight, Check } from 'lucide-react'

interface SlideToConfirmProps {
  onConfirm: () => void
  onSlideStart?: () => void
  onSlideEnd?: () => void
  disabled?: boolean
  label?: string
  completedLabel?: string
  className?: string
}

export function SlideToConfirm({
  onConfirm,
  onSlideStart,
  onSlideEnd,
  disabled = false,
  label = 'Slide to Confirm Payment',
  completedLabel = 'Payment Confirmed!',
  className = '',
}: SlideToConfirmProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const startXRef = useRef(0)

  const THUMB_SIZE = 60
  const COMPLETION_THRESHOLD = 0.9

  const maxPosition = trackRef.current
    ? trackRef.current.offsetWidth - THUMB_SIZE
    : 0

  const handleStart = (clientX: number) => {
    if (disabled || isCompleted) return

    setIsDragging(true)
    startXRef.current = clientX - position
    onSlideStart?.()
  }

  const handleMove = (clientX: number) => {
    if (!isDragging || disabled || isCompleted) return

    const newPosition = Math.max(0, Math.min(clientX - startXRef.current, maxPosition))
    setPosition(newPosition)

    // Check if we've reached the threshold
    if (newPosition >= maxPosition * COMPLETION_THRESHOLD && !isCompleted) {
      setIsCompleted(true)
      setPosition(maxPosition)
      onConfirm()
      // Vibrate if supported (haptic feedback)
      if ('vibrate' in navigator) {
        navigator.vibrate(50)
      }
    }
  }

  const handleEnd = () => {
    if (!isDragging) return

    setIsDragging(false)
    onSlideEnd?.()

    // Spring back if not completed
    if (!isCompleted) {
      setPosition(0)
    }
  }

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    handleStart(e.clientX)
  }

  const handleMouseMove = (e: MouseEvent) => {
    e.preventDefault()
    handleMove(e.clientX)
  }

  const handleMouseUp = () => {
    handleEnd()
  }

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX)
  }

  const handleTouchMove = (e: TouchEvent) => {
    e.preventDefault()
    handleMove(e.touches[0].clientX)
  }

  const handleTouchEnd = () => {
    handleEnd()
  }

  // Add global event listeners for drag
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.addEventListener('touchmove', handleTouchMove, { passive: false })
      document.addEventListener('touchend', handleTouchEnd)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
        document.removeEventListener('touchmove', handleTouchMove)
        document.removeEventListener('touchend', handleTouchEnd)
      }
    }
  }, [isDragging, position])

  const progress = maxPosition > 0 ? (position / maxPosition) * 100 : 0

  return (
    <div className={`relative ${className}`}>
      {/* Track */}
      <div
        ref={trackRef}
        className={`relative h-16 rounded-full overflow-hidden transition-colors ${
          isCompleted
            ? 'bg-green-500'
            : disabled
              ? 'bg-gray-300'
              : 'bg-gray-200'
        }`}
      >
        {/* Progress fill */}
        <div
          className={`absolute inset-y-0 left-0 transition-colors ${
            isCompleted
              ? 'bg-green-600'
              : 'bg-green-400'
          }`}
          style={{
            width: `${Math.min(progress + 15, 100)}%`,
            transition: isDragging ? 'none' : 'width 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />

        {/* Label */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span
            className={`font-medium transition-all duration-300 ${
              isCompleted
                ? 'text-white text-lg'
                : progress > 50
                  ? 'text-white'
                  : 'text-gray-600'
            }`}
          >
            {isCompleted ? completedLabel : label}
          </span>
        </div>

        {/* Thumb */}
        <div
          ref={thumbRef}
          className={`absolute top-2 left-2 flex items-center justify-center cursor-grab active:cursor-grabbing select-none ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          } ${
            isDragging ? 'scale-105' : 'scale-100'
          } transition-transform`}
          style={{
            width: `${THUMB_SIZE}px`,
            height: `${THUMB_SIZE}px`,
            transform: `translateX(${position}px) ${isDragging ? 'scale(1.05)' : 'scale(1)'}`,
            transition: isDragging || isCompleted ? 'none' : 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <div
            className={`w-full h-full rounded-full flex items-center justify-center shadow-lg transition-colors ${
              isCompleted
                ? 'bg-white'
                : 'bg-white'
            }`}
          >
            {isCompleted ? (
              <Check className="w-6 h-6 text-green-600" />
            ) : (
              <ArrowRight className={`w-6 h-6 transition-colors ${
                progress > 70 ? 'text-green-600' : 'text-gray-600'
              }`} />
            )}
          </div>
        </div>
      </div>

      {/* Helper text */}
      {!isCompleted && !disabled && (
        <p className="text-xs text-gray-500 text-center mt-2">
          Slide the button to the right to confirm
        </p>
      )}
    </div>
  )
}
