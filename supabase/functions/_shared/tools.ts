/**
 * Vapi Tool Schema Definitions
 * Story 2.3: Check Availability Tool
 */

import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// ISO date regex: YYYY-MM-DD
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const CheckAvailabilityToolSchema = z.object({
    queryDate: z.string()
        .regex(ISO_DATE_REGEX, "Date must be in YYYY-MM-DD format")
        .refine((date) => !isNaN(Date.parse(date)), "Invalid date")
        .describe("ISO date string (YYYY-MM-DD) for the booking inquiry."),
    queryTime: z.string().optional().describe("Optional time in HH:mm format to check specific slot."),
});

export type CheckAvailabilityInput = z.infer<typeof CheckAvailabilityToolSchema>;

// Story 2.4: Create Booking Tool Schema
export const CreateBookingToolSchema = z.object({
    bookingDate: z.string()
        .regex(ISO_DATE_REGEX, "Date must be in YYYY-MM-DD format")
        .refine((date) => !isNaN(Date.parse(date)), "Invalid date")
        .describe("ISO date string (YYYY-MM-DD) for the service appointment."),
    bookingTime: z.string().optional()
        .describe("Optional time in HH:mm format for the appointment."),
    customerPhone: z.string()
        .regex(/^\+[1-9]\d{6,14}$/, "Phone must be in E.164 format (e.g., +919876543210)")
        .describe("Customer phone number in E.164 format (e.g., +919876543210)."),
    vehicleDetails: z.object({
        make: z.string().optional(),
        model: z.string().optional(),
        year: z.number().optional(),
        plate: z.string().optional(),
    }).optional().describe("Optional vehicle details for the booking."),
});

export type CreateBookingInput = z.infer<typeof CreateBookingToolSchema>;

// Story 2.4: Cancel Booking Tool Schema
export const CancelBookingToolSchema = z.object({
    bookingId: z.string().uuid().optional()
        .describe("UUID of the booking to cancel."),
    customerPhone: z.string()
        .regex(/^\+[1-9]\d{6,14}$/, "Phone must be in E.164 format")
        .describe("Customer phone for identity verification (required)."),
    bookingDate: z.string().optional()
        .describe("Date of booking to cancel (if not using bookingId)."),
}).refine(
    (data) => data.bookingId || data.bookingDate,
    { message: "Either bookingId OR bookingDate is required (phone always required)" }
);

export type CancelBookingInput = z.infer<typeof CancelBookingToolSchema>;

