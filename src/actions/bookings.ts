'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import {
    createBookingSchema,
    updateBookingSchema,
    type CreateBookingInput,
    type UpdateBookingInput
} from '@/lib/schemas'

export type Booking = {
    id: string
    customer_id: string
    service_slot_id: string | null
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'in_progress' | 'on_call'
    vehicle_details: Record<string, unknown> | null
    assigned_driver_id: string | null
    created_at: string | null
    updated_at: string | null
    // Joined fields
    customer?: {
        id: string
        name: string
        phone: string
        vehicle_model: string | null
    } | null
    service_slot?: {
        id: string
        slot_time: string
        capacity: number
        booked_count: number
    } | null
    driver?: {
        id: string
        name: string
        status: string
    } | null
}

export async function getBookings() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('bookings')
        .select(`
      *,
      service_slot:service_slots(*),
      driver:drivers(*)
    `)
        .order('created_at', { ascending: false })
        .limit(50)

    if (error) {
        console.error('[getBookings] Error:', error)
        return { error: error.message }
    }

    return { data: data as unknown as Booking[] }
}

export async function getTodaysBookings() {
    const supabase = await createSupabaseServerClient()
    // Get today's bookings (simplified query without date filter for now)

    const { data, error } = await supabase
        .from('bookings')
        .select(`
      *,
      service_slot:service_slots(*),
      driver:drivers(*)
    `)
        .order('created_at', { ascending: false })
        .limit(20)

    if (error) {
        console.error('[getTodaysBookings] Error:', error)
        return { error: error.message }
    }

    return { data: data as unknown as Booking[] }
}

export async function updateBookingStatus(
    bookingId: string,
    status: Booking['status']
) {
    const supabase = await createSupabaseServerClient()

    const { error } = await supabase
        .from('bookings')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', bookingId)

    if (error) {
        console.error('[updateBookingStatus] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/')
    return { success: true }
}

export async function cancelBooking(bookingId: string) {
    const supabase = await createSupabaseServerClient()

    const { error } = await supabase
        .from('bookings')
        .update({
            status: 'cancelled',
            updated_at: new Date().toISOString()
        })
        .eq('id', bookingId)

    if (error) {
        console.error('[cancelBooking] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/')
    return { success: true }
}

// NEW: Create Booking with slot capacity check
export async function createBooking(input: CreateBookingInput) {
    const validation = createBookingSchema.safeParse(input)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()

    // Check slot capacity if slot is provided
    if (input.service_slot_id) {
        const { data: hasCapacity, error: capacityError } = await supabase
            .rpc('check_slot_capacity', { slot_id: input.service_slot_id })

        if (capacityError) {
            console.error('[createBooking] Capacity check error:', capacityError)
            return { error: 'Failed to check slot capacity' }
        }

        if (!hasCapacity) {
            return { error: 'Selected time slot is fully booked' }
        }
    }

    const { data, error } = await supabase
        .from('bookings')
        .insert({
            customer_id: input.customer_id,
            service_slot_id: input.service_slot_id || null,
            assigned_driver_id: input.assigned_driver_id || null,
            vehicle_details: input.vehicle_details || null,
            status: 'pending',
        })
        .select()
        .single()

    if (error) {
        console.error('[createBooking] Error:', error)
        return { error: error.message }
    }

    revalidatePath('/')
    return { data }
}

// NEW: Update Booking
export async function updateBooking(input: UpdateBookingInput) {
    const validation = updateBookingSchema.safeParse(input)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const supabase = await createSupabaseServerClient()

    // Task 2.2: Get current booking to check driver (for completion RPC)
    let currentDriverId: string | null = null
    if (input.status === 'completed') {
        const { data: currentBooking } = await supabase
            .from('bookings')
            .select('assigned_driver_id')
            .eq('id', input.id)
            .single()
        currentDriverId = currentBooking?.assigned_driver_id ?? null
    }

    const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
    }

    if (input.service_slot_id !== undefined) {
        updateData.service_slot_id = input.service_slot_id
    }
    if (input.assigned_driver_id !== undefined) {
        updateData.assigned_driver_id = input.assigned_driver_id
    }
    if (input.status !== undefined) {
        updateData.status = input.status
    }

    const { data, error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', input.id)
        .select()
        .single()

    if (error) {
        console.error('[updateBooking] Error:', error)
        return { error: error.message }
    }

    // Task 2.3: Call RPC to update driver status on completion
    if (input.status === 'completed' && currentDriverId) {
        // Use type-safe RPC call
        const { error: rpcError } = await supabase.rpc('update_driver_status_on_completion', {
            p_driver_id: currentDriverId
        })

        if (rpcError) {
            console.error('[updateBooking] RPC error:', rpcError)
            // Don't fail the update, just log - booking is already completed
        }
    }

    revalidatePath('/')
    return { data }
}

// Helper: Get single booking by ID
export async function getBookingById(id: string) {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('bookings')
        .select(`
            *,
            customers ( id, name, phone ),
            drivers ( id, name, status ),
            service_slots ( id, slot_time, capacity, booked_count )
        `)
        .eq('id', id)
        .single()

    if (error) {
        console.error('[getBookingById] Error:', error)
        return { error: error.message }
    }

    return { data }
}

// Helper: Get all customers for dropdown
export async function getCustomers() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('customers')
        .select('id, name, phone')
        .order('name')

    if (error) {
        console.error('[getCustomers] Error:', error)
        return { error: error.message }
    }

    return { data }
}

// Helper: Get all service slots for dropdown
export async function getAvailableSlots() {
    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
        .from('service_slots')
        .select('id, slot_time, capacity, booked_count')
        .order('slot_time')

    if (error) {
        console.error('[getAvailableSlots] Error:', error)
        return { error: error.message }
    }

    return { data }
}
