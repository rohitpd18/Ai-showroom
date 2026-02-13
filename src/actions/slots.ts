'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// Server-side validation schemas
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)')
const capacitySchema = z.number().int().min(1, 'Capacity must be at least 1').max(1000, 'Capacity cannot exceed 1000')

const upsertSlotSchema = z.object({
    date: dateSchema,
    capacity: capacitySchema,
})

const bulkSlotsSchema = z.object({
    startDate: dateSchema,
    endDate: dateSchema,
    capacity: capacitySchema,
}).refine(data => new Date(data.startDate) <= new Date(data.endDate), {
    message: 'Start date must be before or equal to end date',
})

export async function upsertSlotCapacity(date: string, capacity: number) {
    // Server-side validation
    const validation = upsertSlotSchema.safeParse({ date, capacity })
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        .from('service_slots')
        .upsert(
            { slot_time: date, capacity, booked_count: 0 },
            { onConflict: 'slot_time' }
        )
    if (error) return { error: error.message }
    revalidatePath('/settings/slots')
    return { success: true }
}

export async function upsertBulkSlots(startDate: string, endDate: string, capacity: number) {
    // Server-side validation
    const validation = bulkSlotsSchema.safeParse({ startDate, endDate, capacity })
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const dates: { slot_time: string; capacity: number; booked_count: number }[] = []

    const current = new Date(startDate)
    const end = new Date(endDate)
    while (current <= end) {
        dates.push({ slot_time: current.toISOString().split('T')[0], capacity, booked_count: 0 })
        current.setDate(current.getDate() + 1)
    }

    const { error } = await supabase.from('service_slots').upsert(dates, { onConflict: 'slot_time' })
    if (error) return { error: error.message }
    revalidatePath('/settings/slots')
    return { success: true, count: dates.length }
}

export async function deleteSlot(id: string) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.from('service_slots').delete().eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/settings/slots')
    return { success: true }
}

export async function getSlots(startDate: string, endDate: string) {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
        .from('service_slots')
        .select('*')
        .gte('slot_time', startDate)
        .lte('slot_time', endDate)
        .order('slot_time')
    if (error) return { error: error.message }
    return { data }
}
