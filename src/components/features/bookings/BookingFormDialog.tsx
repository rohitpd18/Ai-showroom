'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { createBooking, updateBooking } from '@/actions/bookings'
import { type CreateBookingInput, type UpdateBookingInput } from '@/lib/schemas'
import { useToast } from '@/hooks/use-toast'
import { useQueryClient } from '@tanstack/react-query'

// Form schema
const bookingFormSchema = z.object({
  customer_id: z.string().uuid('Please select a customer'),
  service_slot_id: z.string().uuid('Please select a time slot').optional(),
  assigned_driver_id: z.string().optional(),
})

type BookingFormValues = z.infer<typeof bookingFormSchema>

interface Customer {
  id: string
  name: string
  phone: string
}

interface ServiceSlot {
  id: string
  slot_time: string
  capacity: number
  booked_count: number
}

interface Driver {
  id: string
  name: string
  status: string
}

interface BookingFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  bookingId?: string
  initialData?: {
    customer_id?: string
    service_slot_id?: string
    assigned_driver_id?: string
  }
  customers: Customer[]
  slots: ServiceSlot[]
  drivers: Driver[]
}

export function BookingFormDialog({
  open,
  onOpenChange,
  mode,
  bookingId,
  initialData,
  customers,
  slots,
  drivers,
}: BookingFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      customer_id: initialData?.customer_id || '',
      service_slot_id: initialData?.service_slot_id || '',
      assigned_driver_id: initialData?.assigned_driver_id || '',
    },
  })

  // Reset form when initialData changes
  useEffect(() => {
    if (open && initialData) {
      form.reset({
        customer_id: initialData.customer_id || '',
        service_slot_id: initialData.service_slot_id || '',
        assigned_driver_id: initialData.assigned_driver_id || '',
      })
    }
  }, [open, initialData, form])

  const onSubmit = async (data: BookingFormValues) => {
    setIsSubmitting(true)
    try {
      if (mode === 'create') {
        const driverId = data.assigned_driver_id === 'unassigned' ? null : (data.assigned_driver_id || null)
        const input: CreateBookingInput = {
          customer_id: data.customer_id,
          service_slot_id: data.service_slot_id,
          assigned_driver_id: driverId,
        }
        const result = await createBooking(input)
        if (result.error) {
          toast({ title: 'Error', description: result.error, variant: 'destructive' })
          return
        }
        toast({ title: 'Success', description: 'Booking created successfully' })
      } else {
        if (!bookingId) return
        const driverId = data.assigned_driver_id === 'unassigned' ? null : (data.assigned_driver_id || null)
        const input: UpdateBookingInput = {
          id: bookingId,
          service_slot_id: data.service_slot_id,
          assigned_driver_id: driverId,
        }
        const result = await updateBooking(input)
        if (result.error) {
          toast({ title: 'Error', description: result.error, variant: 'destructive' })
          return
        }
        toast({ title: 'Success', description: 'Booking updated successfully' })
      }
      
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      onOpenChange(false)
      form.reset()
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeDrivers = drivers.filter(d => d.status === 'available')
  const availableSlots = slots.filter(s => s.booked_count < s.capacity)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'New Booking' : 'Edit Booking'}</DialogTitle>
          <DialogDescription>
            {mode === 'create' 
              ? 'Create a new booking by filling in the details below.'
              : 'Update the booking details.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {mode === 'create' && (
              <FormField
                control={form.control}
                name="customer_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a customer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name} ({customer.phone})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="service_slot_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time Slot</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a time slot" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableSlots.map((slot) => (
                        <SelectItem key={slot.id} value={slot.id}>
                          {new Date(slot.slot_time).toLocaleString()} ({slot.capacity - slot.booked_count} available)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="assigned_driver_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Driver (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a driver" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {activeDrivers.map((driver) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          {driver.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : (mode === 'create' ? 'Create Booking' : 'Save Changes')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
