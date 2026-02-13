import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Database } from "@/types/database.types"
import { WaveformIndicator } from "./WaveformIndicator"

type BookingStatus = Database["public"]["Enums"]["booking_status"]

interface StatusBadgeProps {
  status: BookingStatus
  className?: string
}

const statusConfig: Record<BookingStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; className?: string }> = {
  pending: { label: "Pending", variant: "secondary", className: "bg-gray-100 text-gray-700 border-gray-200" },
  confirmed: { label: "Confirmed", variant: "default", className: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200" },
  on_call: { label: "Live Call", variant: "default", className: "bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200" },
  cancelled: { label: "Cancelled", variant: "destructive", className: "bg-red-100 text-red-700 border-red-200" },
  completed: { label: "Completed", variant: "default", className: "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200" },
  in_progress: { label: "In Progress", variant: "default", className: "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200" },
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.pending

  return (
    <Badge variant={config.variant} className={cn("border font-medium shadow-sm whitespace-nowrap", config.className, className)}>
      {status === 'on_call' && (
        <WaveformIndicator isActive={true} className="mr-1.5" barCount={3} />
      )}
      {config.label}
    </Badge>
  )
}
