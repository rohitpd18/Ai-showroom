/**
 * Customer lookup helper for Vapi webhook handler
 * Story 2.2: Caller Identification & Lookup
 */

import { getSupabaseClient } from "../_shared/supabase.ts";

export interface CustomerInfo {
    id: string;
    name: string;
    phone: string;
    vehicleModel: string | null;
    vehiclePlate: string | null;
}

/**
 * Normalizes phone number to E.164 format for consistent lookup
 * @param phone - Raw phone number from Vapi
 * @returns Normalized phone number
 */
export function normalizePhoneNumber(phone: string): string {
    // Remove all non-digit characters except leading +
    let normalized = phone.replace(/[^\d+]/g, "");

    // Ensure it starts with +
    if (!normalized.startsWith("+")) {
        const defaultCountryCode = Deno.env.get("DEFAULT_COUNTRY_CODE") || "91";
        const codeLength = defaultCountryCode.length;

        // If length matches 10 (common case), add country code
        if (normalized.length === 10) {
            normalized = "+" + defaultCountryCode + normalized;
        }
        // If it starts with country code but missing +, add it
        else if (normalized.startsWith(defaultCountryCode) && normalized.length === (10 + codeLength)) {
            normalized = "+" + normalized;
        }
    }

    return normalized;
}

/**
 * Looks up customer by phone number
 * @param phone - Customer phone number (will be normalized)
 * @returns CustomerInfo if found, null otherwise
 */
export async function lookupCustomerByPhone(
    phone: string
): Promise<CustomerInfo | null> {
    const normalizedPhone = normalizePhoneNumber(phone);

    try {
        const supabase = getSupabaseClient();

        const { data, error } = await supabase
            .from("customers")
            .select("id, name, phone, vehicle_model, vehicle_plate")
            .eq("phone", normalizedPhone)
            .single();

        if (error) {
            // PGRST116 = not found
            if (error.code === "PGRST116") {
                console.log(`[lookup] Customer not found for phone: ${normalizedPhone}`);
                return null;
            }
            console.error("[lookup] Error querying customer:", error.message);
            return null;
        }

        return {
            id: data.id,
            name: data.name,
            phone: data.phone,
            vehicleModel: data.vehicle_model,
            vehiclePlate: data.vehicle_plate,
        };
    } catch (error) {
        console.error("[lookup] Exception during customer lookup:", error);
        return null;
    }
}
