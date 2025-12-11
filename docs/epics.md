---
stepsCompleted: [1, 2, 3, 4]
inputDocuments: ['docs/prd.md', 'docs/architecture.md', 'docs/ux-design-specification.md']
---

# AI Showroom - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for AI Showroom, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: [AI Agent] can answer inbound calls within 500ms (Low Latency).
FR2: [AI Agent] can identify the caller via phone number lookup.
FR3: [AI Agent] can answer standard FAQ queries (Price/Location) from knowledge base.
FR4: [AI Agent] can query slot availability from the database.
FR5: [AI Agent] can Create, Update, or Cancel bookings in real-time (creating booking requires slot check; canceling requires identity verification).
FR6: [AI Agent] can follow custom context instructions for outbound calls.
FR7: [AI Agent] can recognize "Driver" callers and accept spoken commands to update task status (e.g., "Picked up car").
FR8: [Manager] can view a real-time list of bookings, active calls, and driver status.
FR9: [Manager] can manually Create, Edit, or Cancel a booking.
FR10: [System] must prevent creating a booking if slot capacity is 0 (Conflict Prevention).
FR11: [Manager] can trigger immediate outbound calls to specific customers or lists.
FR12: [Manager] can input custom context instructions for specific call batches.
FR13: [Manager] can view live status of outbound campaigns (Queued/Ringing/Done).
FR14: [System] must pause outbound campaigns if real-time slot availability reaches 0 to prevent overselling.
FR15: [System] auto-assigns drivers to bookings based on availability (excluding inactive drivers).
FR16: [Manager] can manually override or reassign a driver.
FR17: [Driver] can view their assigned tasks via a mobile web view (Read-Only details: Address, Customer Name).
FR18: [Admin] can set daily global service slot capacity.
FR19: [Admin] can manage driver users and set their status (Active/Inactive/Unavailable).
FR20: [Admin] can toggle "Emergency Mode" to disable AI Voice answering and route calls to human backup.

### NonFunctional Requirements

NFR1: Voice Latency: AI response time must be <500ms to maintain conversational naturalness.
NFR2: Dashboard Latency: Booking updates must appear on the Manager's dashboard within 1 second (Real-Time WebSockets).
NFR3: Availability: Target 99.9% uptime during business hours.
NFR4: RTO: 15 minutes before manual fallback protocols are triggered.
NFR5: Call Recordings: Retained for 30 days for dispute resolution, then auto-archived/deleted.
NFR6: Customer PII: Stored indefinitely until "Right to be Forgotten" request.
NFR7: Encryption: All PII and Recordings encrypted at rest (Supabase standard).
NFR8: Concurrency: System must support at least 5 simultaneous active calls without expanding latency.

### Additional Requirements

- **Starter Template**: Use `create-next-app` (Clean Slate) with `--typescript --tailwind --eslint`.
- **Infrastructure**: Vapi.ai + Supabase (Edge Functions, Auth, DB, Realtime).
- **API Split**: Use Supabase Edge Functions for Vapi Webhooks (Latency Critical) and Server Actions for Dashboard Ops.
- **State Management**: Use TanStack Query v5 for Server State management in Dashboard.
- **Real-Time Strategy**: Supabase Realtime (CDC) -> TanStack Query cache invalidation.
- **Authentication**: Supabase Auth with RLS policies acting as the primary authorization layer.
- **Role-Based Access**: Distinct roles for Admin (Vikram), Manager (Arjun), and Driver (Rajesh).
- **Frontend Architecture**: React Server Components (RSC) for shell; Client Components for interactivity.
- **Responsiveness**: Split View for Desktop (Manager), Stacked View for Mobile (Driver).
- **UX**: "Live Call" visualization (moving waveform) on Dashboard for trust.
- **Accessibility**: Keyboard navigation support for Manager; Large touch targets (48px+) for Drivers.
- **Design System**: shadcn/ui + Lucide React icons + Inter/Geist Mono fonts.
- **Visuals**: Slate base colors with semantic accents (Emerald/Rose/Amber).

### FR Coverage Map

FR1: Epic 2 - Voice Latency & Answer
FR2: Epic 2 - Caller ID
FR3: Epic 2 - FAQ Handling
FR4: Epic 2 - Slot Query
FR5: Epic 2 - Booking Logic
FR6: Epic 2 - Outbound Context
FR7: Epic 4 - Driver Recognition
FR8: Epic 3 - Dashboard View
FR9: Epic 3 - Manual Booking
FR10: Epic 3 - Conflict Prevention
FR11: Epic 3 - Outbound Trigger
FR12: Epic 3 - Campaign Context
FR13: Epic 3 - Campaign Status
FR14: Epic 3 - Campaign Safety
FR15: Epic 4 - Auto Assignment
FR16: Epic 4 - Manual Override
FR17: Epic 4 - Driver App
FR18: Epic 1 - Slot Config
FR19: Epic 1 - Driver Mgmt
FR20: Epic 1 - Emergency Mode

## Epic List

### Epic 1: Project Foundation & Admin Configuration
**Goal:** Establish the verified "Clean Slate" architecture and enable Admins to define the operational reality (Service Slots & Workforce) so the system has a "world" to operate within.
**FRs Covered:** FR18, FR19, FR20

### Epic 2: Core Voice AI Booking Agent
**Goal:** Enable Customers to self-service their bookings via natural voice conversation, with the AI handling identification, slot negotiation, and booking logic autonomously.
**FRs Covered:** FR1, FR2, FR3, FR4, FR5, FR6

### Epic 3: Manager "God Mode" Dashboard
**Goal:** Enable Service Managers to visualize operations in real-time, intervene in live calls, and manage outbound campaigns to drive business volume.
**FRs Covered:** FR8, FR9, FR10, FR11, FR12, FR13, FR14

### Epic 4: Driver Logistics & Loop Closure
**Goal:** Automate the "Last Mile" of the service loop by assigning drivers to bookings and giving them a simple mobile tool to execute tasks.
**FRs Covered:** FR7, FR15, FR16, FR17

## Epic 1: Project Foundation & Admin Configuration

**Goal:** Establish the verified "Clean Slate" architecture and enable Admins to define the operational reality (Service Slots & Workforce) so the system has a "world" to operate within.

### Story 1.1: Project Initialization & Database Schema

As a System Administrator,
I want the project repository and database schema initialized,
So that development can proceed on a verified "Clean Slate" architecture.

**Acceptance Criteria:**

**Given** a fresh environment
**When** I run the project initialization commands
**Then** a Next.js 14 project with Tailwind and Shadcn is created
**And** the directory structure matches the Architecture Step 3 definition

**Given** the Supabase project
**When** I apply the initial migrations
**Then** the `bookings`, `drivers`, `service_slots`, and `config` tables exist
**And** all tables have correct foreign keys and types as per architecture

### Story 1.2: Admin Authentication & RLS Setup

As a Service Manager (Admin),
I want to log in securely to the dashboard,
So that unauthorized users cannot access sensitive customer data.

**Acceptance Criteria:**

**Given** the login page
**When** I enter valid Admin credentials
**Then** I am redirected to the `/dashboard` route
**And** a secure session cookie is set

**Given** an unauthenticated user
**When** they attempt to access `/dashboard/*`
**Then** they are redirected to `/login`

**Given** the database RLS policies
**When** an Admin queries the `bookings` table
**Then** they can perform SELECT, INSERT, UPDATE, DELETE operations

### Story 1.3: Service Slot Configuration Feature

As a Service Manager,
I want to define the daily service slot capacity,
So that the AI knows exactly how many bookings it can sell for a given day.

**Acceptance Criteria:**

**Given** the Admin Dashboard "Settings" page
**When** I select a date and enter a capacity (e.g., 20 slots)
**Then** the system updates the `service_slots` table
**And** the UI shows a success toast "Capacity Updated"

**Given** a live AI call
**When** the AI queries for availability
**Then** it respects the capacity set by this feature

### Story 1.4: Driver Management CRUD

As a Service Manager,
I want to manage the driver workforce list,
So that the system knows who is available to take jobs.

**Acceptance Criteria:**

**Given** the "Drivers" database view
**When** I click "Add Driver" and enter details (Name, Phone)
**Then** a new record is created in `drivers` table with status 'Inactive'

**Given** an existing driver
**When** I toggle their status to 'Active'
**Then** they become eligible for auto-assignment

### Story 1.5: Emergency Mode "Kill Switch"

As a Service Manager,
I want to instantly disable the AI Voice agent,
So that I can stop the system during a technical failure or capacity crisis.

**Acceptance Criteria:**

**Given** the global settings panel
**When** I toggle "Emergency Mode" to ON
**Then** a flag in the `app_config` table is set to `true`
**And** the Dashboard shows a prominent global warning banner

**Given** Emergency Mode is ON
**When** the Vapi webhook hits our API
**Then** the API returns a "Service Unavailable" context or routes to human fallback logic

## Epic 2: Core Voice AI Booking Agent

**Goal:** Enable Customers to self-service their bookings via natural voice conversation, with the AI handling identification, slot negotiation, and booking logic autonomously.

### Story 2.1: Vapi Webhook Handler & Security

As a Developer (System),
I want a secure Edge Function to handle Vapi.ai webhooks,
So that voice calls can trigger backend logic with <500ms latency.

**Acceptance Criteria:**

**Given** a POST request from Vapi.ai
**When** the request arrives at `/functions/vapi-webhook-handler`
**Then** the function validates the `x-vapi-secret` header
**And** returns a 200 OK response structure expected by Vapi

**Given** an invalid secret header
**When** a request arrives
**Then** the function returns 401 Unauthorized

### Story 2.2: Caller Identification & Lookup

As a Customer,
I want the AI to know who I am when I call,
So that I don't have to spell out my name and car details every time.

**Acceptance Criteria:**

**Given** an incoming call webhook
**When** the `customer.number` matches an entry in the `customers` table
**Then** the AI's system message is injected with "User is {Name}, Car is {Vehicle Model}"
**And** the greeting changes to "Hi {Name}, calling about your {Vehicle}?"

**Given** an unknown number
**When** the call arrives
**Then** the AI context is set to "New Customer" mode (ask for name)

### Story 2.3: Slot Query & Availability Logic

As a Customer,
I want to ask "Is Tuesday at 10am free?",
So that I can book a service slot that actually exists.

**Acceptance Criteria:**

**Given** the user asks about a specific time
**When** the AI calls the `check_availability` tool/function
**Then** the system queries the `bookings` table for conflicts
**And** checks the `service_slots` capacity for that day
**And** returns "Available" or "Full" to the AI

### Story 2.4: Booking Creation & Modification

As a Customer,
I want to say "Book it" to confirm the slot,
So that my service appointment is locked in the system.

**Acceptance Criteria:**

**Given** a confirmed intent to book
**When** the AI calls the `create_booking` tool
**Then** a new row is inserted into `bookings` with status 'Confirmed'
**And** the `assigned_driver_id` is auto-calculated (if logic exists) or left null

**Given** a request to Cancel
**When** the AI calls `cancel_booking`
**Then** the system verifies the phone number matches the booking
**And** updates the status to 'Cancelled'

### Story 2.5: FAQ Knowledge Base Integration

As a Customer,
I want to ask about pricing or location,
So that I can get quick answers without waiting for a human.

**Acceptance Criteria:**

**Given** a user asks "Where are you located?"
**When** the AI processes the query
**Then** it answers using the 'System Prompt' context (e.g., "We are in Sector 18")
**And** does NOT trigger a database query (saving latency)

## Epic 3: Manager "God Mode" Dashboard

**Goal:** Enable Service Managers to visualize operations in real-time, intervene in live calls, and manage outbound campaigns to drive business volume.

### Story 3.1: Real-Time Dashboard Shell & Layout

As a Service Manager,
I want a split-screen dashboard that updates in real-time,
So that I can monitor operations without hitting refresh.

**Acceptance Criteria:**

**Given** the dashboard page
**When** I load the application
**Then** I see a "Cockpit" layout (Sidebar | Main | Inspector) as per UX design
**And** a WebSocket connection is established via Supabase Realtime

**Given** a new booking is inserted in the DB (simulated)
**When** the event occurs
**Then** the bookings list updates instantly via React Query subscription

### Story 3.2: Live Booking Board (Read/List)

As a Service Manager,
I want to see all active bookings and calls in a filterable list,
So that I know the current operational status.

**Acceptance Criteria:**

**Given** I am on the Bookings tab
**When** I view the main table
**Then** I see columns: Customer Name, Vehicle, Time, Status (Pending, Confirmed, On Call), and Driver
**And** I can filter by "Status=On Call" to see live interactions

### Story 3.3: Manual Booking Operations (CRUD)

As a Service Manager,
I want to manually create or edit a booking,
So that I can handle walk-ins or correct AI errors.

**Acceptance Criteria:**

**Given** a "New Booking" button
**When** I click it and fill the form (Name, Phone, Time)
**Then** a new record is created in `bookings`
**And** the slot capacity is checked before confirmation

**Given** an existing booking
**When** I select "Cancel" and provide a reason
**Then** the booking status changes to "Cancelled"
**And** the slot is freed up

### Story 3.4: Live Call Visualizer Component

As a Service Manager,
I want to see a visual indicator when the AI is talking to a customer,
So that I can trust the system is working.

**Acceptance Criteria:**

**Given** a booking has `status = 'on_call'`
**When** I look at the dashboard row
**Then** I see an animated "Waveform" or "Pulse" icon
**And** the row is highlighted to draw attention

### Story 3.5: Outbound Campaign Manager

As a Service Manager,
I want to trigger outbound calls to a list of customers,
So that I can fill up empty service slots.

**Acceptance Criteria:**

**Given** a list of customers (CSV or selection)
**When** I click "Start Campaign"
**Then** the system checks available slots
**And** triggers Vapi outbound calls one by one
**And** stops automatically if slots reach 0

## Epic 4: Driver Logistics & Loop Closure

**Goal:** Automate the "Last Mile" of the service loop by assigning drivers to bookings and giving them a simple mobile tool to execute tasks.

### Story 4.1: Auto-Assignment Logic (Backend)

As a System,
I want to automatically assign a driver to a confirmed booking,
So that no human dispatch intervention is needed.

**Acceptance Criteria:**

**Given** a booking status changes to 'Confirmed'
**When** the database trigger fires
**Then** it calls an Edge Function/PG Function to find an 'Active' driver
**And** updates the `assigned_driver_id` on the booking

**Given** no drivers are 'Active'
**When** assignment runs
**Then** the booking remains unassigned
**And** an alert is flagged on the Admin Dashboard

### Story 4.2: Driver Mobile View (Frontend)

As a Driver,
I want to see my current assigned task on my phone,
So that I know where to go next.

**Acceptance Criteria:**

**Given** I am logged in as a driver on a mobile browser
**When** I view the home page
**Then** I see a large card with "Current Job" details (Customer Name, Address, Link to Maps)
**And** I see a "No active jobs" message if I am free

### Story 4.3: Manual Dispatch Override

As a Service Manager,
I want to manually assign or re-assign a driver,
So that I can handle exceptions or bad assignments.

**Acceptance Criteria:**

**Given** a booking row in the dashboard
**When** I click the "Driver" dropdown
**Then** I can select from a list of all Active drivers
**And** the assignment is updated immediately
**And** the previous driver's view updates to "Job Cancelled/Reassigned"

### Story 4.4: Task Status Updates (Driver Actions)

As a Driver,
I want to mark my task as "Picked Up" or "Delivered",
So that the dashboard stays accurate.

**Acceptance Criteria:**

**Given** I have an active specific task
**When** I swipe/tap "Mark as Picked Up"
**Then** the booking status updates to 'In Progress'
**And** the Manager sees this update instantly

**Given** the job is done
**When** I tap "Mark as Delivered"
**Then** the bookings status becomes 'Completed'
**And** I become available for the next auto-assignment
