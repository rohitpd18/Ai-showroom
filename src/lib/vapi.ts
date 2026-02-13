/**
 * Vapi API Client Helper
 * Story 3.5: Outbound Campaign Manager
 * 
 * Server-side only - never expose VAPI_API_KEY to client
 */

const VAPI_API_URL = 'https://api.vapi.ai'

export interface VapiOutboundCallParams {
    phoneNumber: string // E.164 format
    customContext?: string
    campaignCallId: string // For tracking in webhook
    customerName?: string
}

export interface VapiCallResponse {
    id: string
    status: string
    createdAt: string
}

/**
 * Formats phone number to E.164 format
 */
export function formatToE164(phone: string): string {
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, '')

    // If it already starts with +, return as is (after cleaning)
    if (phone.startsWith('+')) {
        return `+${digits}`
    }

    // If it starts with country code (91 for India), add +
    if (digits.startsWith('91') && digits.length >= 12) {
        return `+${digits}`
    }

    // If it's a 10-digit Indian number, add +91
    if (digits.length === 10) {
        return `+91${digits}`
    }

    // Return with + prefix as fallback
    return `+${digits}`
}

/**
 * Validates E.164 phone number format
 */
export function isValidE164(phone: string): boolean {
    return /^\+\d{10,15}$/.test(phone)
}

import { createSupabaseServerClient } from '@/lib/supabase/server'

/**
 * Default system prompt if none is configured
 */
export const defaultSystemPrompt = `You are a helpful service assistant for Ikka Car Showroom.
You are making an outbound call to a customer.
{{customerName}}

Your goal is to:
1. Greet the customer professionally
2. Ask if they would like to schedule a service appointment
3. If interested, check availability and book a slot

{{customContext}}

Be concise, friendly, and professional. If they're not interested, thank them and end the call politely.`

/**
 * Triggers an outbound call via Vapi API
 * AC3: Outbound Call Triggering
 * AC6: Custom Context Instructions
 */
export async function triggerOutboundCall(params: VapiOutboundCallParams): Promise<{
    success: boolean
    callId?: string
    error?: string
}> {
    const apiKey = process.env.VAPI_API_KEY
    const phoneNumberId = process.env.VAPI_PHONE_ID

    // Validate environment variables
    if (!apiKey) {
        console.error('[vapi] Missing VAPI_API_KEY')
        return { success: false, error: 'VAPI_API_KEY not configured' }
    }

    if (!phoneNumberId) {
        console.error('[vapi] Missing VAPI_PHONE_ID')
        return { success: false, error: 'VAPI_PHONE_ID not configured' }
    }

    // Validate phone number
    const formattedPhone = formatToE164(params.phoneNumber)
    if (!isValidE164(formattedPhone)) {
        return { success: false, error: `Invalid phone number format: ${params.phoneNumber}` }
    }

    // Fetch system prompt from config
    const supabase = await createSupabaseServerClient()
    const { data: configData } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'system_prompt')
        .single()

    let systemPrompt = (configData?.value as { prompt?: string })?.prompt || defaultSystemPrompt

    // Replace placeholders
    const customerNameContext = params.customerName
        ? `The customer's name is ${params.customerName}.`
        : ''

    systemPrompt = systemPrompt
        .replace('{{customerName}}', customerNameContext)
        .replace('{{customContext}}', params.customContext || '')

    const payload = {
        phoneNumberId,
        customer: {
            number: formattedPhone,
            name: params.customerName,
        },
        assistant: {
            model: {
                provider: 'openai',
                model: 'gpt-4o-mini',
            },
            firstMessage: params.customerName
                ? `Hi ${params.customerName}, this is Ikka Car Showroom calling. Do you have a moment to discuss your vehicle service?`
                : 'Hi, this is Ikka Car Showroom calling. Do you have a moment to discuss your vehicle service?',
            systemPrompt: systemPrompt,
        },
        metadata: {
            campaign_call_id: params.campaignCallId,
            direction: 'outbound',
        },
    }

    try {
        const response = await fetch(`${VAPI_API_URL}/call`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        })

        if (!response.ok) {
            const errorText = await response.text()
            console.error('[vapi] API error:', response.status, errorText)
            return { success: false, error: `Vapi API error: ${response.status}` }
        }

        const data = await response.json() as VapiCallResponse
        console.log(`[vapi] Call initiated: ${data.id}`)

        return { success: true, callId: data.id }
    } catch (error) {
        console.error('[vapi] Request failed:', error)
        return { success: false, error: 'Failed to initiate call' }
    }
}
