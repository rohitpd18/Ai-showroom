'use client'

import { AlertTriangle } from 'lucide-react'
import { useEmergencyMode } from '@/hooks/useEmergencyMode'

export function GlobalBanner() {
    const { data, isLoading } = useEmergencyMode()

    // Don't show anything while loading or if not enabled
    if (isLoading || !data?.enabled) {
        return null
    }

    return (
        <div className="bg-destructive text-destructive-foreground px-4 py-3">
            <div className="container mx-auto flex items-center justify-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                <span className="font-semibold">
                    EMERGENCY MODE ACTIVE — AI Voice Agent is DISABLED
                </span>
                <AlertTriangle className="h-5 w-5" />
            </div>
        </div>
    )
}
