"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateBooking } from "@/actions/bookings"
import { toast } from "@/hooks/use-toast"

type BookingStatus = 'confirmed' | 'in_progress' | 'completed'

/**
 * Hook for driver to update booking status (Picked Up / Completed)
 * Story 4.4: Task Status Updates (Driver Actions)
 * 
 * Uses existing updateBooking action - follows useAssignDriver pattern
 */
export function useUpdateDriverBookingStatus() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ bookingId, status }: { bookingId: string; status: BookingStatus }) => {
            const result = await updateBooking({ id: bookingId, status })
            if (result.error) {
                throw new Error(result.error)
            }
            return result
        },
        onSuccess: (_data, variables) => {
            // Invalidate both driver and manager views
            queryClient.invalidateQueries({ queryKey: ["driver-bookings"] })
            queryClient.invalidateQueries({ queryKey: ["bookings"] })

            // Success toast based on status
            const message = variables.status === 'completed'
                ? "Job completed! Great work!"
                : "Status updated!"
            toast({ title: message })
        },
        onError: (error: Error) => {
            toast({
                title: "Failed to update status",
                description: error.message,
                variant: "destructive"
            })
        }
    })
}
