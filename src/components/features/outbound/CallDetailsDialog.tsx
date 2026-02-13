'use client'

import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Loader2, PlayCircle, FileText, Info } from "lucide-react"
import { getVapiCallDetails } from "@/actions/campaigns"

interface CallDetailsDialogProps {
    vapiCallId: string | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

interface CallDetails {
    transcript: string
    recordingUrl: string
    summary: string
    endedReason: string
    cost: number
    duration: number
}

export function CallDetailsDialog({ vapiCallId, open, onOpenChange }: CallDetailsDialogProps) {
    const [loading, setLoading] = useState(false)
    const [details, setDetails] = useState<CallDetails | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (open && vapiCallId) {
            setLoading(true)
            setError(null)
            
            getVapiCallDetails(vapiCallId)
                .then((result) => {
                    if (result.error) {
                        setError(result.error)
                    } else if (result.data) {
                        setDetails(result.data)
                    }
                })
                .catch(() => setError("Failed to load call details"))
                .finally(() => setLoading(false))
        }
    }, [open, vapiCallId])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Call Details</DialogTitle>
                    <DialogDescription>
                        Review the recording and transcript for this call.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex flex-col items-center justify-center p-10 space-y-4">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Fetching call details...</p>
                    </div>
                ) : error ? (
                    <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md">
                        <p>{error}</p>
                    </div>
                ) : details ? (
                    <div className="flex-1 overflow-hidden flex flex-col gap-6 p-1">
                        {/* Audio Player */}
                        {details.recordingUrl && (
                            <div className="bg-muted p-4 rounded-lg flex flex-col gap-2">
                                <span className="text-sm font-medium flex items-center gap-2">
                                    <PlayCircle className="h-4 w-4" /> 
                                    Recording
                                </span>
                                <audio controls className="w-full h-8">
                                    <source src={details.recordingUrl} type="audio/mpeg" />
                                    Your browser does not support the audio element.
                                </audio>
                            </div>
                        )}

                        {/* Summary & Stats */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <span className="text-xs text-muted-foreground uppercase tracking-wider">Duration</span>
                                <p className="font-mono">{details.duration}s</p>
                            </div>
                            <div className="space-y-1">
                                <span className="text-xs text-muted-foreground uppercase tracking-wider">Cost</span>
                                <p className="font-mono">${details.cost?.toFixed(4) || '0.0000'}</p>
                            </div>
                            <div className="space-y-1">
                                <span className="text-xs text-muted-foreground uppercase tracking-wider">Ended Reason</span>
                                <p className="capitalize text-sm">{details.endedReason}</p>
                            </div>
                            {details.summary && (
                                <div className="col-span-2 space-y-1">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                                        <Info className="h-3 w-3" /> Summary
                                    </span>
                                    <p className="text-sm text-muted-foreground">{details.summary}</p>
                                </div>
                            )}
                        </div>

                        {/* Transcript */}
                        <div className="flex-1 min-h-0 flex flex-col gap-2">
                            <span className="text-sm font-medium flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Transcript
                            </span>
                            <ScrollArea className="h-[200px] w-full rounded-md border p-4 bg-muted/50">
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                                    {details.transcript || "No transcript available."}
                                </p>
                            </ScrollArea>
                        </div>
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    )
}
