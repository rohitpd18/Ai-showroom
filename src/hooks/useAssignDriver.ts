"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateBooking } from "@/actions/bookings"
import { toast } from "@/hooks/use-toast"

/**
 * Hook for assigning/unassigning drivers to bookings
 * Story 4.3: Manual Dispatch Override
 * 
 * Uses existing updateBooking action - no new server action needed
 */
export function useAssignDriver() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ bookingId, driverId }: { bookingId: string; driverId: string | null }) => {
            const result = await updateBooking({
                id: bookingId,
                assigned_driver_id: driverId
            })
            if (result.error) {
                throw new Error(result.error)
            }
            return result
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["bookings"] })
            toast({
                title: "Driver assigned successfully",
            })
        },
        onError: (error: Error) => {
            toast({
                title: "Failed to assign driver",
                description: error.message,
                variant: "destructive"
            })
        }
    })
}

