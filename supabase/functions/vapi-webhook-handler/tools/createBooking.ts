/**
 * Create Booking Tool Handler
 * Story 2.4: Booking Creation & Modification
 */

import { getSupabaseClient } from "../../_shared/supabase.ts";
import { CreateBookingToolSchema, CreateBookingInput } from "../../_shared/tools.ts";
import { lookupCustomerByPhone } from "../lookup.ts";
import { checkAvailability } from "./checkAvailability.ts";

// Constants
const BOOKING_REF_LENGTH = 8;

interface BookingResult {
    success: boolean;
    bookingId?: string;
    message: string;
    alternatives?: string[];
}

interface CreateBookingRpcResult {
    success: boolean;
    booking_id?: string;
    reason?: string;
    message?: string;
}

/**
 * Finds service slot for a given date with timezone-aware handling
 */
async function findSlotForDate(date: string): Promise<{ id: string } | null> {
    const supabase = getSupabaseClient();

    // Use IST offset for Indian timezone (+05:30)
    // This ensures date matching works for local users
    const startOfDay = `${date}T00:00:00+05:30`;
    const endOfDay = `${date}T23:59:59+05:30`;

    const { data, error } = await supabase
        .from("service_slots")
        .select("id")
        .gte("slot_time", startOfDay)
        .lte("slot_time", endOfDay)
        .limit(1)
        .single();

    if (error || !data) {
        console.warn("[createBooking] No slot found for date:", date);
        return null;
    }

    return data;
}

/**
 * Checks if customer already has a confirmed booking on this date
 */
async function hasExistingBooking(customerId: string, date: string): Promise<boolean> {
    const supabase = getSupabaseClient();

    const startOfDay = `${date}T00:00:00+05:30`;
    const endOfDay = `${date}T23:59:59+05:30`;

    const { data } = await supabase
        .from("bookings")
        .select("id, service_slots!inner(slot_time)")
        .eq("customer_id", customerId)
        .eq("status", "confirmed")
        .gte("service_slots.slot_time", startOfDay)
        .lte("service_slots.slot_time", endOfDay)
        .limit(1);

    return data !== null && data.length > 0;
}

/**
 * Creates a booking using the atomic RPC
 * @param input - Tool input with bookingDate, customerPhone, optional vehicleDetails
 * @returns Booking result with confirmation or alternatives
 */
export async function createBooking(input: CreateBookingInput): Promise<BookingResult> {
    // Validate input
    const parseResult = CreateBookingToolSchema.safeParse(input);
    if (!parseResult.success) {
        console.error("[createBooking] Invalid input:", JSON.stringify(parseResult.error.format()));
        return {
            success: false,
            message: "Invalid booking details. Please provide a valid date and phone number.",
        };
    }

    const { bookingDate, bookingTime, customerPhone, vehicleDetails } = parseResult.data;
    console.log(`[createBooking] Processing booking for ${bookingDate} by ${customerPhone}`);

    try {
        const supabase = getSupabaseClient();

        // Step 1: Lookup customer by phone (using shared lookup from Story 2.2)
        const customer = await lookupCustomerByPhone(customerPhone);
        if (!customer) {
            return {
                success: false,
                message: "I couldn't find your account. Would you like to register first?",
            };
        }

        // Step 2: Check for existing booking on same date (prevent double-booking)
        if (await hasExistingBooking(customer.id, bookingDate)) {
            return {
                success: false,
                message: "You already have a booking for that date. Would you like to reschedule instead?",
            };
        }

        // Step 3: Find slot for the date
        const slot = await findSlotForDate(bookingDate);
        if (!slot) {
            return {
                success: false,
                message: `No service slots are available for ${bookingDate}. Would you like to check another date?`,
            };
        }

        // Step 4: Call atomic booking RPC
        const { data, error } = await supabase.rpc("create_booking_atomic", {
            p_customer_id: customer.id,
            p_service_slot_id: slot.id,
            p_vehicle_details: vehicleDetails || null,
        });

        if (error) {
            console.error("[createBooking] RPC error:", error);
            return {
                success: false,
                message: "Sorry, I couldn't complete the booking. Please try again.",
            };
        }

        const result = data as CreateBookingRpcResult;

        // Step 5: Handle response
        if (result.success) {
            const formattedDate = new Date(bookingDate).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
            });
            const timeStr = bookingTime ? ` at ${bookingTime}` : "";

            console.log(`[createBooking] Success: Booking ${result.booking_id} created`);
            return {
                success: true,
                bookingId: result.booking_id,
                message: `Your service appointment is confirmed for ${formattedDate}${timeStr}. Your booking reference is ${result.booking_id?.substring(0, BOOKING_REF_LENGTH).toUpperCase()}.`,
            };
        }

        // Booking failed (slot full)
        if (result.reason === "FULL") {
            console.log("[createBooking] Slot full, fetching alternatives...");

            // Reuse checkAvailability to get alternatives
            const availability = await checkAvailability({ queryDate: bookingDate });

            return {
                success: false,
                message: "That time is actually full now.",
                alternatives: availability.alternatives,
            };
        }

        // Other failure
        return {
            success: false,
            message: result.message || "Booking could not be completed.",
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.stack || error.message : String(error);
        console.error("[createBooking] Exception:", errorMessage);
        return {
            success: false,
            message: "An error occurred while processing your booking. Please try again.",
        };
    }
}
