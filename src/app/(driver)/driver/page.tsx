import { Suspense } from 'react'
import { DriverDashboard } from '@/components/features/driver/DriverDashboard'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Driver Dashboard | AI Showroom',
  description: 'View your current job assignments',
}

export default function DriverPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
      <Suspense fallback={<DriverPageSkeleton />}>
        <DriverDashboard />
      </Suspense>
    </div>
  )
}

function DriverPageSkeleton() {
  return (
    <div className="w-full max-w-md space-y-4">
      <Skeleton className="h-8 w-48 mx-auto" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}
