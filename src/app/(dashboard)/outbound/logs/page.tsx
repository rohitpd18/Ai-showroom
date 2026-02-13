import { getAllCallLogs } from '@/actions/campaigns'
import { CallLogsTable } from '@/components/features/outbound/CallLogsTable'

export default async function CallLogsPage() {
  const { data: calls, count, error } = await getAllCallLogs(50, 0)

  if (error) {
    return (
      <div className="p-4 rounded-md bg-destructive/15 text-destructive">
        Error loading logs: {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Outbound Call Logs</h2>
        <p className="text-muted-foreground">
          History of all outbound calls made by the AI assistant.
        </p>
      </div>

      <CallLogsTable calls={calls || []} />
      
      {count !== null && (
        <p className="text-sm text-muted-foreground text-right">
          Showing recent {calls?.length} of {count} calls
        </p>
      )}
    </div>
  )
}
