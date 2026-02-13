'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// Server-side validation schemas
const DriverSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    // E.164 Validation: + followed by 10-15 digits
    phone: z.string().regex(/^\+[1-9]\d{9,14}$/, 'Must be E.164 format (e.g. +1234567890)')
})

const UpdateDriverSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    phone: z.string().regex(/^\+[1-9]\d{9,14}$/, 'Must be E.164 format').optional(),
})

const DriverStatusSchema = z.enum(['available', 'busy', 'offline'])

export async function getDrivers() {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .order('name')
    if (error) return { error: error.message }
    return { data }
}

/**
 * Gets the driver record for the currently authenticated user
 * Returns driver data if user is a driver, error otherwise
 * Task 2.1: Story 4.2 - Driver Mobile View
 */
export async function getDriverForCurrentUser() {
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('user_id', user.id)
        .single()

    if (error || !data) {
        return { error: 'Not a driver' }
    }

    return { data }
}

export async function createDriver(formData: { name: string; phone: string }) {
    // Server-side validation
    const validation = DriverSchema.safeParse(formData)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        .from('drivers')
        .insert({
            name: validation.data.name,
            phone: validation.data.phone,
            status: 'offline'
        })

    if (error) return { error: error.message }

    revalidatePath('/drivers')
    return { success: true }
}

export async function updateDriver(id: string, data: { name?: string; phone?: string }) {
    // Server-side validation
    const validation = UpdateDriverSchema.safeParse({ id, ...data })
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const updateData: { name?: string; phone?: string } = {}
    if (data.name) updateData.name = data.name
    if (data.phone) updateData.phone = data.phone

    const { error } = await supabase
        .from('drivers')
        .update(updateData)
        .eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/drivers')
    return { success: true }
}

export async function updateDriverStatus(id: string, status: 'available' | 'busy' | 'offline') {
    // Server-side validation
    const statusValidation = DriverStatusSchema.safeParse(status)
    if (!statusValidation.success) {
        return { error: 'Invalid status value' }
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        .from('drivers')
        .update({ status })
        .eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/drivers')
    return { success: true }
}

export async function deleteDriver(id: string) {
    if (!id || typeof id !== 'string') {
        return { error: 'Invalid driver ID' }
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        .from('drivers')
        .delete()
        .eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/drivers')
    return { success: true }
}

/**
 * Bulk create drivers
 */
export async function bulkCreateDrivers(drivers: { name: string; phone: string }[]) {
    // 1. Validate all inputs
    const validDrivers: { name: string; phone: string; status: 'offline' }[] = []
    const errors: string[] = []

    for (let i = 0; i < drivers.length; i++) {
        const d = drivers[i]
        const validation = DriverSchema.safeParse(d)
        if (validation.success) {
            validDrivers.push({ ...validation.data, status: 'offline' })
        } else {
            errors.push(`Row ${i + 1}: ${validation.error.issues[0].message}`)
        }
    }

    if (validDrivers.length === 0) {
        return { error: 'No valid drivers found to import', details: errors }
    }

    const supabase = await createSupabaseServerClient()

    // 2. Check for existing phones to avoid unique constraint violations if possible
    // (Optimization: We could skip this and let DB error, but checking gives better feedback)
    const phones = validDrivers.map(d => d.phone)
    const { data: existing } = await supabase
        .from('drivers')
        .select('phone')
        .in('phone', phones)

    const existingPhones = new Set(existing?.map(e => e.phone) || [])

    const toInsert = validDrivers.filter(d => !existingPhones.has(d.phone))

    if (toInsert.length === 0) {
        return {
            error: 'All valid drivers already exist',
            details: errors.concat(validDrivers.map(d => `${d.name}: Phone ${d.phone} already exists`))
        }
    }

    // 3. Insert
    const { error } = await supabase
        .from('drivers')
        .insert(toInsert)

    if (error) {
        return { error: error.message, details: errors }
    }

    revalidatePath('/drivers')

    return {
        success: true,
        count: toInsert.length,
        skipped: existingPhones.size,
        errors: errors
    }
}
