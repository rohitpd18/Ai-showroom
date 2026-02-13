"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, Clock, User, Car, ExternalLink, Loader2, CheckCircle, Package, ChevronRight } from "lucide-react"
import { DriverBooking } from "@/hooks/useDriverBookings"
import { useUpdateDriverBookingStatus } from "@/hooks/useUpdateDriverBookingStatus"
import { format } from "date-fns"
import { useSwipeable } from "react-swipeable"
import { cn } from "@/lib/utils"

interface CurrentJobCardProps {
    job: DriverBooking
    nextJob?: DriverBooking | null
    totalJobs?: number
}

/**
 * Task 4.1: Current Job Card Component
 * Story 4.2 & 4.4 - Driver Mobile View with Status Updates
 * Large card with customer name, time, address, and action buttons
 * Mobile-first with 48px+ touch targets per UX spec
 */
export function CurrentJobCard({ job, nextJob, totalJobs = 1 }: CurrentJobCardProps) {
    const { mutate: updateStatus, isPending } = useUpdateDriverBookingStatus()
    
    const customerName = job.customers?.name ?? "Unknown Customer"
    const customerPhone = job.customers?.phone ?? ""
    const address = job.customers?.address ?? "Address not available"
    const scheduledTime = job.service_slots?.slot_time 
        ? format(new Date(job.service_slots.slot_time), "h:mm a, MMM d")
        : "Time not set"
    const vehicleInfo = job.vehicle_details 
        ? `${job.vehicle_details.make ?? ''} ${job.vehicle_details.model ?? ''} ${job.vehicle_details.plate ? `(${job.vehicle_details.plate})` : ''}`.trim()
        : null

    // Google Maps URL
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`

    // Task 4.1: Status-based action button (AC1, AC2)
    const handleStatusUpdate = () => {
        if (job.status === 'confirmed') {
            updateStatus({ bookingId: job.id, status: 'in_progress' })
        } else if (job.status === 'in_progress') {
            updateStatus({ bookingId: job.id, status: 'completed' })
        }
    }

    // Task 4.4: Swipe to complete (AC5)
    // Only enabled for completion (in_progress status)
    const swipeHandlers = useSwipeable({
        onSwipedRight: () => {
            if (job.status === 'in_progress' && !isPending) {
                handleStatusUpdate()
            }
        },
        trackMouse: true,
        preventScrollOnSwipe: true,
        delta: 100 // Require decent swipe distance
    })

    // Determine button label and icon based on current status
    const getActionButton = () => {
        if (job.status === 'confirmed') {
            return {
                label: "Mark as Picked Up",
                icon: Package,
            }
        }
        if (job.status === 'in_progress') {
            return {
                label: "Swipe Right or Tap to Complete",
                icon: CheckCircle,
                swipeable: true
            }
        }
        return null
    }

    const actionButton = getActionButton()

    return (
        <Card className="w-full max-w-md border-2 border-primary/20 shadow-lg overflow-hidden">
            <CardHeader className="pb-3">
                <CardDescription className="text-xs uppercase tracking-wide font-medium text-primary">
                    Current Job
                </CardDescription>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                    <User className="h-6 w-6 text-primary" />
                    {customerName}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Scheduled Time */}
                <div className="flex items-center gap-3 text-lg">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">{scheduledTime}</span>
                </div>

                {/* Address */}
                <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                        <p className="text-base">{address}</p>
                        {customerPhone && (
                            <a 
                                href={`tel:${customerPhone}`}
                                className="text-sm text-primary hover:underline"
                            >
                                {customerPhone}
                            </a>
                        )}
                    </div>
                </div>

                {/* Vehicle Info */}
                {vehicleInfo && (
                    <div className="flex items-center gap-3 text-muted-foreground">
                        <Car className="h-5 w-5" />
                        <span className="text-sm">{vehicleInfo}</span>
                    </div>
                )}

                {/* Open in Maps Button - 48px minimum height per UX spec */}
                <Button 
                    asChild 
                    variant="outline"
                    className="w-full h-12 text-base font-medium"
                    size="lg"
                >
                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                        <MapPin className="mr-2 h-5 w-5" />
                        Open in Maps
                        <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                </Button>

                {/* Task 4.1 & 4.4: Status Update Button with Swipe Support */}
                {actionButton && (
                    <div 
                        {...(actionButton.swipeable ? swipeHandlers : {})}
                        className={cn(
                            "relative overflow-hidden rounded-md transition-all active:scale-[0.99]",
                            actionButton.swipeable && "cursor-grab active:cursor-grabbing"
                        )}
                    >
                        {/* Swipe Hint Background */}
                        {actionButton.swipeable && (
                            <div className="absolute inset-0 bg-primary/10 flex items-center pl-4 opacity-50">
                                <ChevronRight className="h-6 w-6 text-primary animate-pulse" />
                                <ChevronRight className="h-6 w-6 text-primary animate-pulse delay-75" />
                                <ChevronRight className="h-6 w-6 text-primary animate-pulse delay-150" />
                            </div>
                        )}
                        
                        <Button
                            className={cn(
                                "w-full h-12 text-base font-medium relative z-10 transition-transform",
                                actionButton.swipeable && "shadow-sm" // Add distinct look for swipeable
                            )}
                            size="lg"
                            onClick={handleStatusUpdate}
                            disabled={isPending}
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <actionButton.icon className="mr-2 h-5 w-5" />
                                    {actionButton.label}
                                </>
                            )}
                        </Button>
                    </div>
                )}
            </CardContent>

            {/* Task 4.3: Next job indicator (AC7) */}
            {totalJobs > 1 && nextJob && (
                <CardFooter className="border-t pt-3">
                    <p className="text-sm text-muted-foreground w-full text-center">
                        Next: <span className="font-medium">{nextJob.customers?.name}</span>
                        {totalJobs > 2 && ` (+${totalJobs - 2} more)`}
                    </p>
                </CardFooter>
            )}
        </Card>
    )
}
