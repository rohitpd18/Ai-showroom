'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Info, Phone, Calendar, Truck } from 'lucide-react'
import { CampaignDetailInspector } from '@/components/features/outbound/CampaignDetailInspector'

interface InspectorPanelProps {
  className?: string
}

function InspectorContent({ className }: InspectorPanelProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  
  // Client-side mounting guard
  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return (
      <div className={className}>
        <Card className="border-dashed animate-pulse">
          <CardContent className="p-6">
            <div className="h-4 bg-muted rounded w-1/2 mb-4" />
            <div className="h-3 bg-muted rounded w-3/4" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // Route: /outbound - Show Campaign Details
  if (pathname === '/outbound') {
    const campaignId = searchParams.get('campaignId')
    
    if (!campaignId) {
      return (
        <div className={className}>
          <h2 className="mb-4 text-lg font-semibold">Campaign Details</h2>
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-muted-foreground">
                <Phone className="h-4 w-4" />
                No Campaign Selected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Select a campaign from the list to view details.
              </p>
              <p className="mt-4 text-xs text-muted-foreground">
                This panel will show:
              </p>
              <ul className="mt-2 list-inside list-disc text-xs text-muted-foreground">
                <li>Campaign progress</li>
                <li>Call statistics</li>
                <li>Customer queue</li>
                <li>Real-time call status</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      )
    }

    return (
      <div className={className}>
        <h2 className="mb-4 text-lg font-semibold">Campaign Details</h2>
        <CampaignDetailInspector campaignId={campaignId} />
      </div>
    )
  }

  // Route: /drivers - Show Driver Details
  if (pathname === '/drivers') {
    return (
      <div className={className}>
        <h2 className="mb-4 text-lg font-semibold">Driver Details</h2>
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-muted-foreground">
              <Truck className="h-4 w-4" />
              No Driver Selected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Select a driver to view their details and assignments.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Route: /settings/* - Show Settings Info
  if (pathname.startsWith('/settings')) {
    return (
      <div className={className}>
        <h2 className="mb-4 text-lg font-semibold">Settings</h2>
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-muted-foreground">
              <Info className="h-4 w-4" />
              Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Modify system settings from the left panel.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Default: /bookings - Show Booking Details
  const bookingId = searchParams.get('bookingId')

  return (
    <div className={className}>
      <h2 className="mb-4 text-lg font-semibold">Booking Details</h2>

      {!bookingId ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-muted-foreground">
              <Info className="h-4 w-4" />
              No Selection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Select a booking from the list to view details.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              This panel will show:
            </p>
            <ul className="mt-2 list-inside list-disc text-xs text-muted-foreground">
              <li>Customer information</li>
              <li>Vehicle details</li>
              <li>Service type & time</li>
              <li>Driver assignment</li>
              <li>Live call status (if active)</li>
            </ul>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4" />
              Booking #{bookingId.slice(0, 8)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Booking details will be loaded here.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function InspectorPanel({ className }: InspectorPanelProps) {
  return (
    <Suspense fallback={
      <div className={className}>
        <Card className="border-dashed animate-pulse">
          <CardContent className="p-6">
            <div className="h-4 bg-muted rounded w-1/2 mb-4" />
            <div className="h-3 bg-muted rounded w-3/4" />
          </CardContent>
        </Card>
      </div>
    }>
      <InspectorContent className={className} />
    </Suspense>
  )
}
