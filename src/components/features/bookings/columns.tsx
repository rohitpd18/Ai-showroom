"use client"

import { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Pencil, X } from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { DriverAssignmentCell } from "./DriverAssignmentCell"
import { Database } from "@/types/database.types"

// This type definition assumes we're joining data in the query
export type BookingWithDetails = Database["public"]["Tables"]["bookings"]["Row"] & {
  customers: {
    name: string | null
    phone: string | null
  } | null
  drivers: {
    name: string
  } | null
  service_slots: {
    slot_time: string
  } | null
}

// Column actions callbacks
export type ColumnActions = {
  onEdit: (booking: BookingWithDetails) => void
  onCancel: (booking: BookingWithDetails) => void
}

// Factory function to create columns with actions
export const createColumns = (actions: ColumnActions): ColumnDef<BookingWithDetails>[] => [
  {
    accessorKey: "customers.name",
    header: "Customer",
    cell: ({ row }) => {
      const customer = row.original.customers
      return <div className="font-medium">{customer?.name || "Unknown"}</div>
    },
  },
  {
    accessorKey: "vehicle_details",
    header: "Vehicle",
    cell: ({ row }) => {
      const vehicle = row.original.vehicle_details as { make: string; model: string; plate: string } | null
      if (!vehicle) return <span className="text-muted-foreground">-</span>
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{vehicle.make} {vehicle.model}</span>
          <span className="text-xs text-muted-foreground">{vehicle.plate}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "service_slot_id",
    header: "Schedule Time",
    id: "scheduled_at",
    cell: ({ row }) => {
      const slot = row.original.service_slots
      if (!slot) return <span className="text-muted-foreground">Unscheduled</span>
      
      const date = new Date(slot.slot_time)
      return (
        <div className="flex flex-col">
          <span className="font-mono text-sm">{format(date, "MMM d, yyyy")}</span>
          <span className="text-xs text-muted-foreground">{format(date, "h:mm a")}</span>
        </div>
      )
    }
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      return <StatusBadge status={row.getValue("status")} />
    },
  },
  {
    accessorKey: "assigned_driver_id",
    header: "Driver",
    cell: ({ row }) => {
      const booking = row.original
      const isCancelled = booking.status === 'cancelled'
      const isCompleted = booking.status === 'completed'
      
      return (
        <DriverAssignmentCell
          bookingId={booking.id}
          currentDriverId={booking.assigned_driver_id}
          currentDriverName={booking.drivers?.name ?? null}
          isDisabled={isCancelled || isCompleted}
        />
      )
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const booking = row.original
      const isCancelled = booking.status === 'cancelled'
      const isCompleted = booking.status === 'completed'
 
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(booking.id)}
            >
              Copy booking ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => actions.onEdit(booking)}
              disabled={isCancelled || isCompleted}
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit Booking
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => actions.onCancel(booking)}
              disabled={isCancelled || isCompleted}
              className="text-destructive focus:text-destructive"
            >
              <X className="mr-2 h-4 w-4" />
              Cancel Booking
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

// Legacy export for backward compatibility
export const columns: ColumnDef<BookingWithDetails>[] = createColumns({
  onEdit: () => {},
  onCancel: () => {},
})

