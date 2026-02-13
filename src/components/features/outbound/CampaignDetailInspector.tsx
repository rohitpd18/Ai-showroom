'use client'

import { useCampaignDetails, useCampaignMutations } from '@/hooks/useCampaigns'
import { CampaignDetailPanel } from './CampaignDetailPanel'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'

interface CampaignDetailInspectorProps {
    campaignId: string
}

export function CampaignDetailInspector({ campaignId }: CampaignDetailInspectorProps) {
    const queryResult = useCampaignDetails(campaignId)
    const { startCampaign, pauseCampaign, resumeCampaign } = useCampaignMutations()

    if (queryResult.isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-32" />
                <Card>
                    <CardContent className="p-4 space-y-3">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (queryResult.error || !queryResult.data) {
        return (
            <div className="p-4 text-sm text-destructive">
                Failed to load campaign details
            </div>
        )
    }

    const { campaign, calls } = queryResult.data

    return (
        <CampaignDetailPanel
            campaignName={campaign.name}
            campaignStatus={campaign.status}
            customContext={campaign.custom_context}
            calls={calls || []}
            onStart={() => startCampaign(campaignId)}
            onPause={() => pauseCampaign(campaignId)}
            onResume={() => resumeCampaign(campaignId)}
        />
    )
}
