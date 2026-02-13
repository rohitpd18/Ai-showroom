"use client"

import { useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { BookingWithDetails } from "@/components/features/bookings/columns"

export function useLiveBookings() {
    const supabase = createSupabaseBrowserClient()
    const queryClient = useQueryClient()
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'disconnected'>('connecting')

    const { data, isLoading, error } = useQuery({
        queryKey: ["bookings"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("bookings")
                .select(`
          *,
          customers:customer_id ( name, phone ),
          drivers:assigned_driver_id ( name ),
          service_slots:service_slot_id ( slot_time )
        `)
                .order("created_at", { ascending: false })

            if (error) throw error
            return data as unknown as BookingWithDetails[]
        },
    })

    // Realtime subscription
    useEffect(() => {
        const channel = supabase
            .channel("bookings-realtime")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "bookings",
                },
                () => {
                    // Invalidate query to refetch data
                    queryClient.invalidateQueries({ queryKey: ["bookings"] })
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
    }, [supabase, queryClient])

    return { bookings: data, isLoading, error, status }
}
