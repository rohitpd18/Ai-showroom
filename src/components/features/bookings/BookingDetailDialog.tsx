'use client'

import { format } from "date-fns"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BookingWithDetails } from "./columns"

interface BookingDetailDialogProps {
    booking: BookingWithDetails | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function BookingDetailDialog({ booking, open, onOpenChange }: BookingDetailDialogProps) {
    if (!booking) return null

    const vehicle = booking.vehicle_details as { make: string; model: string; plate: string } | null
    const slot = booking.service_slots

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Booking Details</DialogTitle>
                </DialogHeader>
                
                <div className="grid gap-6 py-4">
                    {/* Header Info */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold">{booking.customers?.name || "Unknown Customer"}</h3>
                            <p className="text-sm text-muted-foreground">{booking.customers?.phone}</p>
                        </div>
                        <Badge variant={
                            booking.status === 'completed' ? 'default' :
                            booking.status === 'cancelled' ? 'destructive' : 
                            booking.status === 'on_call' ? 'secondary' : 'outline'
                        }>
                            {booking.status}
                        </Badge>
                    </div>

                    <div className="border-b my-4" />

                    <div className="grid grid-cols-2 gap-4">
                        {/* Vehicle Info */}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Vehicle</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {vehicle ? (
                                    <div className="space-y-1">
                                        <p className="font-medium">{vehicle.make} {vehicle.model}</p>
                                        <p className="text-sm text-muted-foreground">Plate: {vehicle.plate}</p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No vehicle details</p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Schedule Info */}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Schedule</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {slot ? (
                                    <div className="space-y-1">
                                        <p className="font-medium">{format(new Date(slot.slot_time), "MMM d, yyyy")}</p>
                                        <p className="text-sm text-muted-foreground">{format(new Date(slot.slot_time), "h:mm a")}</p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground text-amber-600">Unscheduled</p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Driver Info */}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Assigned Driver</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {booking.drivers ? (
                                    <p className="font-medium">{booking.drivers.name}</p>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No driver assigned</p>
                                )}
                            </CardContent>
                        </Card>

                        {/* ID Info */}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">System ID</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-xs font-mono break-all">{booking.id}</p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
