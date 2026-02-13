'use client'

import { Campaign } from '@/actions/campaigns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Play, Pause, Eye, Trash2 } from 'lucide-react'

interface CampaignListProps {
    campaigns: Campaign[] | undefined
    isLoading: boolean
    selectedCampaignId: string | null
    onSelect: (campaignId: string) => void
    onStart: (campaignId: string) => void
    onPause: (campaignId: string) => void
    onResume: (campaignId: string) => void
    onDelete?: (campaignId: string) => void
}

function getStatusColor(status: Campaign['status']) {
    switch (status) {
        case 'running':
            return 'bg-emerald-500'
        case 'paused':
            return 'bg-amber-500'
        case 'completed':
            return 'bg-slate-500'
        default:
            return 'bg-slate-300'
    }
}

function getStatusLabel(status: Campaign['status']) {
    return status.charAt(0).toUpperCase() + status.slice(1)
}

export function CampaignList({
    campaigns,
    isLoading,
    selectedCampaignId,
    onSelect,
    onStart,
    onPause,
    onResume,
    onDelete,
}: CampaignListProps) {
    if (isLoading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                    <Card key={i}>
                        <CardHeader className="pb-2">
                            <Skeleton className="h-5 w-40" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-4 w-60" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        )
    }

    if (!campaigns || campaigns.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p>No campaigns yet</p>
                <p className="text-sm">Create your first campaign to get started</p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {campaigns.map((campaign) => (
                <Card
                    key={campaign.id}
                    className={`cursor-pointer transition-all hover:border-primary/50 ${
                        selectedCampaignId === campaign.id ? 'border-primary ring-1 ring-primary' : ''
                    }`}
                    onClick={() => onSelect(campaign.id)}
                >
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-medium">
                                {campaign.name}
                            </CardTitle>
                            <Badge className={getStatusColor(campaign.status)}>
                                {getStatusLabel(campaign.status)}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between">
                            <div className="flex gap-4 text-sm text-muted-foreground">
                                <span>Total: {campaign.total_calls || 0}</span>
                                <span className="text-emerald-600">
                                    Booked: {campaign.booked_calls || 0}
                                </span>
                                <span className="text-slate-500">
                                    Done: {campaign.completed_calls || 0}
                                </span>
                                <span className="text-rose-500">
                                    Failed: {campaign.failed_calls || 0}
                                </span>
                            </div>
                            <div className="flex gap-1">
                                {campaign.status === 'draft' && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onStart(campaign.id)
                                        }}
                                    >
                                        <Play className="h-4 w-4" />
                                    </Button>
                                )}
                                {campaign.status === 'running' && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onPause(campaign.id)
                                        }}
                                    >
                                        <Pause className="h-4 w-4" />
                                    </Button>
                                )}
                                {campaign.status === 'paused' && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onResume(campaign.id)
                                        }}
                                    >
                                        <Play className="h-4 w-4" />
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        onSelect(campaign.id)
                                    }}
                                >
                                    <Eye className="h-4 w-4" />
                                </Button>
                                {campaign.status !== 'running' && onDelete && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-destructive hover:text-destructive"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            if (confirm('Delete this campaign? This cannot be undone.')) {
                                                onDelete(campaign.id)
                                            }
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
