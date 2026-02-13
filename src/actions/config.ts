'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const systemPromptSchema = z.object({
    prompt: z.string().min(1, 'Outbound prompt is required'),
    inboundPrompt: z.string().optional(),
    useDualPrompts: z.boolean().default(false),
})

export type UpdateSystemPromptInput = z.infer<typeof systemPromptSchema>

interface EmergencyConfig {
    enabled: boolean;
}

export async function getEmergencyMode() {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'emergency_mode')
        .single()

    // PGRST116 = not found, which is expected if never set
    if (error && error.code !== 'PGRST116') {
        return { error: error.message }
    }

    // Safe cast: Postgres JSONB -> JS Object
    const config = data?.value as EmergencyConfig | null
    return { enabled: config?.enabled || false }
}

export async function toggleEmergencyMode(enabled: boolean) {
    const supabase = await createSupabaseServerClient()

    const { error } = await supabase
        .from('app_config')
        .upsert(
            { key: 'emergency_mode', value: { enabled } },
            { onConflict: 'key' }
        )

    if (error) return { error: error.message }

    // Revalidate all paths since the banner affects all pages
    revalidatePath('/')
    revalidatePath('/drivers')
    revalidatePath('/settings')

    return { success: true, enabled }
}

/**
 * Get the current system prompt config from app_config
 */
export async function getSystemPrompt() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'system_prompt')
        .single()

    if (error && error.code !== 'PGRST116') {
        return { error: error.message }
    }

    const value = data?.value as { prompt?: string, inboundPrompt?: string, useDualPrompts?: boolean } | null

    return {
        data: {
            prompt: value?.prompt || '',
            inboundPrompt: value?.inboundPrompt || '',
            useDualPrompts: value?.useDualPrompts || false
        }
    }
}

/**
 * Update the system prompt in app_config
 */
export async function updateSystemPrompt(input: UpdateSystemPromptInput) {
    const validation = systemPromptSchema.safeParse(input)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const { prompt, inboundPrompt, useDualPrompts } = validation.data

    const { error } = await supabase
        .from('app_config')
        .upsert({
            key: 'system_prompt',
            value: { prompt, inboundPrompt, useDualPrompts }
        })

    if (error) {
        console.error('[updateSystemPrompt] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/settings/voice')
    return { success: true }
}
