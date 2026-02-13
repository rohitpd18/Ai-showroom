'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { CampaignList } from '@/components/features/outbound/CampaignList'
import { CreateCampaignDialog } from '@/components/features/outbound/CreateCampaignDialog'
import { CampaignDetailPanel } from '@/components/features/outbound/CampaignDetailPanel'
import {
    useCampaigns,
    useCampaignDetails,
    useCampaignMutations,
} from '@/hooks/useCampaigns'
import { getCustomers } from '@/actions/customers'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export default function OutboundPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const selectedCampaignId = searchParams.get('campaignId')
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

    // Campaigns data
    const { data: campaigns, isLoading: campaignsLoading } = useCampaigns()
    const { data: campaignDetails } = useCampaignDetails(selectedCampaignId)
    const {
        createCampaign,
        startCampaign,
        pauseCampaign,
        resumeCampaign,
        deleteCampaign,
    } = useCampaignMutations()

    // Update URL params when campaign is selected
    const setSelectedCampaignId = useCallback((id: string | null) => {
        if (id) {
            router.push(`/outbound?campaignId=${id}`, { scroll: false })
        } else {
            router.push('/outbound', { scroll: false })
        }
    }, [router])

    // Customers for selection
    const { data: customersResult } = useQuery({
        queryKey: ['customers'],
        queryFn: async () => {
            const result = await getCustomers()
            if (result.error) throw new Error(result.error)
            return result.data || []
        },
    })

    const customers = customersResult?.map(c => ({
        id: c.id,
        name: c.name || 'Unknown',
        phone: c.phone,
    })) || []

    // Keyboard shortcuts (Task 5.5)
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // Don't trigger shortcuts when typing in inputs
        if (
            event.target instanceof HTMLInputElement ||
            event.target instanceof HTMLTextAreaElement
        ) {
            return
        }

        switch (event.key.toLowerCase()) {
            case 'n':
                event.preventDefault()
                setIsCreateDialogOpen(true)
                break
            case 'p':
                if (selectedCampaignId && campaignDetails?.campaign.status === 'running') {
                    pauseCampaign(selectedCampaignId)
                }
                break
            case 'r':
                if (selectedCampaignId && campaignDetails?.campaign.status === 'paused') {
                    resumeCampaign(selectedCampaignId)
                }
                break
        }
    }, [selectedCampaignId, campaignDetails, pauseCampaign, resumeCampaign])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])


    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Outbound Campaigns</h2>
                    <p className="text-muted-foreground">
                        Trigger outbound calls to fill empty service slots.
                    </p>
                </div>
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Campaign (N)
                </Button>
            </div>

            {/* Campaign List */}
            <div>
                <CampaignList
                    campaigns={campaigns}
                    isLoading={campaignsLoading}
                    selectedCampaignId={selectedCampaignId}
                    onSelect={setSelectedCampaignId}
                    onStart={(id) => startCampaign(id)}
                    onPause={(id) => pauseCampaign(id)}
                    onResume={(id) => resumeCampaign(id)}
                    onDelete={(id) => {
                        deleteCampaign(id)
                        if (selectedCampaignId === id) {
                            setSelectedCampaignId(null)
                        }
                    }}
                />
            </div>

            {/* Campaign Details Dialog */}
            <Dialog open={!!selectedCampaignId} onOpenChange={(open) => !open && setSelectedCampaignId(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Campaign Details</DialogTitle>
                    </DialogHeader>
                    {campaignDetails ? (
                        <CampaignDetailPanel
                            campaignName={campaignDetails.campaign.name}
                            campaignStatus={campaignDetails.campaign.status}
                            customContext={campaignDetails.campaign.custom_context}
                            calls={campaignDetails.calls}
                            onStart={() => startCampaign(selectedCampaignId!)}
                            onPause={() => pauseCampaign(selectedCampaignId!)}
                            onResume={() => resumeCampaign(selectedCampaignId!)}
                        />
                    ) : (
                        <div className="p-8 text-center text-muted-foreground">
                            Loading details...
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <CreateCampaignDialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                customers={customers}
                onSubmit={async (data) => {
                    await createCampaign(data)
                }}
            />

            {/* Keyboard shortcut hints */}
            <div className="text-xs text-muted-foreground text-center pt-4">
                Keyboard shortcuts: <kbd className="px-1 bg-muted rounded">N</kbd> New •{' '}
                <kbd className="px-1 bg-muted rounded">P</kbd> Pause •{' '}
                <kbd className="px-1 bg-muted rounded">R</kbd> Resume
            </div>
        </div>
    )
}
