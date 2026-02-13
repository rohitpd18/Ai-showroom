'use client'

import { useState, useEffect } from 'react'
import { CampaignCall, getVapiCallDetails } from '@/actions/campaigns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { WaveformIndicator } from '@/components/shared/WaveformIndicator'
import { Play, Pause, Phone, CheckCircle2, XCircle, Clock, FileText, Loader2, Info } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface CampaignDetailPanelProps {
    campaignName: string
    campaignStatus: 'draft' | 'running' | 'paused' | 'completed'
    customContext?: string | null
    calls: CampaignCall[]
    onPause: () => void
    onResume: () => void
    onStart: () => void
}

function getCallStatusIcon(status: CampaignCall['call_status']) {
    switch (status) {
        case 'queued':
            return <Clock className="h-4 w-4 text-slate-400" />
        case 'ringing':
            return <Phone className="h-4 w-4 text-amber-500 animate-pulse" />
        case 'completed':
            return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        case 'failed':
            return <XCircle className="h-4 w-4 text-rose-500" />
    }
}

function getCallStatusLabel(status: CampaignCall['call_status']) {
    switch (status) {
        case 'queued':
            return 'Queued'
        case 'ringing':
            return 'Calling...'
        case 'completed':
            return 'Completed'
        case 'failed':
            return 'Failed'
    }
}

export function CampaignDetailPanel({
    campaignName,
    campaignStatus,
    customContext,
    calls,
    onPause,
    onResume,
    onStart,
}: CampaignDetailPanelProps) {
    const [selectedCall, setSelectedCall] = useState<CampaignCall | null>(null)

    const stats = {
        total: calls.length,
        queued: calls.filter(c => c.call_status === 'queued').length,
        ringing: calls.filter(c => c.call_status === 'ringing').length,
        completed: calls.filter(c => c.call_status === 'completed').length,
        failed: calls.filter(c => c.call_status === 'failed').length,
        booked: calls.filter(c => c.booking_id !== null).length,
    }

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{campaignName}</CardTitle>
                        <div className="flex gap-2">
                            {campaignStatus === 'draft' && (
                                <Button size="sm" onClick={onStart}>
                                    <Play className="h-4 w-4 mr-1" />
                                    Start
                                </Button>
                            )}
                            {campaignStatus === 'running' && (
                                <Button size="sm" variant="outline" onClick={onPause}>
                                    <Pause className="h-4 w-4 mr-1" />
                                    Pause (P)
                                </Button>
                            )}
                            {campaignStatus === 'paused' && (
                                <Button size="sm" onClick={onResume}>
                                    <Play className="h-4 w-4 mr-1" />
                                    Resume (R)
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-6 gap-2 text-center text-sm">
                        <div>
                            <p className="text-muted-foreground">Total</p>
                            <p className="text-lg font-semibold">{stats.total}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Queued</p>
                            <p className="text-lg font-semibold text-slate-500">{stats.queued}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Calling</p>
                            <p className="text-lg font-semibold text-amber-500">{stats.ringing}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Done</p>
                            <p className="text-lg font-semibold text-emerald-500">{stats.completed}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Failed</p>
                            <p className="text-lg font-semibold text-rose-500">{stats.failed}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Booked</p>
                            <p className="text-lg font-semibold text-emerald-600">{stats.booked}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {customContext && (
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Custom Context</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">{customContext}</p>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Call Progress</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <ScrollArea className="h-64">
                        <div className="divide-y">
                            {calls.map((call) => (
                                <div
                                    key={call.id}
                                    className={cn(
                                        "flex items-center justify-between p-3 transition-colors hover:bg-muted/50 cursor-pointer",
                                        call.call_status === 'ringing' && "bg-gradient-to-r from-amber-50 to-orange-50"
                                    )}
                                    onClick={() => setSelectedCall(call)}
                                >
                                    <div className="flex items-center gap-3">
                                        {getCallStatusIcon(call.call_status)}
                                        <div>
                                            <p className="font-medium">
                                                {call.customer_name || 'Unknown'}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {call.customer_phone}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {call.call_status === 'ringing' && (
                                            <WaveformIndicator isActive={true} />
                                        )}
                                        <Badge
                                            variant={
                                                call.call_status === 'completed'
                                                    ? 'default'
                                                    : call.call_status === 'failed'
                                                    ? 'destructive'
                                                    : 'secondary'
                                            }
                                        >
                                            {getCallStatusLabel(call.call_status)}
                                        </Badge>
                                        {call.booking_id && (
                                            <Badge variant="outline" className="text-emerald-600">
                                                Booked
                                            </Badge>
                                        )}
                                        <Button size="icon" variant="ghost" className="h-8 w-8 ml-2">
                                            <FileText className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            <CallDetailDialog
                call={selectedCall}
                open={!!selectedCall}
                onOpenChange={(open) => !open && setSelectedCall(null)}
            />
        </div>
    )
}

function CallDetailDialog({
    call,
    open,
    onOpenChange
}: {
    call: CampaignCall | null,
    open: boolean,
    onOpenChange: (open: boolean) => void
}) {
    const [data, setData] = useState<{ transcript?: string, recordingUrl?: string, summary?: string } | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [showTranscript, setShowTranscript] = useState(true)

    useEffect(() => {
        if (open && call?.vapi_call_id) {
            setLoading(true)
            setError(null)
            getVapiCallDetails(call.vapi_call_id)
                .then(res => {
                    if (res.error) {
                        // Vapi call details might not be available immediately or archived?
                        // If call is just queued/ringing, this will fail.
                        if (call.call_status === 'queued') {
                            setError('Call is queued - no details yet.')
                        } else {
                            setError(res.error)
                        }
                    } else if (res.data) {
                        setData(res.data)
                    }
                })
                .catch(() => setError('Failed to load details'))
                .finally(() => setLoading(false))
        } else if (!open) {
            setData(null)
            setError(null)
        }
    }, [open, call])

    if (!call) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Call Details</DialogTitle>
                    <DialogDescription>
                        {call.customer_name || 'Unknown'} ({call.customer_phone})
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm">
                        <Badge variant="outline">{call.call_status.toUpperCase()}</Badge>
                        <span className="text-muted-foreground">
                            {call.vapi_call_id ? `ID: ${call.vapi_call_id}` : 'No Vapi ID'}
                        </span>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center p-8 space-y-2">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">Fetching analysis...</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 text-sm text-amber-800 bg-amber-50 rounded-md flex items-start gap-2">
                            <Info className="h-4 w-4 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    ) : !data ? (
                         <div className="p-4 text-center text-muted-foreground">
                            No data available.
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {data.recordingUrl && (
                                <Card>
                                    <CardHeader className="py-3 px-4">
                                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                                            <Play className="h-3 w-3" /> Recording
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <audio controls src={data.recordingUrl} className="w-full mt-2" />
                                    </CardContent>
                                </Card>
                            )}

                            {data.summary && (
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium">Summary</h4>
                                    <div className="p-3 bg-muted/50 rounded-md text-sm leading-relaxed border">
                                        {data.summary}
                                    </div>
                                </div>
                            )}

                             {/* Toggle for Transcript */}
                             <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-medium">Transcript</h4>
                                    <Button variant="ghost" size="sm" onClick={() => setShowTranscript(!showTranscript)}>
                                        {showTranscript ? 'Hide' : 'Show'}
                                    </Button>
                                </div>
                                {showTranscript && data.transcript && (
                                    <ScrollArea className="h-[200px] w-full rounded-md border p-4 bg-muted/20">
                                        <div className="text-sm whitespace-pre-wrap font-mono leading-relaxed">
                                            {data.transcript}
                                        </div>
                                    </ScrollArea>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
