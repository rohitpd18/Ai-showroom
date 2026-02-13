import { z } from 'zod'

export const createBookingSchema = z.object({
    customer_id: z.string().uuid('Invalid customer ID'),
    service_slot_id: z.string().uuid('Invalid service slot ID').optional(),
    assigned_driver_id: z.string().uuid('Invalid driver ID').optional().nullable(),
    vehicle_details: z.object({
        make: z.string().optional(),
        model: z.string().optional(),
        year: z.number().optional(),
        plate: z.string().optional(),
    }).optional().nullable(),
})

export const updateBookingSchema = z.object({
    id: z.string().uuid('Invalid booking ID'),
    service_slot_id: z.string().uuid('Invalid service slot ID').optional(),
    assigned_driver_id: z.string().uuid('Invalid driver ID').optional().nullable(),
    status: z.enum(['pending', 'confirmed', 'cancelled', 'completed', 'in_progress', 'on_call']).optional(),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>
