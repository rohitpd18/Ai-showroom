'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useCallback, useMemo } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import {
    getCampaigns,
    getCampaignDetails,
    createCampaign,
    startCampaign,
    pauseCampaign,
    resumeCampaign,
    deleteCampaign,
    type Campaign,
    type CampaignCall,
    type CreateCampaignInput,
} from '@/actions/campaigns'
import { useToast } from '@/hooks/use-toast'

// Singleton Supabase client for browser - prevents recreating on every render
let browserClient: ReturnType<typeof createSupabaseBrowserClient> | null = null

function getSupabaseBrowserClient() {
    if (!browserClient) {
        browserClient = createSupabaseBrowserClient()
    }
    return browserClient
}

/**
 * Hook for campaign list with realtime updates
 * Story 3.5: Real-Time Campaign Updates (Task 6)
 */
export function useCampaigns() {
    const queryClient = useQueryClient()
    // Use memoized singleton client to prevent subscription issues
    const supabase = useMemo(() => getSupabaseBrowserClient(), [])

    const query = useQuery({
        queryKey: ['campaigns'],
        queryFn: async () => {
            const result = await getCampaigns()
            if (result.error) throw new Error(result.error)
            return result.data as Campaign[]
        },
    })

    // Subscribe to campaign changes
    useEffect(() => {
        console.log('[useCampaigns] Setting up realtime subscription')

        const channel = supabase
            .channel('campaigns-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'campaigns' },
                (payload) => {
                    console.log('[useCampaigns] Campaigns change detected:', payload)
                    queryClient.invalidateQueries({ queryKey: ['campaigns'] })
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'campaign_calls' },
                (payload) => {
                    console.log('[useCampaigns] Campaign calls change detected:', payload)
                    queryClient.invalidateQueries({ queryKey: ['campaigns'] })
                    queryClient.invalidateQueries({ queryKey: ['campaign-details'] })
                }
            )
            .subscribe((status) => {
                console.log('[useCampaigns] Subscription status:', status)
            })

        return () => {
            console.log('[useCampaigns] Cleaning up realtime subscription')
            supabase.removeChannel(channel)
        }
    }, [supabase, queryClient])

    return query
}

/**
 * Hook for single campaign details with realtime updates
 */
export function useCampaignDetails(campaignId: string | null) {
    const queryClient = useQueryClient()
    // Use memoized singleton client to prevent subscription issues
    const supabase = useMemo(() => getSupabaseBrowserClient(), [])

    const query = useQuery({
        queryKey: ['campaign-details', campaignId],
        queryFn: async () => {
            if (!campaignId) return null
            const result = await getCampaignDetails(campaignId)
            if (result.error) throw new Error(result.error)
            return result.data as { campaign: Campaign; calls: CampaignCall[] }
        },
        enabled: !!campaignId,
    })

    // Subscribe to campaign_calls changes for this campaign
    useEffect(() => {
        if (!campaignId) return

        console.log('[useCampaignDetails] Setting up realtime subscription for campaign:', campaignId)

        const channel = supabase
            .channel(`campaign-${campaignId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'campaign_calls',
                    filter: `campaign_id=eq.${campaignId}`,
                },
                (payload) => {
                    console.log('[useCampaignDetails] Campaign call change detected:', payload)
                    queryClient.invalidateQueries({ queryKey: ['campaign-details', campaignId] })
                }
            )
            .subscribe((status) => {
                console.log('[useCampaignDetails] Subscription status:', status)
            })

        return () => {
            console.log('[useCampaignDetails] Cleaning up subscription for campaign:', campaignId)
            supabase.removeChannel(channel)
        }
    }, [supabase, queryClient, campaignId])

    return query
}

/**
 * Mutation hooks for campaign actions
 */
export function useCampaignMutations() {
    const queryClient = useQueryClient()
    const { toast } = useToast()

    const invalidateCampaigns = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: ['campaigns'] })
        queryClient.invalidateQueries({ queryKey: ['campaign-details'] })
    }, [queryClient])

    const createMutation = useMutation({
        mutationFn: async (input: CreateCampaignInput) => {
            const result = await createCampaign(input)
            if (result.error) throw new Error(result.error)
            return result.data
        },
        onSuccess: () => {
            invalidateCampaigns()
            toast({
                title: 'Campaign created',
                description: 'Your campaign is ready to start',
            })
        },
        onError: (error: Error) => {
            toast({
                title: 'Failed to create campaign',
                description: error.message,
                variant: 'destructive',
            })
        },
    })

    const startMutation = useMutation({
        mutationFn: async (campaignId: string) => {
            const result = await startCampaign(campaignId)
            if (result.error) throw new Error(result.error)
            return result
        },
        onSuccess: () => {
            invalidateCampaigns()
            toast({
                title: 'Campaign started',
                description: 'Outbound calls are now being made',
            })
        },
        onError: (error: Error) => {
            toast({
                title: 'Failed to start campaign',
                description: error.message,
                variant: 'destructive',
            })
        },
    })

    const pauseMutation = useMutation({
        mutationFn: async (campaignId: string) => {
            const result = await pauseCampaign(campaignId)
            if (result.error) throw new Error(result.error)
            return result
        },
        onSuccess: () => {
            invalidateCampaigns()
            toast({
                title: 'Campaign paused',
                description: 'Outbound calls have been paused',
            })
        },
        onError: (error: Error) => {
            toast({
                title: 'Failed to pause campaign',
                description: error.message,
                variant: 'destructive',
            })
        },
    })

    const resumeMutation = useMutation({
        mutationFn: async (campaignId: string) => {
            const result = await resumeCampaign(campaignId)
            if (result.error) throw new Error(result.error)
            return result
        },
        onSuccess: () => {
            invalidateCampaigns()
            toast({
                title: 'Campaign resumed',
                description: 'Outbound calls are continuing',
            })
        },
        onError: (error: Error) => {
            toast({
                title: 'Failed to resume campaign',
                description: error.message,
                variant: 'destructive',
            })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: async (campaignId: string) => {
            const result = await deleteCampaign(campaignId)
            if (result.error) throw new Error(result.error)
            return result
        },
        onSuccess: () => {
            invalidateCampaigns()
            toast({
                title: 'Campaign deleted',
                description: 'Campaign and its calls have been removed',
            })
        },
        onError: (error: Error) => {
            toast({
                title: 'Failed to delete campaign',
                description: error.message,
                variant: 'destructive',
            })
        },
    })

    return {
        createCampaign: createMutation.mutateAsync,
        startCampaign: startMutation.mutateAsync,
        pauseCampaign: pauseMutation.mutateAsync,
        resumeCampaign: resumeMutation.mutateAsync,
        deleteCampaign: deleteMutation.mutateAsync,
        isLoading:
            createMutation.isPending ||
            startMutation.isPending ||
            pauseMutation.isPending ||
            resumeMutation.isPending ||
            deleteMutation.isPending,
    }
}
