'use client'

import { Suspense } from 'react'
import { BookingsPanel } from '@/components/features/dashboard/BookingsPanel'
import { useLiveBookings } from '@/hooks/useLiveBookings'
import { Badge } from '@/components/ui/badge'

function BookingsContent() {
  const { status } = useLiveBookings()

  return (
    <div className="space-y-4">
      {/* Realtime Status Indicator */}
      <div className="flex items-center gap-2">
        <Badge
          variant={status === 'connected' ? 'default' : 'secondary'}
          className={status === 'connected' ? 'bg-emerald-500' : ''}
        >
          {status === 'connected' ? '● Live' : '○ Connecting...'}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Real-time updates {status === 'connected' ? 'active' : 'initializing'}
        </span>
      </div>

      {/* Bookings Panel */}
      <Suspense fallback={<div>Loading bookings...</div>}>
        <BookingsPanel />
      </Suspense>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-4">Loading...</div>}>
      <BookingsContent />
    </Suspense>
  )
}

