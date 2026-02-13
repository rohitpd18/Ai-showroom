'use client'

import { cn } from '@/lib/utils'

interface WaveformIndicatorProps {
  isActive?: boolean
  className?: string
  barCount?: number
}

/**
 * Animated waveform indicator for live calls.
 * Displays audio-wave bars with staggered animation.
 */
export function WaveformIndicator({ 
  isActive = true, 
  className,
  barCount = 4
}: WaveformIndicatorProps) {
  if (!isActive) return null

  return (
    <div 
      className={cn(
        "flex items-end gap-0.5 h-4",
        className
      )}
      role="status"
      aria-label="Live call in progress"
    >
      {Array.from({ length: barCount }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "w-0.5 bg-amber-500 rounded-full",
            "animate-waveform"
          )}
          style={{
            animationDelay: `${i * 0.15}s`,
            height: '100%',
          }}
        />
      ))}
    </div>
  )
}
