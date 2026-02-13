"use client"

import { useEffect, useState } from "react"
import { useDriverBookings } from "@/hooks/useDriverBookings"
import { CurrentJobCard } from "./CurrentJobCard"
import { NoJobsCard } from "./NoJobsCard"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Wifi, WifiOff, Loader2 } from "lucide-react"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

/**
 * Task 5: Driver Dashboard Component
 * Story 4.2 - Driver Mobile View
 * Wires up useDriverBookings hook and renders appropriate card
 */
export function DriverDashboard() {
    const [driverId, setDriverId] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    
    // Fetch driver ID on mount
    useEffect(() => {
        async function fetchDriverId() {
            const supabase = createSupabaseBrowserClient()
            const { data: { user } } = await supabase.auth.getUser()
            
            if (user) {
                const { data: driver } = await supabase
                    .from('drivers')
                    .select('id')
                    .eq('user_id', user.id)
                    .single()
                
                if (driver) {
                    setDriverId(driver.id)
                }
            }
            setLoading(false)
        }
        
        fetchDriverId()
    }, [])

    const { currentJob, allJobs, isLoading, status } = useDriverBookings(driverId)

    // Task 4.3: Next job for multi-job indicator (AC7)
    const nextJob = allJobs[1] ?? null
    const totalJobs = allJobs.length

    // Connection status indicator
    const ConnectionBadge = () => {
        if (status === 'connected') {
            return (
                <Badge variant="outline" className="text-emerald-500 border-emerald-500/50">
                    <Wifi className="h-3 w-3 mr-1" />
                    Live
                </Badge>
            )
        }
        if (status === 'connecting') {
            return (
                <Badge variant="outline" className="text-muted-foreground">
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Connecting
                </Badge>
            )
        }
        return (
            <Badge variant="outline" className="text-destructive border-destructive/50">
                <WifiOff className="h-3 w-3 mr-1" />
                Offline
            </Badge>
        )
    }

    // Loading state - Task 5.3: Skeleton
    if (loading || isLoading) {
        return (
            <div className="w-full max-w-md space-y-4">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-6 w-16" />
                </div>
                <Skeleton className="h-64 w-full rounded-xl" />
            </div>
        )
    }

    // Not a driver error state
    if (!driverId) {
        return (
            <div className="text-center text-muted-foreground">
                <p>No driver profile found for this account.</p>
            </div>
        )
    }

    return (
        <div className="w-full max-w-md space-y-4">
            {/* Header with connection status */}
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">Your Jobs</h1>
                <ConnectionBadge />
            </div>

            {/* Job card or empty state */}
            {currentJob ? (
                <CurrentJobCard 
                    job={currentJob} 
                    nextJob={nextJob}
                    totalJobs={totalJobs}
                />
            ) : (
                <NoJobsCard />
            )}
        </div>
    )
}
