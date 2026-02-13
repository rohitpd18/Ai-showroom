"use client"

import * as React from "react"
import {
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { createColumns, BookingWithDetails } from "./columns"
import { cn } from "@/lib/utils"

interface BookingsTableProps {
  data: BookingWithDetails[]
  selectedBookingId?: string | null
  onSelectBooking?: (id: string) => void
  onEditBooking?: (booking: BookingWithDetails) => void
  onCancelBooking?: (booking: BookingWithDetails) => void
}

export function BookingsTable({ 
  data, 
  selectedBookingId, 
  onSelectBooking,
  onEditBooking,
  onCancelBooking,
}: BookingsTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "scheduled_at", desc: false }, // Default sort: Upcoming (Ascending)
  ])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [liveOnly, setLiveOnly] = React.useState(false)

  // Create columns with action handlers
  const columns = React.useMemo(() => createColumns({
    onEdit: (booking) => onEditBooking?.(booking),
    onCancel: (booking) => onCancelBooking?.(booking),
  }), [onEditBooking, onCancelBooking])

  // Filter data for Live Only mode before passing to table
  const filteredData = React.useMemo(() => {
    if (!liveOnly) return data
    return data.filter((booking) => booking.status === "on_call")
  }, [data, liveOnly])

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  })

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter customers..."
            value={(table.getColumn("customers_name")?.getFilterValue() as string) ?? ""}
            onChange={(event) =>
              table.getColumn("customers_name")?.setFilterValue(event.target.value)
            }
            className="pl-8"
          />
        </div>
        <Button
          variant={liveOnly ? "default" : "outline"}
          onClick={() => setLiveOnly(!liveOnly)}
          className={cn(liveOnly && "animate-pulse")}
        >
          {liveOnly ? "Live Only" : "Show All"}
        </Button>
      </div>

      {/* Table Container - Scrollable */}
      <div className="rounded-md border flex-1 overflow-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const isOnCall = row.original.status === 'on_call'
                return (
                <TableRow
                  key={row.id}
                  data-state={row.original.id === selectedBookingId ? "selected" : undefined}
                  className={cn(
                    "cursor-pointer transition-colors",
                    row.original.id === selectedBookingId && "bg-muted",
                    isOnCall && "bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100"
                  )}
                  onClick={() => onSelectBooking?.(row.original.id)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-2">
                       {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              )})
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

