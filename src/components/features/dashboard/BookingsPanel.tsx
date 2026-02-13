'use client'

import { useState, useEffect, Suspense } from 'react'
import { Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BookingsTable } from '@/components/features/bookings/BookingsTable'
import { BookingFormDialog } from '@/components/features/bookings/BookingFormDialog'
import { CancelBookingDialog } from '@/components/features/bookings/CancelBookingDialog'
import { BookingDetailDialog } from '@/components/features/bookings/BookingDetailDialog'
import { useLiveBookings } from '@/hooks/useLiveBookings'
import { getCustomers, getAvailableSlots } from '@/actions/bookings'
import { getDrivers } from '@/actions/drivers'
import { Skeleton } from '@/components/ui/skeleton'
import type { BookingWithDetails } from '@/components/features/bookings/columns'

interface BookingsPanelProps {
  className?: string
}

// Inner component that uses hooks requiring client-side only execution
function BookingsPanelContent({ className }: BookingsPanelProps) {
  
  // Client-only mounting guard to prevent hydration mismatch
  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => {
    setIsMounted(true)
  }, [])
  
  const { bookings, isLoading, error } = useLiveBookings()

  // Dialog state
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [selectedBooking, setSelectedBooking] = useState<BookingWithDetails | null>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)

  // Data for form dropdowns
  const [customers, setCustomers] = useState<{ id: string; name: string; phone: string }[]>([])
  const [slots, setSlots] = useState<{ id: string; slot_time: string; capacity: number; booked_count: number }[]>([])
  const [drivers, setDrivers] = useState<{ id: string; name: string; status: string }[]>([])

  // Load dropdown data
  useEffect(() => {
    const loadData = async () => {
      const [customersRes, slotsRes, driversRes] = await Promise.all([
        getCustomers(),
        getAvailableSlots(),
        getDrivers(),
      ])
      if (customersRes.data) setCustomers(customersRes.data)
      if (slotsRes.data) setSlots(slotsRes.data)
      if (driversRes.data) setDrivers(driversRes.data)
    }
    loadData()
  }, [])

  // const selectedBookingId = searchParams.get('bookingId') // No longer using URL for selection

  const handleNewBooking = () => {
    setFormMode('create')
    setSelectedBooking(null)
    setFormDialogOpen(true)
  }

  const handleEditBooking = (booking: BookingWithDetails) => {
    setFormMode('edit')
    setSelectedBooking(booking)
    setFormDialogOpen(true)
  }

  const handleCancelBooking = (booking: BookingWithDetails) => {
    setSelectedBooking(booking)
    setCancelDialogOpen(true)
  }

  // Show skeleton during SSR/initial mount to prevent hydration mismatch
  if (!isMounted || isLoading) {
    return (
      <div className={className}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Bookings</h2>
          <Skeleton className="h-10 w-32" />
        </div>
        <Card className="h-[calc(100vh-12rem)]">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-10 w-[250px]" />
              <Skeleton className="h-10 w-[100px]" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className={className}>
        <div className="p-4 rounded-md bg-destructive/10 text-destructive">
          Error loading bookings: {error.message}
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Bookings</h2>
        <Button onClick={handleNewBooking}>
          <Plus className="mr-2 h-4 w-4" />
          New Booking
        </Button>
      </div>

      <Card className="h-[calc(100vh-12rem)]">
        <CardContent className="p-0 h-full">
          {isLoading ? (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-10 w-[250px]" />
                <Skeleton className="h-10 w-[100px]" />
              </div>
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full p-4">
               <BookingsTable 
                 data={bookings || []} 
                 selectedBookingId={selectedBooking?.id || null}
                 onSelectBooking={(id) => {
                     const booking = bookings?.find(b => b.id === id)
                     if (booking) {
                        setSelectedBooking(booking)
                        setDetailDialogOpen(true)
                     }
                 }}
                 onEditBooking={handleEditBooking}
                 onCancelBooking={handleCancelBooking}
               />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <BookingDetailDialog 
        booking={selectedBooking} 
        open={detailDialogOpen} 
        onOpenChange={setDetailDialogOpen} 
      />

      {/* Create/Edit Dialog */}
      <BookingFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        mode={formMode}
        bookingId={selectedBooking?.id}
        initialData={selectedBooking ? {
          customer_id: selectedBooking.customer_id,
          service_slot_id: selectedBooking.service_slot_id || undefined,
          assigned_driver_id: selectedBooking.assigned_driver_id || undefined,
        } : undefined}
        customers={customers}
        slots={slots}
        drivers={drivers}
      />

      {/* Cancel Confirmation Dialog */}
      {selectedBooking && (
        <CancelBookingDialog
          open={cancelDialogOpen}
          onOpenChange={setCancelDialogOpen}
          bookingId={selectedBooking.id}
          customerName={selectedBooking.customers?.name || undefined}
        />
      )}
    </div>
  )
}

// Export with Suspense wrapper to handle useSearchParams hydration
export function BookingsPanel({ className }: BookingsPanelProps) {
  return (
    <Suspense fallback={<div className="p-4">Loading bookings panel...</div>}>
      <BookingsPanelContent className={className} />
    </Suspense>
  )
}
