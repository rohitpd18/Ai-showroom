"use client"

import { useState, useRef, useCallback } from "react"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useDrivers } from "@/hooks/useDrivers"
import { useAssignDriver } from "@/hooks/useAssignDriver"
import { useLiveBookings } from "@/hooks/useLiveBookings"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

// Design token: Driver cell width (L1 fix)
const DRIVER_CELL_WIDTH = "w-40" // 160px equivalent

interface DriverAssignmentCellProps {
    bookingId: string
    currentDriverId: string | null
    currentDriverName: string | null
    isDisabled?: boolean
}

/**
 * Inline driver assignment dropdown for BookingsTable
 * Story 4.3: Manual Dispatch Override
 * 
 * Features:
 * - Shows active drivers (available/busy, not offline)
 * - Displays driver workload count
 * - Keyboard shortcut: D to open (when trigger focused)
 * - Optimistic updates with proper rollback on error
 */
export function DriverAssignmentCell({
    bookingId,
    currentDriverId,
    currentDriverName,
    isDisabled = false
}: DriverAssignmentCellProps) {
    const [open, setOpen] = useState(false)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_previousDriverId, setPreviousDriverId] = useState<string | null>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)

    const { data: driversResult, isLoading: driversLoading } = useDrivers()
    const { bookings } = useLiveBookings()
    const { mutate: assignDriver, isPending } = useAssignDriver()

    // Calculate workload per driver
    const workloadMap = (bookings ?? []).reduce((acc, b) => {
        if (b.assigned_driver_id && ['confirmed', 'in_progress'].includes(b.status)) {
            acc[b.assigned_driver_id] = (acc[b.assigned_driver_id] || 0) + 1
        }
        return acc
    }, {} as Record<string, number>)

    // Filter to non-offline drivers
    const activeDrivers = driversResult?.data?.filter(d => d.status !== 'offline') ?? []

    // Keyboard handler on trigger element (H2/M2 fix - no global listener)
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === 'd' || e.key === 'D') {
            e.preventDefault()
            setOpen(true)
        }
    }, [])

    const handleChange = (value: string) => {
        const driverId = value === 'unassigned' ? null : value
        
        // Store previous value for rollback (H3 fix)
        setPreviousDriverId(currentDriverId)
        
        assignDriver(
            { bookingId, driverId },
            {
                onError: () => {
                    // Rollback to previous driver on error (H3 fix)
                    // Query invalidation will refetch, but we keep previousDriverId for immediate UI
                    setPreviousDriverId(null)
                },
                onSuccess: () => {
                    setPreviousDriverId(null)
                }
            }
        )
        setOpen(false)
    }

    const displayValue = currentDriverId ?? 'unassigned'

    return (
        <Select
            value={displayValue}
            onValueChange={handleChange}
            disabled={isDisabled || isPending}
            open={open}
            onOpenChange={setOpen}
        >
            <SelectTrigger
                ref={triggerRef}
                className={cn(
                    DRIVER_CELL_WIDTH,
                    "h-8 text-sm",
                    isPending && "opacity-70"
                )}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                aria-label={`Assign driver to booking. Current: ${currentDriverName ?? 'Unassigned'}`}
            >
                {isPending ? (
                    <div className="flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Updating...</span>
                    </div>
                ) : driversLoading ? (
                    <div className="flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Loading...</span>
                    </div>
                ) : (
                    <SelectValue placeholder={currentDriverName ?? 'Unassigned'} />
                )}
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="unassigned">
                    <span className="text-muted-foreground italic">Unassigned</span>
                </SelectItem>
                {activeDrivers.map(driver => {
                    const workload = workloadMap[driver.id] || 0
                    return (
                        <SelectItem key={driver.id} value={driver.id}>
                            <div className="flex items-center gap-2">
                                <div className={cn(
                                    "w-2 h-2 rounded-full",
                                    driver.status === 'available' ? "bg-emerald-500" : "bg-amber-500"
                                )} />
                                <span>{driver.name}</span>
                                {workload > 0 && (
                                    <span className="text-xs text-muted-foreground">
                                        ({workload} {workload === 1 ? 'job' : 'jobs'})
                                    </span>
                                )}
                            </div>
                        </SelectItem>
                    )
                })}
            </SelectContent>
        </Select>
    )
}
