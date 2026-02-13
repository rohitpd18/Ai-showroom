'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'

export type Customer = {
    id: string
    phone: string
    name: string | null
    vehicle_model: string | null
    vehicle_plate: string | null
    created_at: string
    updated_at: string
}

/**
 * Get all customers
 */
export async function getCustomers() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)

    if (error) {
        console.error('[getCustomers] Error:', error)
        return { error: error.message }
    }

    return { data: data as Customer[] }
}

/**
 * Get customers with valid phone numbers for outbound campaigns
 */
export async function getCustomersForCampaign() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('customers')
        .select('id, phone, name')
        .not('phone', 'is', null)
        .order('name', { ascending: true })
        .limit(500)

    if (error) {
        console.error('[getCustomersForCampaign] Error:', error)
        return { error: error.message }
    }

    return { data: data as Pick<Customer, 'id' | 'phone' | 'name'>[] }
}
