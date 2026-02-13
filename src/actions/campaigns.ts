'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// Types
export type Campaign = {
    id: string
    name: string
    status: 'draft' | 'running' | 'paused' | 'completed'
    custom_context: string | null
    script_template: string | null
    created_at: string
    updated_at: string
    // Computed fields
    total_calls?: number
    completed_calls?: number
    booked_calls?: number
    failed_calls?: number
}

export type CampaignCall = {
    id: string
    campaign_id: string
    customer_id: string | null
    customer_phone: string
    customer_name: string | null
    call_status: 'queued' | 'ringing' | 'completed' | 'failed'
    booking_id: string | null
    vapi_call_id: string | null
    call_direction: string
    created_at: string
}

// Zod schemas
const createCampaignSchema = z.object({
    name: z.string().min(1, 'Campaign name is required'),
    customContext: z.string().optional(),
    customerIds: z.array(z.string().uuid()).optional(),
    customerPhones: z.array(z.object({
        phone: z.string().regex(/^\+\d{10,15}$/, 'Phone must be E.164 format'),
        name: z.string().optional(),
    })).optional(),
    scriptTemplate: z.string().optional(),
})

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>

// E.164 phone validation helper
function isValidE164(phone: string): boolean {
    return /^\+\d{10,15}$/.test(phone)
}

/**
 * Get all campaigns with stats
 */
export async function getCampaigns() {
    const supabase = await createSupabaseServerClient()

    const { data: campaigns, error } = await supabase
        .from('campaigns')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        console.error('[getCampaigns] Error:', error)
        return { error: error.message }
    }

    // Get stats for each campaign
    const campaignsWithStats = await Promise.all(
        (campaigns || []).map(async (campaign) => {
            const { data: calls } = await supabase
                .from('campaign_calls')
                .select('call_status, booking_id')
                .eq('campaign_id', campaign.id)

            const stats = {
                total_calls: calls?.length || 0,
                completed_calls: calls?.filter(c => c.call_status === 'completed').length || 0,
                booked_calls: calls?.filter(c => c.booking_id !== null).length || 0,
                failed_calls: calls?.filter(c => c.call_status === 'failed').length || 0,
            }

            return { ...campaign, ...stats } as Campaign
        })
    )

    return { data: campaignsWithStats }
}

/**
 * Get campaign details with calls
 */
export async function getCampaignDetails(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .single()

    if (campaignError) {
        console.error('[getCampaignDetails] Error:', campaignError)
        return { error: campaignError.message }
    }

    const { data: calls, error: callsError } = await supabase
        .from('campaign_calls')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: true })

    if (callsError) {
        console.error('[getCampaignDetails] Calls error:', callsError)
        return { error: callsError.message }
    }

    return { data: { campaign, calls: calls as CampaignCall[] } }
}

/**
 * Create a new campaign with customers
 * AC1: Campaign Customer Selection
 */
export async function createCampaign(input: CreateCampaignInput) {
    const validation = createCampaignSchema.safeParse(input)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const { name, customContext, customerIds, customerPhones, scriptTemplate } = validation.data
    const supabase = await createSupabaseServerClient()

    // Create campaign
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Not authenticated' }

    const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
            name,
            custom_context: customContext || null,
            status: 'draft',
            user_id: user.id,
            script_template: scriptTemplate || '',
        })
        .select()
        .single()

    if (campaignError) {
        console.error('[createCampaign] Error:', campaignError)
        return { error: campaignError.message }
    }

    // Build campaign calls from customer IDs
    const callsToInsert: Array<{
        campaign_id: string
        customer_id: string | null
        customer_phone: string
        customer_name: string | null
        call_status: 'queued'
        call_direction: 'outbound'
    }> = []

    // Add customers by ID
    if (customerIds && customerIds.length > 0) {
        const { data: customers } = await supabase
            .from('customers')
            .select('id, phone, name')
            .in('id', customerIds)

        for (const customer of customers || []) {
            if (customer.phone && isValidE164(customer.phone)) {
                callsToInsert.push({
                    campaign_id: campaign.id,
                    customer_id: customer.id,
                    customer_phone: customer.phone,
                    customer_name: customer.name,
                    call_status: 'queued',
                    call_direction: 'outbound',
                })
            }
        }
    }

    // Add customers by phone (CSV upload)
    if (customerPhones && customerPhones.length > 0) {
        for (const { phone, name } of customerPhones) {
            if (isValidE164(phone)) {
                // Check for duplicates
                const exists = callsToInsert.some(c => c.customer_phone === phone)
                if (!exists) {
                    callsToInsert.push({
                        campaign_id: campaign.id,
                        customer_id: null,
                        customer_phone: phone,
                        customer_name: name || null,
                        call_status: 'queued',
                        call_direction: 'outbound',
                    })
                }
            }
        }
    }

    // Insert campaign calls
    if (callsToInsert.length > 0) {
        const { error: callsError } = await supabase
            .from('campaign_calls')
            .insert(callsToInsert)

        if (callsError) {
            console.error('[createCampaign] Calls insert error:', callsError)
            // Cleanup campaign
            await supabase.from('campaigns').delete().eq('id', campaign.id)
            return { error: callsError.message }
        }
    }

    revalidatePath('/outbound')
    return { data: campaign }
}

/**
 * Start a campaign
 * AC2: Slot Availability Check, AC7: Emergency Mode
 */
export async function startCampaign(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    // Check Emergency Mode (AC7)
    const { data: appConfig } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'emergency_mode')
        .single()

    if (appConfig?.value === true || appConfig?.value === 'true') {
        return { error: 'Emergency Mode active - outbound calls disabled' }
    }

    // Check slot availability (AC2) - query available slots directly
    const { data: availableSlots, error: slotError } = await supabase
        .from('service_slots')
        .select('id')
        .gt('capacity', 0)
        .limit(1)

    if (slotError) {
        console.error('[startCampaign] Slot check error:', slotError)
        return { error: 'Failed to check slot availability' }
    }

    if (!availableSlots || availableSlots.length === 0) {
        return { error: 'No available slots - campaign cannot start' }
    }

    // Update campaign status to running
    const { error: updateError } = await supabase
        .from('campaigns')
        .update({ status: 'running' })
        .eq('id', campaignId)
        .eq('status', 'draft') // Only start draft campaigns

    if (updateError) {
        console.error('[startCampaign] Update error:', updateError)
        return { error: updateError.message }
    }

    // Start processing queue
    const functionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-campaign-queue`
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!serviceKey) {
        console.error('[startCampaign] SUPABASE_SERVICE_ROLE_KEY not configured!')
        // Campaign is now running but queue won't start automatically
        // User can manually trigger via resume
    } else {
        console.log('[startCampaign] Triggering queue processor for campaign:', campaignId)

        // Trigger asynchronously but log errors
        fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ campaign_id: campaignId }),
        })
            .then(async (res) => {
                if (!res.ok) {
                    const text = await res.text()
                    console.error('[startCampaign] Queue trigger failed:', res.status, text)
                } else {
                    const data = await res.json()
                    console.log('[startCampaign] Queue trigger success:', data)
                }
            })
            .catch(err => console.error('[startCampaign] Queue trigger error:', err))
    }

    revalidatePath('/outbound')
    return { success: true }
}

/**
 * Pause a running campaign
 * AC4: Auto-Stop / Manual pause
 */
export async function pauseCampaign(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    const { error } = await supabase
        .from('campaigns')
        .update({ status: 'paused' })
        .eq('id', campaignId)
        .eq('status', 'running')

    if (error) {
        console.error('[pauseCampaign] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/outbound')
    return { success: true }
}

/**
 * Resume a paused campaign
 * AC2: Check slots/emergency before resume
 */
export async function resumeCampaign(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    // Check Emergency Mode
    const { data: appConfig } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'emergency_mode')
        .single()

    if (appConfig?.value === true || appConfig?.value === 'true') {
        return { error: 'Emergency Mode active - outbound calls disabled' }
    }

    // Check slot availability - query available slots directly
    const { data: availableSlots, error: slotError } = await supabase
        .from('service_slots')
        .select('id')
        .gt('capacity', 0)
        .limit(1)

    if (slotError) {
        console.error('[resumeCampaign] Slot check error:', slotError)
        return { error: 'Failed to check slot availability' }
    }

    if (!availableSlots || availableSlots.length === 0) {
        return { error: 'No available slots - campaign cannot resume' }
    }

    // Resume campaign
    const { error } = await supabase
        .from('campaigns')
        .update({ status: 'running' })
        .eq('id', campaignId)
        .eq('status', 'paused')

    if (error) {
        console.error('[resumeCampaign] Error:', error)
        return { error: error.message }
    }

    // Resume processing queue
    const functionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-campaign-queue`
    fetch(functionUrl, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ campaign_id: campaignId }),
    }).catch(err => console.error('Failed to trigger campaign processor:', err))

    revalidatePath('/outbound')
    return { success: true }
}

/**
 * Delete a campaign and its calls
 * Only allowed for draft, paused, or completed campaigns
 */
export async function deleteCampaign(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    // First check campaign status - only allow deleting non-running campaigns
    const { data: campaign, error: fetchError } = await supabase
        .from('campaigns')
        .select('status')
        .eq('id', campaignId)
        .single()

    if (fetchError) {
        console.error('[deleteCampaign] Fetch error:', fetchError)
        return { error: 'Campaign not found' }
    }

    if (campaign.status === 'running') {
        return { error: 'Cannot delete a running campaign. Pause it first.' }
    }

    // Delete campaign calls first (foreign key constraint)
    const { error: callsError } = await supabase
        .from('campaign_calls')
        .delete()
        .eq('campaign_id', campaignId)

    if (callsError) {
        console.error('[deleteCampaign] Calls delete error:', callsError)
        return { error: 'Failed to delete campaign calls' }
    }

    // Delete the campaign
    const { error } = await supabase
        .from('campaigns')
        .delete()
        .eq('id', campaignId)

    if (error) {
        console.error('[deleteCampaign] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/outbound')
    return { success: true }
}

/**
 * Update a campaign call status
 * Called by webhook handler
 */
export async function updateCampaignCallStatus(
    vapiCallId: string,
    status: CampaignCall['call_status'],
    bookingId?: string
) {
    const supabase = await createSupabaseServerClient()

    const updateData: Record<string, unknown> = { call_status: status }
    if (bookingId) {
        updateData.booking_id = bookingId
    }

    const { error } = await supabase
        .from('campaign_calls')
        .update(updateData)
        .eq('vapi_call_id', vapiCallId)

    if (error) {
        console.error('[updateCampaignCallStatus] Error:', error)
        return { error: error.message }
    }

    return { success: true }
}

/**
 * Get next queued call for a campaign
 */
export async function getNextQueuedCall(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('campaign_calls')
        .select('*')
        .eq('campaign_id', campaignId)
        .eq('call_status', 'queued')
        .order('created_at', { ascending: true })
        .limit(1)
        .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
        console.error('[getNextQueuedCall] Error:', error)
        return { error: error.message }
    }

    return { data: data as CampaignCall | null }
}

/**
 * Mark campaign as completed
 */
export async function completeCampaign(campaignId: string) {
    const supabase = await createSupabaseServerClient()

    const { error } = await supabase
        .from('campaigns')
        .update({ status: 'completed' })
        .eq('id', campaignId)

    if (error) {
        console.error('[completeCampaign] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/outbound')
    return { success: true }
}

/**
 * Get call details from Vapi (Transcript, Recording, specific analysis)
 */
export async function getVapiCallDetails(vapiCallId: string) {
    if (!vapiCallId) return { error: 'No Vapi Call ID provided' }

    const privateKey = process.env.VAPI_PRIVATE_KEY
    if (!privateKey) {
        console.error('VAPI_PRIVATE_KEY not configured')
        return { error: 'Server configuration error' }
    }

    try {
        const res = await fetch(`https://api.vapi.ai/call/${vapiCallId}`, {
            headers: {
                'Authorization': `Bearer ${privateKey}`
            }
        })

        if (!res.ok) {
            const text = await res.text()
            console.error('[getVapiCallDetails] API Error:', res.status, text)
            return { error: `Vapi API error: ${res.status}` }
        }

        const data = await res.json()
        return {
            data: {
                transcript: data.transcript,
                recordingUrl: data.recordingUrl,
                summary: data.analysis?.summary,
                endedReason: data.endedReason,
                cost: data.cost,
                duration: data.durationSeconds
            }
        }
    } catch (err) {
        console.error('[getVapiCallDetails] Exception:', err)
        return { error: 'Failed to fetch call details' }
    }
}

/**
 * Get paginated call logs
 */
export async function getAllCallLogs(limit = 20, offset = 0) {
    const supabase = await createSupabaseServerClient()

    const { data, error, count } = await supabase
        .from('campaign_calls')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

    if (error) {
        console.error('[getAllCallLogs] Error:', error)
        return { error: error.message }
    }

    return { data: data as CampaignCall[], count }
}
