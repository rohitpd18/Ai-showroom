'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const VehicleSchema = z.object({
    make: z.string().min(1, 'Make is required'),
    model: z.string().min(1, 'Model is required'),
    year: z.coerce.number().min(1900).max(new Date().getFullYear() + 1),
    license_plate: z.string().min(1, 'License plate is required'),
    vin: z.string().optional(),
    status: z.enum(['active', 'maintenance', 'retired']).default('active'),
})

export type Vehicle = {
    id: string
    make: string
    model: string
    year: number
    license_plate: string
    vin: string | null
    status: 'active' | 'maintenance' | 'retired'
    created_at: string
}

export async function getVehicles() {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .from('vehicles' as any)
        .select('*')
        .order('created_at', { ascending: false })

    if (error) return { error: error.message }
    return { data: data as unknown as Vehicle[] }
}

export async function createVehicle(formData: z.infer<typeof VehicleSchema>) {
    const validation = VehicleSchema.safeParse(formData)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .from('vehicles' as any)
        .insert(validation.data)

    if (error) return { error: error.message }
    revalidatePath('/vehicles')
    return { success: true }
}

export async function updateVehicle(id: string, formData: Partial<z.infer<typeof VehicleSchema>>) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .from('vehicles' as any)
        .update(formData)
        .eq('id', id)

    if (error) return { error: error.message }
    revalidatePath('/vehicles')
    return { success: true }
}

export async function deleteVehicle(id: string) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .from('vehicles' as any)
        .delete()
        .eq('id', id)

    if (error) return { error: error.message }
    revalidatePath('/vehicles')
    return { success: true }
}

export async function bulkCreateVehicles(vehicles: { make: string; model: string; year: number; license_plate: string }[]) {
    const supabase = await createSupabaseServerClient()
    const results = {
        count: 0,
        skipped: 0,
        errors: [] as string[],
        success: true,
        error: undefined as string | undefined
    }

    // Validate all first
    const validVehicles = []
    for (const v of vehicles) {
        const validation = VehicleSchema.safeParse(v)
        if (!validation.success) {
            results.errors.push(`Invalid data for ${v.license_plate}: ${validation.error.issues[0].message}`)
            results.skipped++
            continue
        }
        validVehicles.push(validation.data)
    }

    if (validVehicles.length === 0 && vehicles.length > 0) {
        return { ...results, success: false, error: "No valid vehicles to import" }
    }

    // Insert valid ones
    // We do one by one or bulk? Bulk is better but error handling is trickier if one fails.
    // Let's do one by one to count success/skipped accurately given Supabase simple insert behavior without complex conflict handling logic setup
    // Or better: try bulk insert and catch error?
    // Using one-by-one for detailed feedback as requested in the Dialog logic

    for (const v of validVehicles) {
        // Check for existing license plate if unique constraint exists? Assuming unique license plate.
        // Let's try insert.
        const { error } = await supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from('vehicles' as any)
            .insert(v)

        if (error) {
            results.errors.push(`Failed to import ${v.license_plate}: ${error.message}`)
            results.skipped++
        } else {
            results.count++
        }
    }

    revalidatePath('/vehicles')
    return results
}
