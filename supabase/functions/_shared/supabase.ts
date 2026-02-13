/**
 * Supabase client factory for Edge Functions
 * Uses service role key to bypass RLS for config checks
 */

import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";

let supabaseClient: SupabaseClient | null = null;

/**
 * Creates or returns a singleton Supabase client with service role privileges
 * @returns SupabaseClient instance
 */
export function getSupabaseClient(): SupabaseClient {
    if (supabaseClient) {
        return supabaseClient;
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceRoleKey) {
        throw new Error("Missing Supabase environment variables");
    }

    supabaseClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });

    return supabaseClient;
}

export interface EmergencyConfig {
    enabled: boolean;
    message?: string;
}

/**
 * Checks if emergency mode is enabled in app_config
 * @returns Promise<EmergencyConfig>
 */
export async function getEmergencyConfig(): Promise<EmergencyConfig> {
    try {
        const supabase = getSupabaseClient();

        const { data, error } = await supabase
            .from("app_config")
            .select("value")
            .eq("key", "emergency_mode")
            .single();

        if (error) {
            // PGRST116 = not found, which is expected if never set
            if (error.code === "PGRST116") {
                return { enabled: false };
            }
            console.error("[supabase] Error checking emergency mode:", error.message);
            // Default to false if we can't check
            return { enabled: false };
        }

        // Value is stored as JSONB
        const config = data?.value as EmergencyConfig | null;
        return {
            enabled: config?.enabled === true,
            message: config?.message,
        };
    } catch (error) {
        console.error("[supabase] Exception checking emergency mode:", error);
        return { enabled: false };
    }
}
