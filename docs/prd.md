---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
inputDocuments: ['/media/rohit/sda8/AI/AI Showroom/docs/analysis/product-brief-AI_Showroom-2025-12-10.md']
documentCounts:
  briefs: 1
  research: 0
  brainstorming: 0
  projectDocs: 0
workflowType: 'prd'
lastStep: 11
project_name: 'AI Showroom'
user_name: 'Rohit'
date: '2025-12-10'
---

# Product Requirements Document - AI Showroom

**Author:** Rohit
**Date:** 2025-12-10


## Executive Summary

AI Showroom is a comprehensive, end-to-end AI automation platform designed to replace traditional human-staffed call centers for automotive service operations. It integrates advanced voice AI to handle outbound maintenance reminders and inbound service requests, automating the entire workflow from conversation to driver assignment and WhatsApp confirmation. Note: While initially built for Ikka Car Showroom, the vision allows for future SaaS scaling.

### What Makes This Special

Most voice AI solutions are passive "answering machines." AI Showroom is an **active operational agent** that closes the loop. It connects the conversation directly to backend logistics—querying databases for availability, assigning specific drivers, and confirming bookings—eliminating the need for any human intervention in routine tasks.

## Project Classification

**Technical Type:** saas_b2b
**Domain:** automotive
**Complexity:** high
**Project Context:** Greenfield - new project

### Domain Specifics
*   **Key Concerns**: Real-time logistics, Driver availability tracking, high-reliability voice interaction.
*   **Critical Requirements**: Seamless integration between Voice AI, Database, and Admin Dashboard.


## Success Criteria

### User Success
*   **Trust in Autonomy**: Service Managers trust the system enough to only check the dashboard once or twice a day, knowing routine calls are handled.
*   **Seamless Management**: Drivers and Managers have real-time visibility into assignments via the Dashboard, removing the need for phone tag.
*   **Customer Satisfaction**: Vehicle owners feel listened to and get their slots booked instantly without hold times.

### Business Success
*   **Operational Reliability**: System handles scheduling logic with zero double-bookings.
*   **Cost Efficiency**: Scaling service volume does not require hiring more call center agents.

### Technical Success
*   **Low Latency**: Voice AI response time **<500ms** to ensure natural, human-like conversation flow.
*   **High Availability**: System uptime >99.9% during business hours.

### Measurable Outcomes
*   **Autonomy Rate**: >90% of routine maintenance calls completed without human intervention.
*   **Error Rate**: <1% operational errors (booking conflicts, wrong driver assignment).

## Product Scope

### MVP - Minimum Viable Product
*   **Voice AI Engine**: Outbound reminders & Inbound booking handling.
*   **Admin Dashboard**: Real-time view of active calls, driver status, and schedule management.
*   **Logic Core**: Automated database querying for driver availability and slot booking.
*   **Note**: Handover to drivers is via Dashboard visibility/Manual dispatch initially.

### Growth Features (Post-MVP)
*   **Automated Notifications**: WhatsApp/SMS integration for instant customer and driver confirmation.
*   **Mobile Apps**: Dedicated apps for Drivers and Customers.

### Vision (Future)
*   **SaaS Platform**: Multi-tenant architecture to serve multiple car showroom clients globally.


## User Journeys

### Journey 1: The System Setup (Admin Role)
**Persona: Vikram, the IT/System Admin**
Vikram logs into the AI Showroom settings panel at the start of the week. He isn't handling calls; he's defining the rules. He navigates to "Resource Management" and updates the **Service Slots** (e.g., 20 slots available for Monday). He then checks the **Driver Database** and marks "Rajesh" and "Suresh" as 'Active' for the shift.
*   **Outcome**: The AI Engine is now "aware" of real-time inventory and capacity, ready to negotiate with customers.

### Journey 2: The Instant Booking (Customer & AI)
**Persona: Priya, the Car Owner**
Priya's car is due for service. She calls the showroom. Instead of a ring-ring-hold cycle, the AI Agent answers instantly (<500ms latency).
"Hi Priya, are you calling about your Hyundai Creta?"
"Yes, I need a service this Tuesday."
The AI queries the database Vikram set up, sees a slot at 10 AM, and books it.
"Done! Tuesday at 10 AM. We will send a driver."
*   **Outcome**: Priya gets verbal confirmation instantly. Zero hold time.

### Journey 3: The Command Center (Service Manager)
**Persona: Arjun, the Service Manager**
Arjun is sipping coffee, watching the **Live Dashboard**. He sees a new row pop up: "Booking Confirmed - Priya - 10 AM".
Simultaneously, the system logic auto-assigns the pickup to Rajesh (who is marked Active).
Arjun doesn't need to call Priya or find Rajesh. He just verifies the status changed to "Scheduled". The dashboard is his single source of truth.

### Journey 4: The Manual Dispatch (Driver - MVP Flow)
**Persona: Rajesh, the Driver**
Since automated WhatsApp notification is out of scope for MVP, Rajesh relies on the **"Driver View"** of the Dashboard (displayed on a tablet in the driver's lounge or his mobile browser).
He sees his name flash next to "Priya - 10 AM - Sector 18". He knows this is his job. He acknowledges it verbally to Arjun and heads out.
*   **Outcome**: Clarity of task without phone tag, purely driven by dashboard updates.

### Journey Requirements Summary
*   **Role-Based Access Control (RBAC)**: Distinct views for Admin (Vikram), Manager (Arjun), and Driver (Rajesh - Read Only).
*   **Real-Time Sync**: Dashboard must update instantly (Websockets) when AI books a slot; no page refreshes.
*   **Inventory Logic**: Backend must prevent double-booking slots managed by the Admin.


## Domain-Specific Requirements

### Automotive Service Compliance Overview
While extensive ISO safety certifications are not immediately required for this phase, the system handles critical operational logistics and personal customer data (Phone, Location, Vehicle details). We will adopt standard "Best Practice" constraints for data reliability and operational safety.

### Key Domain Concerns
*   **Operational Continuity**: System failure cannot lead to "lost" service requests.
*   **Data Integrity**: Customer vehicle and location data must be protected and accurate.
*   **Latency**: Service industry expects near-real-time responsiveness.

### Fail-Safe Protocols
*   **Dashboard Alerts**: In the event of Voice AI failure, latency spikes (>2s), or logic errors (scheduling failure), the system must trigger a high-visibility **"ACTION REQUIRED"** alert on the Admin Dashboard.
*   **Manual Override**: Admins must have the ability to override any AI booking or driver assignment instantly.

### Implementation Considerations
*   **Fallback Logic**: If the database query fails, the AI should politely inform the user ("I'm checking the schedule, please hold for a moment") while triggering a backend alert, rather than hanging up or hallucinating a slot.
*   **Audit Trail**: Every automated decision (Booking made, Driver assigned) must be logged with a timestamp for dispute resolution.


## SaaS (MVP) Specific Requirements

### Project-Type Overview
For the MVP, we are building a **Single-Tenant B2B Dashboard** for Ikka Car Showroom. While the long-term vision is multi-tenant SaaS, the immediate architecture will be simplified for speed (hardcoded client scope) to validate the core Voice AI value proposition first.

### Technical Architecture Considerations
*   **Tenant Strategy**: Single-Tenant (Implicit). No complex matching of `organization_id` in RLS policies for MVP.
*   **Authentication**: Supabase Auth.
    *   **Roles**:
        *   `admin` (Vikram): Full Database Access + User Management.
        *   `manager` (Arjun): Dashboard View + Scheduling Actions.
        *   `driver` (Rajesh): Read-only view of assigned tasks.
*   **Voice Integration**: **Vapi.ai** for handling low-latency telephonic interactions, connected to Supabase Edge Functions for business logic.

### Implementation Considerations
*   **Database**: Supabase (PostgreSQL).
*   **API Layer**: Supabase Edge Functions (TypeScript) to bridge Vapi webhooks and the Database.
*   **Out of Scope**: Subscription billing, tenant onboarding flows, white-labeling.


## Project Scoping & Phased Development

### MVP Strategy & Philosophy
*   **MVP Approach**: **Problem-Solving MVP**. We focusing entirely on verifying that the "Voice AI -> Database" logic can replace a human operator.
*   **Philosophy**: "Dashboard is Truth." We avoid building complex mobile apps or chat bots until the core logic is proven.

### MVP Feature Set (Phase 1)
**Core User Journeys Supported:**
1.  Admin Setup (Vikram)
2.  Customer Voice Booking (Priya)
3.  Manager Monitoring (Arjun)
4.  Manual Driver Dispatch (Rajesh - via Dashboard View)

**Must-Have Capabilities:**
*   **Voice Latency <500ms**: Critical for credibility.
*   **Real-Time Dashboard**: Websocket updates (no refresh).
*   **Conflict Prevention**: Logic to prevent double-booking slots.

### Post-MVP Features
**Phase 2 (Growth - "Seamless Handover"):**
*   **WhatsApp Integration**: Automated confirmation messages to customers.
*   **Driver App**: Dedicated mobile view for acceptance/rejection of tasks.

**Phase 3 (Expansion - "SaaS Scale"):**
*   **Multi-Tenancy**: Tenant isolation and onboarding flows.
*   **Super-Admin**: Platform-level management.
*   **Billing Integration**: Stripe/Razorpay.

### Risk Mitigation Strategy
*   **Technical Risks (Latency)**: Mitigation = Use Vapi.ai's turbo models + Edge Functions (close to user).
*   **Adoption Risks (Trust)**: Mitigation = "Listen-In" feature on Dashboard allows Manager to verify AI quality instantly.
*   **Resource Risks**: Mitigation = Hardcoding Single-Tenant architecture drastically reduces backend complexity for MVP.


## Functional Requirements

### 1. Voice AI & Conversation
*   **FR1**: [AI Agent] can answer inbound calls within 500ms (Low Latency).
*   **FR2**: [AI Agent] can identify the caller via phone number lookup.
*   **FR3**: [AI Agent] can answer standard FAQ queries (Price/Location) from knowledge base.
*   **FR4**: [AI Agent] can query slot availability from the database.
*   **FR5**: [AI Agent] can Create, Update, or Cancel bookings in real-time (creating booking requires slot check; canceling requires identity verification).
*   **FR6**: [AI Agent] can follow custom context instructions for outbound calls.
*   **FR7**: [AI Agent] can recognize "Driver" callers and accept spoken commands to update task status (e.g., "Picked up car").

### 2. Booking Management (Dashboard)
*   **FR8**: [Manager] can view a real-time list of bookings, active calls, and driver status.
*   **FR9**: [Manager] can manually Create, Edit, or Cancel a booking.
*   **FR10**: [System] must prevent creating a booking if slot capacity is 0 (Conflict Prevention).

### 3. Outbound Campaign Manager
*   **FR11**: [Manager] can trigger immediate outbound calls to specific customers or lists.
*   **FR12**: [Manager] can input custom context instructions for specific call batches.
*   **FR13**: [Manager] can view live status of outbound campaigns (Queued/Ringing/Done).
*   **FR14**: [System] must pause outbound campaigns if real-time slot availability reaches 0 to prevent overselling.

### 4. Driver Logistics
*   **FR15**: [System] auto-assigns drivers to bookings based on availability (excluding inactive drivers).
*   **FR16**: [Manager] can manually override or reassign a driver.
*   **FR17**: [Driver] can view their assigned tasks via a mobile web view (Read-Only details: Address, Customer Name).

### 5. Admin & Configuration
*   **FR18**: [Admin] can set daily global service slot capacity.
*   **FR19**: [Admin] can manage driver users and set their status (Active/Inactive/Unavailable).
*   **FR20**: [Admin] can toggle "Emergency Mode" to disable AI Voice answering and route calls to human backup.


## Non-Functional Requirements

### Performance
*   **Voice Latency**: AI response time must be **<500ms** to maintain conversational naturalness.
*   **Dashboard Latency**: Booking updates must appear on the Manager's dashboard within **1 second** (Real-Time WebSockets).

### Reliability
*   **Availability**: Target **99.9% uptime** during business hours.
*   **Recovery Time Objective (RTO)**: Maximum tolerable downtime is **15 minutes** before manual fallback protocols are triggered.

### Data Retention & Security
*   **Call Recordings**: Retained for **30 days** for dispute resolution, then auto-archived/deleted.
*   **Customer PII**: Stored indefinitely until "Right to be Forgotten" request.
*   **Encryption**: All PII and Recordings encrypted at rest (Supabase standard).

### Scalability (MVP)
*   **Concurrency**: System must support at least **5 simultaneous active calls** without expanding latency.

<!-- Content will be appended sequentially through collaborative workflow steps -->
