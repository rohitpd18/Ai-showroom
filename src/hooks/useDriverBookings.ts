"use client"

import { useEffect, useState, useRef } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"

// Type for booking with joined data
export interface DriverBooking {
    id: string
    customer_id: string
    service_slot_id: string | null
    assigned_driver_id: string
    status: string
    vehicle_details: {
        make?: string
        model?: string
        year?: number
        plate?: string
    } | null
    created_at: string
    customers: {
        name: string
        phone: string
        address?: string
    } | null
    service_slots: {
        slot_time: string
    } | null
}

/**
 * Hook for driver's assigned bookings with Realtime subscription
 * Task 3.1: Story 4.2 - Driver Mobile View
 * Pattern follows useLiveBookings.ts exactly
 */
export function useDriverBookings(driverId: string | null) {
    const supabase = createSupabaseBrowserClient()
    const queryClient = useQueryClient()
    const { toast } = useToast()
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'disconnected'>('connecting')
    const previousBookingCountRef = useRef<number>(0)

    const { data, isLoading, error } = useQuery({
        queryKey: ["driver-bookings", driverId],
        queryFn: async () => {
            if (!driverId) return []

            const { data, error } = await supabase
                .from("bookings")
                .select(`
                    *,
                    customers:customer_id (name, phone, address),
                    service_slots:service_slot_id (slot_time)
                `)
                .eq("assigned_driver_id", driverId)
                .in("status", ["confirmed", "in_progress"])
                .order("created_at", { ascending: true })

            if (error) throw error
            return data as unknown as DriverBooking[]
        },
        enabled: !!driverId,
    })

    // Realtime subscription - Task 3.2: Toast on new assignment
    useEffect(() => {
        if (!driverId) return

        const channel = supabase
            .channel(`driver-${driverId}-bookings`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "bookings",
                    filter: `assigned_driver_id=eq.${driverId}`
                },
                (payload) => {
                    // Invalidate query to refetch
                    queryClient.invalidateQueries({ queryKey: ["driver-bookings", driverId] })

                    // Task 3.2: Toast on new assignment
                    if (payload.eventType === 'INSERT' ||
                        (payload.eventType === 'UPDATE' && payload.new?.assigned_driver_id === driverId)) {
                        toast({
                            title: "New job assigned!",
                            description: "You have a new pickup to complete.",
                        })
                    }
                }
            )
            .subscribe((subscriptionStatus) => {
                if (subscriptionStatus === 'SUBSCRIBED') {
                    setStatus('connected')
                } else if (subscriptionStatus === 'CHANNEL_ERROR') {
                    setStatus('error')
                } else if (subscriptionStatus === 'CLOSED') {
                    setStatus('disconnected')
                }
            })

        return () => {
            supabase.removeChannel(channel)
        }
    }, [supabase, queryClient, driverId, toast])

    // Update previous count for comparison
    useEffect(() => {
        if (data) {
            previousBookingCountRef.current = data.length
        }
    }, [data])

    // Return current job (first in list - earliest by created_at)
    return {
        currentJob: data?.[0] ?? null,
        allJobs: data ?? [],
        isLoading,
        error,
        status
    }
}
