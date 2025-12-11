---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
inputDocuments: ['/media/rohit/sda8/AI/AI Showroom/docs/prd.md', '/media/rohit/sda8/AI/AI Showroom/docs/analysis/product-brief-AI_Showroom-2025-12-10.md']
workflowType: 'ux-design'
lastStep: 14
project_name: 'AI Showroom'
user_name: 'Rohit'
date: '2025-12-11'
---

# UX Design Specification AI Showroom

**Author:** Rohit
**Date:** 2025-12-11

---


## Executive Summary

### Project Vision
A "Voice-First" Service Center Operations platform where an AI Agent handles customer communication (booking/queries) while a Real-Time Dashboard gives Managers "God Mode" visibility and control. The goal is to make the AI feel "Human-Fast" and the Dashboard feel "Live."

### Target Users
*   **Arjun (Service Manager)**: High-stakes operator. Needs a "Mission Control" dashboard. managing chaos. Values: Control, Speed, Visibility.
*   **Rajesh (Driver)**: Low digital literacy. On the move. Values: Simplicity, Zero-Friction (Voice commands).
*   **Priya (Customer)**: Impatient. Values: Instant answers, No confusing apps.

### Key Design Challenges
1.  **The "Black Box" Trust Issue**: How do we reassure Arjun that the AI is talking correctly? (Need live transcripts/audio waves).
2.  **Driver Simplicity**: The Driver interface must be nearly invisible—ideally just a magic link and big buttons or voice.
3.  **Real-Time Feedback**: Visual latency on the dashboard must match the AI's verbal speed (<1s).

### Design Opportunities
*   **"Live Call Visualization"**: A visual representation of active AI calls on the dashboard (e.g., pulsing waves) to create a "Living System" aesthetic.
*   **Voice-First Driver Logic**: Designing the driver flow to be primarily audio-based rather than text-based.


## Core User Experience

### Defining Experience
*   **The "Orchestrator" View**: For Arjun, the dashboard isn't just a list; it's a live map of operations. He doesn't "manage" data; he "monitors" flows.
*   **The "Invisible" Driver App**: For Rajesh, the software is ghost-like. He gets a voice call or a magic link. He taps *one* button. He's done.

### Platform Strategy
*   **Primary**: Responsive Web (Laptop/Tablet for Manager, Mobile for Driver).
*   **Constraint**: No Native App download required. Must work on 3G networks for drivers.
*   **Interaction Model**: Mouse/Keyboard for Manager (High Density), Touch/Voice for Driver (Low Density).

### Critical Success Moments
1.  **The "Intercept"**: When Arjun sees the AI hesitating or a complex query coming in, he needs to "Take Over" instantly without the customer noticing the switch.
2.  **The "Handoff"**: When the AI books a slot, it must appear on the dashboard in <1s. If Arjun double-books manually, the AI must know instantly.

### Experience Principles
1.  **Speed > Beauty**: Latency is the enemy of trust. Visuals should be clean, not heavy.
2.  **Trust through Transparency**: Show the AI's "Confidence Score" or live transcript so Arjun knows if he needs to intervene.


## Desired Emotional Response

### Primary Emotional Goals
*   **Control (Manager)**: "I can see everything. Nothing slips through the cracks."
*   **Relief (Driver)**: "I don't have to think. The app tells me what to do, and I just do it."
*   **Delight (Customer)**: "Wow, that was fast. I didn't even have to hold."

### Emotional Journey Mapping
1.  **Login**: *Calm*. No clutter. Just the status.
2.  **Incident/Conflict**: *Alert but Capable*. The system highlights the issue (red slot) but offers a solution immediately.
3.  **End of Day**: *Satisfied*. A summary of "Bookings Completed" confirms a good day's work.

### Micro-Emotions
*   **Confidence**: When the AI validates a complex address correctly.
*   **Trust**: When the dashboard updates instantly (Pulse effect) as the AI speaks.
*   **Belonging**: Drivers feel part of a "modern" fleet, not just gig workers.

### Design Implications
*   **"Pulse" Animations**: To convey the "Living System" feeling and build trust in the AI's presence.
*   **Positive Confirmation Tones**: Subtle sounds when a driver marks a task complete to reinforce the "Job Well Done" feeling.


## UX Pattern Analysis & Inspiration

### Inspiring Products Analysis
*   **Uber Driver App**: The gold standard for "Gig Worker" UX.
    *   *Lesson*: **Binary Choices**. Drivers accept or reject. They don't "negotiate" or "edit" forms while driving.
*   **Linear (Linear.app)**: The standard for "Power User" speed.
    *   *Lesson*: **Keyboard First**. Arjun should be able to hit `C` to create a booking or `Esc` to cancel, without touching the mouse.

### Transferable UX Patterns
*   **"Swipe to Complete" (Driver)**: Prevents accidental clicks. Better than a simple button for confirming "Car Picked Up."
*   **"Toast" Notifications (Manager)**: Non-blocking success messages ("Booking Created") allow Arjun to keep working without dismissing pop-ups.
*   **"Waveform Visualization" (Voice)**: A simple visual cue (moving bars) on the dashboard that syncs with the AI's voice, proving to Arjun that the call is live.

### Anti-Patterns to Avoid
*   **"The Infinite Scroll"**: Bad for operations. Arjun needs pagination or "Today's View" to know when the work is *done*.
*   **"Form Wizards" for Drivers**: Never ask Rajesh to fill out a multi-step wizard.


## Design System Foundation

### 1.1 Design System Choice
*   **System**: `shadcn/ui` (built on Radix Primitives + Tailwind CSS).
*   **Iconography**: Lucide React (Clean, consistent stroke icons).
*   **Font Family**: `Inter` (or similar sans-serif) for Dashboard density; `Geist Mono` for code/data.

### Rationale for Selection
1.  **Velocity**: We can implement complex dashboard tables, dialogs, and sheets in minutes, not days.
2.  **"Glassmorphism" Capable**: Tailwind makes it easy to add the modern "glass" effects we want for the "Premium" feel.
3.  **Accessibility**: Radix primitives ensure keyboard navigation (critical for Arjun) works perfectly by default.

### Implementation Approach
*   **Base Layer**: Install standard shadcn components (Button, Table, Card, Sheet, Dialog).
*   **Custom Layer**: Create a "BookingCard" and "DriverRow" using these atomic primitives.

### Customization Strategy
*   **The "Showroom Brand"**: We will override the default `radius` to `0.5rem` (sleek but friendly) and use a "Slate" or "Zinc" color base for a professional, neutral backdrop that lets status colors (Green/Red) pop.


## 2. Core User Experience

### 2.1 Defining Experience
The **"Visual Intercept"**.
The dashboard isn't just a log; it's a live visualization of the AI's conversation.
The defining moment is when Arjun sees a "Conflict Risk" (Red Pulse), clicks "Override," and the AI *instantly* changes its script to say, "My manager just cleared a special slot for you."

### 2.2 User Mental Model
*   **Current Model**: "I check the register (paper/Excel) and call them back." (High Friction).
*   **New Model**: "I am the Air Traffic Controller. I only touch the planes that are in trouble."

### 2.3 Success Criteria
1.  **Latency**: The "Intercept" action must reflect in the AI's voice within <500ms.
2.  **Clarity**: Arjun must know *exactly* why the AI is stuck (e.g., "Customer asking for discount") without listening to the whole call.

### 2.4 Novel UX Patterns
*   **"Live Script Injection"**: A UI button that pushes a text command to the Voice AI (e.g., [Offer 5% Discount] button).
*   **"Ghost Slots"**: Showing slots that are technically full but "available if urgent" in a faded color.

### 2.5 Experience Mechanics
1.  **Initiation**: Red/Orange status indicator on a Live Call card.
2.  **Interaction**: Single-tap on a context action (e.g., "Force Book").
3.  **Feedback**: Card turns Green instantly; Live Transcript shows AI confirming the booking.


## Visual Design Foundation

### Color System
*   **Base**: Slate (Neutrals) to reduce eye strain during 10-hour shifts.
*   **Accents**: "Status Semantic" only.
    *   `Emerald-500`: Confirmed/Active.
    *   `Rose-500`: Conflict/Action Needed.
    *   `Amber-500`: Warning/Late.

### Typography System
*   **Primary**: `Inter` (Variable). Optimized for UI legibility at small sizes (12px-14px).
*   **Monospace**: `Geist Mono`. Used for numerical data (Booking IDs, Prices, Time) to ensure alignment in tables.

### Spacing & Layout Foundation
*   **Density**: `Compact` mode by default.
*   **Grid**: 12-column fluid grid.
    *   **Dashboard**: uses 100% width (no max-width container).
*   **Spacing**: 4px base unit. Tight grouping (e.g., 8px gaps) to keep related data together.

### Accessibility Considerations
*   **Contrast**: All text must meet WCAG AA standards (4.5:1).
*   **Keyboard**: Focus states must be "High Visibility" (e.g., Thick Blue Ring) so Arjun knows where he is without a mouse.


## Design Direction Decision

### Design Directions Explored
*   **Opt A (The Cockpit)**: High-density Split View.
*   **Opt B (The Feed)**: Linear Activity Stream.
*   **Opt C (The Board)**: Kanban Status Columns.

### Chosen Direction
**Direction A: "The Cockpit"**

### Design Rationale
"The Cockpit" is the only choice that respects the **Time-Critical** nature of the Showroom.
*   **Simultaneity**: Arjun can watch a live call on the right while scanning for new inbound leads on the left.
*   **Speed**: No page navigation. Clicking a row instantly loads the "Flight Deck" on the right.

### Implementation Approach
*   **Layout**: `ResizablePanel` (shadcn) for the Left/Right split.
*   **Grid**: `TanStack Table` (shadcn data-table) for the Left panel.
*   **Right Panel**: Fixed position "Inspector" for logical separation.


## Design Direction Decision

### Design Directions Explored
*   **Opt A (The Cockpit)**: High-density Split View.
*   **Opt B (The Feed)**: Linear Activity Stream.
*   **Opt C (The Board)**: Kanban Status Columns.

### Chosen Direction
**Direction A: "The Cockpit"**

### Design Rationale
"The Cockpit" is the only choice that respects the **Time-Critical** nature of the Showroom.
*   **Simultaneity**: Arjun can watch a live call on the right while scanning for new inbound leads on the left.
*   **Speed**: No page navigation. Clicking a row instantly loads the "Flight Deck" on the right.

### Implementation Approach
*   **Layout**: `ResizablePanel` (shadcn) for the Left/Right split.
*   **Grid**: `TanStack Table` (shadcn data-table) for the Left panel.
*   **Right Panel**: Fixed position "Inspector" for logical separation.


## User Journey Flows

### Journey 1: The "Visual Intercept" (Manager)
**Goal**: Resolve a failing call without picking up the phone.
```mermaid
graph TD
    A[Dashboard: Monitoring] -->|Alert: Sentiment Drop| B(Card Turns RED)
    B -->|Click Card| C[Open Flight Deck Panel]
    C -->|Read Transcript| D{Decision?}
    D -->|Type Instruction| E[Inject: 'Offer Discount']
    D -->|Take Over| F[Switch to Manual Mode]
    E --> G[AI Speaks New Prompt]
    G --> H[Customer Agrees]
    H --> I(Card Turns GREEN)
```

### Journey 2: The "Ghost Booking" (Driver)
**Goal**: Driver gets a task without putting down his chai.
```mermaid
graph TD
    A[SMS Link Received] -->|Tap| B[Simple Web View]
    B -->|View Task| C[Pickup: Raj, 5:00 PM]
    C -->|Swipe Right| D[Accept Job]
    D -->|Navigate| E[Open Google Maps]
```

### Flow Optimization Principles
1.  **"No Dead Ends"**: Every error state (e.g., Call Failed) must have a "Retry Now" or "Schedule Manual" button.
2.  **"One-Handed Driver"**: All Driver actions must be swipe-based or large tap targets.
3.  **"Context Preservation"**: When Arjun clicks a card, the Left Panel (List) stays visible so he doesn't lose his place in the queue.


## Component Strategy

### Design System Components (shadcn/ui)
We will use these **Base Primitives** without modification:
*   `Dialog` / `Sheet`: For all "Drill Down" views.
*   `DataTable` (TanStack): For the main "Flight Board".
*   `Badge`: For all status indicators.

### Custom Components (The "Special Sauce")
1.  **`LiveCallCard`**:
    *   **Purpose**: The flight deck for a single active call.
    *   **Anatomy**: Animated `SentimentWaveform` (Top), Live Transcript (Scrollable Middle), "Inject Action" Buttons (Bottom).
2.  **`DriverRow`**:
    *   **Purpose**: A high-density summary of a driver's status.
    *   **Anatomy**: Avatar + Name (Left), "Current Job + ETA" (Middle), "Broadcast" Button (Right).

### Implementation Roadmap
1.  **Phase 1 (MVP)**: `DataTable` + `LiveCallCard`. (Arjun needs to see the board and intercept calls).
2.  **Phase 2**: `DriverRow` + `BroadcastSheet`. (Rajesh needs tasks).


## UX Consistency Patterns

### Button Hierarchy
*   **Primary (Solid Fill)**: The single main action of a screen (e.g., "Assign Driver", "Save Notes").
*   **Secondary (Outline)**: Alternative safe actions (e.g., "Edit Details", "View History").
*   **Destructive (Ghost/Red)**: Danger zones (e.g., "Cancel Booking"). **Always** requires a confirmation dialog.

### Feedback Patterns
*   **Toasts**: For all successful async actions (e.g., "SMS Sent to Rajesh").
*   **Banners**: For persistent system issues (e.g., "Vapi API Latency High").
*   **Skeleton Loaders**: For initial table loads (Perceived Performance).

### Navigation Patterns
*   **"Master-Detail"**: The left list holds the state. Clicking a row *never* navigates away; it just updates the right panel.
*   **"Deep Linking"**: Every Booking ID is a URL (`/dashboard/booking/123`).


## Responsive Design & Accessibility

### Responsive Strategy
*   **Desktop (>1024px)**: **Split View**. List and Details side-by-side.
*   **Tablet (768px-1024px)**: **Condensed Split**. List becomes just icons/status; Details takes 70% width.
*   **Mobile (<768px)**: **Stack & Slide**.
    *   List is default view.
    *   Tapping a row opens Details in a full-screen `Sheet`.

### Accessibility Strategy
*   **Keyboard Navigation**: Full support for arrow keys in the Data Table.
*   **Touch Targets**: Minimum 48px for all Driver actions (Google Material Guidelines).
*   **Contrast**: High Contrast Text (Slate-900) on White backgrounds for readability in bright sunlight (showroom floor).

### Testing Strategy
*   **Real Devices**: Test explicitly on:
    *   Low-end Android (Rajesh's phone).
    *   13" Laptop (Arjun's desk).

<!-- UX design content will be appended sequentially through collaborative workflow steps -->
