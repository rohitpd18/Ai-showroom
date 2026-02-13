/**
 * Check Availability Tool Handler
 * Story 2.3: Slot Query & Availability Logic
 */

import { getSupabaseClient } from "../../_shared/supabase.ts";
import { CheckAvailabilityToolSchema, CheckAvailabilityInput } from "../../_shared/tools.ts";

export interface AvailabilityResult {
    date: string;
    time?: string;
    totalCapacity: number;
    bookedCount: number;
    availableSlots: number;
    isAvailable: boolean;
    message: string;
    alternatives?: string[];
}

/**
 * Queries slot availability for a given date
 * @param input - Tool input with queryDate and optional queryTime
 * @returns Availability status and message
 */
export async function checkAvailability(input: CheckAvailabilityInput): Promise<AvailabilityResult> {
    // Validate input
    const parseResult = CheckAvailabilityToolSchema.safeParse(input);
    if (!parseResult.success) {
        console.error("[checkAvailability] Invalid input:", JSON.stringify(parseResult.error.format()));
        throw new Error("Invalid date format. Expected ISO date (YYYY-MM-DD)");
    }

    const { queryDate, queryTime } = parseResult.data;

    try {
        const supabase = getSupabaseClient();

        // Call DB function
        const { data, error } = await supabase
            .rpc("check_slot_availability", { target_date: queryDate });

        if (error) {
            console.error("[checkAvailability] DB error:", error);
            throw new Error("Failed to check availability");
        }

        if (!data || data.length === 0) {
            // No slots configured for this date - different from Holiday
            return {
                date: queryDate,
                time: queryTime,
                totalCapacity: 0,
                bookedCount: 0,
                availableSlots: 0,
                isAvailable: false,
                message: "No service slots configured for this date",
            };
        }

        const result = data[0];

        // Generate user-friendly message with alternatives if full
        let message: string;
        let alternatives: string[] | undefined;

        if (!result.is_available) {
            if (result.total_capacity === 0) {
                message = "Unavailable - Holiday/Closed";
            } else {
                message = `Fully booked (${result.booked_count}/${result.total_capacity} slots taken)`;
                // Suggest next 3 days as alternatives
                alternatives = await findAlternativeDates(supabase, queryDate, 3);
            }
        } else {
            message = `Available (${result.available_slots} of ${result.total_capacity} slots open)`;
            if (queryTime) {
                message += ` for ${queryTime}`;
            }
        }

        return {
            date: result.date,
            time: queryTime,
            totalCapacity: result.total_capacity,
            bookedCount: result.booked_count,
            availableSlots: result.available_slots,
            isAvailable: result.is_available,
            message,
            alternatives,
        };
    } catch (error) {
        console.error("[checkAvailability] Exception:", error);
        throw error;
    }
}

/**
 * Find alternative available dates
 */
async function findAlternativeDates(
    supabase: ReturnType<typeof getSupabaseClient>,
    fromDate: string,
    count: number
): Promise<string[]> {
    const alternatives: string[] = [];
    const startDate = new Date(fromDate);

    for (let i = 1; i <= 7 && alternatives.length < count; i++) {
        const checkDate = new Date(startDate);
        checkDate.setDate(checkDate.getDate() + i);
        const dateStr = checkDate.toISOString().split('T')[0];

        try {
            const { data } = await supabase.rpc("check_slot_availability", { target_date: dateStr });
            if (data && data.length > 0 && data[0].is_available) {
                alternatives.push(dateStr);
            }
        } catch {
            // Skip on error
        }
    }

    return alternatives;
}
