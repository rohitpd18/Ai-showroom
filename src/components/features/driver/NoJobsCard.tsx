"use client"

import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle2, Coffee } from "lucide-react"

/**
 * Task 4.2: No Jobs Card Component
 * Story 4.2 - Driver Mobile View
 * Friendly empty state with icon and messaging
 */
export function NoJobsCard() {
    return (
        <Card className="w-full max-w-md border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <div className="relative">
                    <CheckCircle2 className="h-16 w-16 text-emerald-500 mb-4" />
                    <Coffee className="h-6 w-6 text-muted-foreground absolute -bottom-1 -right-1" />
                </div>
                
                <h3 className="text-xl font-semibold mb-2">
                    You&apos;re all caught up!
                </h3>
                
                <p className="text-muted-foreground text-sm max-w-xs">
                    No active jobs right now. We&apos;ll notify you when a new pickup is assigned.
                </p>

                <p className="text-xs text-muted-foreground mt-6">
                    ↓ Pull to refresh
                </p>
            </CardContent>
        </Card>
    )
}
