'use client'

import { format } from 'date-fns'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { CampaignCall } from '@/actions/campaigns'
import { Button } from "@/components/ui/button"
import { useState } from 'react'
import { CallDetailsDialog } from './CallDetailsDialog'

interface CallLogsTableProps {
    calls: CampaignCall[]
}

export function CallLogsTable({ calls }: CallLogsTableProps) {
    const [selectedCallId, setSelectedCallId] = useState<string | null>(null)
    const [detailOpen, setDetailOpen] = useState(false)

    if (calls.length === 0) {
        return (
            <div className="text-center py-10 border rounded-md bg-muted/20">
                <p className="text-muted-foreground">No call logs found.</p>
            </div>
        )
    }

    return (
        <div className="rounded-md border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Direction</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {calls.map((call) => (
                        <TableRow key={call.id}>
                            <TableCell className="font-mono text-sm">
                                {format(new Date(call.created_at), 'MMM d, yyyy HH:mm:ss')}
                            </TableCell>
                            <TableCell>{call.customer_name || '-'}</TableCell>
                            <TableCell className="font-mono">{call.customer_phone}</TableCell>
                            <TableCell>
                                <Badge 
                                    variant={
                                        call.call_status === 'completed' ? 'default' :
                                        call.call_status === 'failed' ? 'destructive' : 
                                        call.call_status === 'ringing' ? 'secondary' : 'outline'
                                    }
                                >
                                    {call.call_status}
                                </Badge>
                            </TableCell>
                            <TableCell className="capitalize">{call.call_direction}</TableCell>
                            <TableCell>
                                {call.vapi_call_id && (
                                    <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => {
                                            setSelectedCallId(call.vapi_call_id)
                                            setDetailOpen(true)
                                        }}
                                    >
                                        View Details
                                    </Button>
                                )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            
            <CallDetailsDialog 
                vapiCallId={selectedCallId} 
                open={detailOpen} 
                onOpenChange={setDetailOpen} 
            />
        </div>
    )
}
