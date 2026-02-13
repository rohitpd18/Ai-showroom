/**
 * Cancel Booking Tool Handler
 * Story 2.4: Booking Creation & Modification
 */

import { getSupabaseClient } from "../../_shared/supabase.ts";
import { CancelBookingToolSchema, CancelBookingInput } from "../../_shared/tools.ts";
import { lookupCustomerByPhone } from "../lookup.ts";

interface CancelResult {
    success: boolean;
    message: string;
}

interface BookingRecord {
    id: string;
    customer_id: string;
    status: string;
    service_slot_id: string;
}

/**
 * Finds booking by ID or by customer phone + date
 */
async function findBooking(
    bookingId?: string,
    customerId?: string,
    bookingDate?: string
): Promise<BookingRecord | null> {
    const supabase = getSupabaseClient();

    if (bookingId) {
        // Direct lookup by ID
        const { data, error } = await supabase
            .from("bookings")
            .select("id, customer_id, status, service_slot_id")
            .eq("id", bookingId)
            .single();

        if (error || !data) {
            return null;
        }
        return data;
    }

    if (customerId && bookingDate) {
        // Lookup by customer + date range (timezone-aware)
        const startOfDay = `${bookingDate}T00:00:00+05:30`;
        const endOfDay = `${bookingDate}T23:59:59+05:30`;

        const { data, error } = await supabase
            .from("bookings")
            .select("id, customer_id, status, service_slot_id, service_slots!inner(slot_time)")
            .eq("customer_id", customerId)
            .eq("status", "confirmed")
            .gte("service_slots.slot_time", startOfDay)
            .lte("service_slots.slot_time", endOfDay)
            .limit(1)
            .single();

        if (error || !data) {
            return null;
        }
        return data;
    }

    return null;
}

/**
 * Cancels a booking after verifying ownership
 * @param input - Tool input with bookingId OR (customerPhone + bookingDate)
 * @returns Cancellation result
 */
export async function cancelBooking(input: CancelBookingInput): Promise<CancelResult> {
    // Validate input
    const parseResult = CancelBookingToolSchema.safeParse(input);
    if (!parseResult.success) {
        console.error("[cancelBooking] Invalid input:", JSON.stringify(parseResult.error.format()));
        return {
            success: false,
            message: "Please provide either a booking ID or your phone number with the booking date.",
        };
    }

    const { bookingId, customerPhone, bookingDate } = parseResult.data;
    console.log(`[cancelBooking] Processing cancellation - ID: ${bookingId}, Phone: ${customerPhone}, Date: ${bookingDate}`);

    try {
        const supabase = getSupabaseClient();

        // Step 1: Lookup customer by phone for verification
        // SECURITY FIX: Always require phone verification, even when using bookingId
        if (!customerPhone) {
            return {
                success: false,
                message: "Please provide your phone number to verify your identity.",
            };
        }

        const customer = await lookupCustomerByPhone(customerPhone);
        if (!customer) {
            return {
                success: false,
                message: "I couldn't find your account. Please verify your phone number.",
            };
        }

        // Step 2: Find the booking
        const booking = await findBooking(bookingId, customer.id, bookingDate);
        if (!booking) {
            return {
                success: false,
                message: "I couldn't find that booking. Please verify the details.",
            };
        }

        // Step 3: ALWAYS verify ownership (SECURITY FIX)
        if (booking.customer_id !== customer.id) {
            console.warn("[cancelBooking] Ownership mismatch - attempted unauthorized cancellation");
            return {
                success: false,
                message: "This booking doesn't belong to your account.",
            };
        }

        // Step 4: Check if already cancelled
        if (booking.status === "cancelled") {
            return {
                success: false,
                message: "This booking has already been cancelled.",
            };
        }

        // Step 5: Update status to cancelled (Trigger handles booked_count decrement)
        const { error } = await supabase
            .from("bookings")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("id", booking.id);

        if (error) {
            console.error("[cancelBooking] DB error:", error);
            return {
                success: false,
                message: "Sorry, I couldn't cancel your booking. Please try again.",
            };
        }

        console.log(`[cancelBooking] Success: Booking ${booking.id} cancelled`);
        return {
            success: true,
            message: "Your booking has been cancelled. The slot is now available for others.",
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.stack || error.message : String(error);
        console.error("[cancelBooking] Exception:", errorMessage);
        return {
            success: false,
            message: "An error occurred while cancelling your booking. Please try again.",
        };
    }
}
