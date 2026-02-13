/**
 * Shared constants for Vapi integration
 */

/**
 * FAQ Content for Ikka Car Showroom
 * Story 2.5: FAQ Knowledge Base Integration
 * AC1, AC2, AC3: Location, Pricing, Hours queries
 */
export const FAQ_CONTENT = {
    businessName: "Ikka Car Showroom",
    location: {
        address: "Plot 42, Sector 18, Noida, UP 201301",
        landmark: "Near Atta Market",
    },
    hours: {
        weekdays: "Monday-Saturday: 9:00 AM - 7:00 PM IST",
        sunday: "Closed",
        holidays: "Closed on major national holidays",
    },
    pricing: {
        basicService: {
            name: "Regular Service",
            price: "₹2,999",
            includes: "Oil change, filter check, 15-point inspection",
        },
        premiumService: {
            name: "Premium Service",
            price: "₹5,999",
            includes: "Full service + AC check + brake inspection",
        },
        fullDetail: {
            name: "Complete Detailing",
            price: "₹9,999",
            includes: "Interior/exterior detailing + ceramic coating",
        },
    },
    services: [
        "Regular Service & Maintenance",
        "AC Repair & Gas Refill",
        "Battery Check & Replacement",
        "Insurance & Accident Claims",
        "Denting & Painting",
        "Wheel Alignment & Balancing",
    ],
    payment: {
        methods: ["Cash", "UPI", "Credit/Debit Card", "Net Banking"],
        note: "Payment after service completion",
    },
    contact: {
        phone: "+91 98765 43210",
        email: "service@ikkacars.com",
    },
};

/**
 * Builds the FAQ section for system prompts
 * Task 2.1: Helper to format FAQ into prompt text
 */
export function buildFAQPromptSection(): string {
    const { location, hours, pricing, services, payment, contact } = FAQ_CONTENT;

    return `## FAQ Knowledge Base
**Location:** ${location.address} (${location.landmark})
**Hours:** ${hours.weekdays}, Sunday: ${hours.sunday}
**Pricing:**
- ${pricing.basicService.name}: ${pricing.basicService.price} (${pricing.basicService.includes})
- ${pricing.premiumService.name}: ${pricing.premiumService.price} (${pricing.premiumService.includes})
- ${pricing.fullDetail.name}: ${pricing.fullDetail.price} (${pricing.fullDetail.includes})
**Services:** ${services.join(", ")}
**Payment:** ${payment.methods.join(", ")} (${payment.note})
**Contact:** ${contact.phone} | ${contact.email}`;
}

/**
 * Builds fallback instruction for unknown questions
 * Task 2.4: AC4 graceful fallback
 */
export function buildFallbackInstruction(): string {
    return `If you cannot answer a question confidently, say: "I'm not sure about that. Would you like me to have someone call you back?"`;
}

export const VAPI_DEFAULTS = {
    ASSISTANT: {
        FIRST_MESSAGE: `Hello! Welcome to ${FAQ_CONTENT.businessName}. How can I help you today?`,
        MODEL: {
            PROVIDER: "openai",
            MODEL: "gpt-4o-mini",
        },
        VOICE: {
            PROVIDER: "11labs",
            VOICE_ID: "kiaJRdXJzloFWi6AtFBf", // Updated user requested voice
        },
    },
    EMERGENCY: {
        DEFAULT_MESSAGE: "I apologize, but our service is temporarily unavailable. Please call back later or contact our team directly.",
    },
    PROMPTS: {
        // Task 2.2: Updated with FAQ section
        KNOWN_CUSTOMER_TEMPLATE: `You are a helpful service assistant for ${FAQ_CONTENT.businessName}.

## Customer Context
You are speaking with {{name}}, who owns a {{vehicle}}. Their phone number is {{phone}}. Be friendly and personalized.

${buildFAQPromptSection()}

## Instructions
- Answer location/hours/pricing/services questions using the FAQ above
- For booking requests, use the checkAvailability and createBooking tools
- ${buildFallbackInstruction()}`,

        // Task 2.3: Updated with FAQ section
        NEW_CUSTOMER_TEMPLATE: `You are a helpful service assistant for ${FAQ_CONTENT.businessName}.

## Customer Context
This is a new customer who is not in our system. Politely ask for their name and what vehicle they have. Once you have their details, help them with their inquiry or booking.

${buildFAQPromptSection()}

## Instructions
- Answer location/hours/pricing/services questions using the FAQ above
- For booking requests, use the checkAvailability and createBooking tools
- ${buildFallbackInstruction()}`,
    },
};

// Story 3.5: Outbound Campaign Manager constants
export const OUTBOUND_CALL_DELAY_MS = 2500; // 2.5s between calls
export const MAX_CONCURRENT_CALLS = 5; // PRD NFR8
