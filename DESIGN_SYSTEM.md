# CivicFix — UI/UX Design System & Style Guide

> **Document Version:** 1.0.0  
> **Status:** Active / Production Baseline  
> **Target Audience:** Frontend Engineers, UI/UX Designers, Product Architects  
> **Implementation:** Tailwind CSS 3.4, PostCSS, Lucide React, Custom CSS Layer  
> **Core Theme:** Modern Municipal / Civic Tech Aesthetic

---

## 1. Design Philosophy & Brand Identity

CivicFix is designed to deliver a modern, welcoming, and accountable civic experience. The user interface blends the seriousness of public infrastructure governance with the clean, approachable usability of high-end consumer applications.

### Core Visual Principles
1. **Civic Trust & Authority:** Deep teal and forest green tones evoke institutional reliability, environmental care, and municipal transparency without feeling bureaucratic.
2. **Soothing Soft Surfaces:** Rather than stark, blinding white (#FFFFFF), cards and elevated containers utilize a calming, soft pastel sage tint (`#e6f4eb`), creating visual hierarchy against the canvas background (`#F4F6F5`).
3. **Clarity Over Clutter:** Dense civic data (coordinates, ticket numbers, SLAs, timelines) is broken into digestible atomic cards, clear status badges, and visual milestone trackers.
4. **Mobile-First for Field & Citizen Use:** Engineered with generous touch targets (≥ 44×44px), thumb-friendly bottom sheets/actions, and accessible focus outlines.

---

## 2. Color System & Design Tokens

### 2.1 Brand & Neutral Palette

```
  Primary Deep Teal       Secondary Accent        Typography Navy          Soft Mint Surface
     #295255                 #577877                 #162623                 #e6f4eb
  (forest-800/teal)       (forest-500)            (navy-900)             (global card bg)
```

| Token Name | Hex Code | Tailwind Class | Usage / Intent |
|---|---|---|---|
| **Primary Deep Teal** | `#295255` | `forest-800` / `teal-primary` | Primary action buttons, brand logo, active navigation items. |
| **Forest Dark** | `#1e3e40` | `forest-900` | Button hover states, dark header accents. |
| **Secondary Accent** | `#577877` | `forest-500` / `teal-accent` | Subheaders, icons, secondary interactive controls. |
| **Forest Tint** | `#dce7ea` | `forest-100` | Secondary button backgrounds, light tag backdrops. |
| **Forest Ultra-Light**| `#f0f5f7` | `forest-50` | Table row highlights, subtle badge backgrounds. |
| **Primary Typography** | `#162623` | `navy-900` | Main headings, modal titles, high-emphasis text. |
| **Secondary Body** | `#2b4240` | `navy-700` | Body copy, descriptions, input field values. |
| **Muted Meta** | `#7e9fa6` | `navy-400` | Timestamps, helper text, breadcrumbs, placeholder text. |
| **Canvas Background** | `#F4F6F5` | `--ui-background` | Base page background across public and authenticated portals. |
| **Soft Card Surface** | `#e6f4eb` | `.bg-white` (override) | Primary container surface for cards, modals, popups, and panels. |
| **Border Soft** | `#c2e2cc` | `border-emerald-200` | Subtle card borders, dividers, popup balloon boundaries. |

---

### 2.2 Semantic Status Palette (Complaint Lifecycle)

Every ticket status is paired with an unmistakable semantic color pairing for instant recognition:

| Status Key | Badge Background | Text Color | Border Color | Semantic Meaning |
|---|---|---|---|---|
| `reported` | `bg-amber-50` | `text-amber-800` | `border-amber-300` | Newly logged; awaiting desk acknowledgement. |
| `under_review` | `bg-sky-50` | `text-sky-800` | `border-sky-300` | Under initial municipal desk review. |
| `assigned` | `bg-purple-50` | `text-purple-800` | `border-purple-300` | Dispatched to a specific department & field officer. |
| `in_progress` | `bg-indigo-50` | `text-indigo-800` | `border-indigo-300` | Field crew active on site; repair underway. |
| `resolved` | `bg-emerald-50` | `text-emerald-800` | `border-emerald-300` | Fix completed with photo evidence & notes. |
| `rejected` | `bg-rose-50` | `text-rose-800` | `border-rose-300` | Invalid / out of jurisdiction with mandatory reason. |
| `reopened` | `bg-orange-50` | `text-orange-800` | `border-orange-300` | Citizen marked resolution as incomplete/unsatisfactory. |

---

### 2.3 Priority Level Tokens

| Priority Level | Indicator Class | Dot / Badge Styling |
|---|---|---|
| **Low** | `text-slate-600 bg-slate-100` | Subtle, routine non-hazardous maintenance (e.g., minor garden bench repair). |
| **Medium** | `text-blue-700 bg-blue-100` | Standard municipal repair (e.g., street trash bin overflow). |
| **High** | `text-amber-700 bg-amber-100` | Impeding civic flow (e.g., non-functional traffic signal at minor crossing). |
| **Urgent** | `text-rose-700 bg-rose-100 font-bold` | Public safety hazard (e.g., open manhole, high-voltage wire snap, major burst water main). |

---

## 3. Typography & Text Hierarchy

CivicFix specifies a dual-font typography stack:
* **Primary Brand & Display:** `Plus Jakarta Sans` — used for hero headlines, page headings, cards, and modal titles.
* **Secondary & System Fallback:** `Inter`, `system-ui`, `-apple-system`, `sans-serif` — used for dense tables, metrics, and body text.

### Type Scale Hierarchy

| Level | Size (Desktop / Mobile) | Weight | Line Height | Tracking | Recommended Classes |
|---|---|---|---|---|---|
| **Hero Display** | 48px / 36px | Bold (700) | 1.15 | `-0.025em` | `text-4xl md:text-5xl font-bold tracking-tight text-navy-900` |
| **Page Title (H1)** | 30px / 24px | Bold (700) | 1.25 | `-0.02em` | `text-2xl md:text-3xl font-bold text-navy-900` |
| **Section Header (H2)** | 22px / 20px | Semibold (600) | 1.3 | `-0.01em` | `text-xl md:text-2xl font-semibold text-navy-900` |
| **Card / Modal Title (H3)**| 18px / 16px | Semibold (600) | 1.4 | `normal` | `text-base md:text-lg font-semibold text-navy-900` |
| **Body (Default)** | 15px / 14px | Regular (400) | 1.6 | `normal` | `text-sm md:text-base text-navy-800 leading-relaxed` |
| **Secondary / Meta** | 13px / 12px | Medium (500) | 1.5 | `normal` | `text-xs md:text-sm text-forest-600` |
| **Badge / Label** | 11px / 10px | Semibold (600) | 1.0 | `0.05em` | `text-xs font-semibold uppercase tracking-wider` |

---

## 4. Spacing, Elevation & Container Geometry

### 4.1 Spacing Rhythm
* Built upon an **8-point base grid** (0.5rem = 8px).
* Standard margins and padding:
  * Component internals: `p-3` (12px), `p-4` (16px), `p-6` (24px).
  * Section vertical rhythm: `space-y-6` (24px), `py-8` (32px), `py-12` (48px).
  * Page gutters: `px-4 sm:px-6 lg:px-8`.

### 4.2 Border Radii
* `rounded-lg` (`0.5rem` / 8px): Small badges, button groups, inner thumbnail frames.
* `rounded-xl` (`0.75rem` / 12px): Standard form inputs, selects, popups.
* `rounded-2xl` (`1.0rem` / 16px): Standard cards, dashboard widgets, modal dialogs.
* `rounded-3xl` (`1.5rem` / 24px): Hero containers, feature banners.
* `rounded-full` (`9999px`): Avatar frames, pill status badges, circular icon buttons.

### 4.3 Shadows & Elevation
* **`shadow-subtle`:** `0 1px 2px 0 rgba(15, 23, 42, 0.05)` — Table rows, pill badges.
* **`shadow-card`:** `0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)` — Default card elevation.
* **`shadow-elevated`:** `0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)` — Modals, popups, dropdown menus.

---

## 5. Core Component Design Patterns

### 5.1 Buttons (`components/common/Button.tsx`)
* **Primary:** Deep Teal background (`bg-forest-800 text-white hover:bg-forest-900 active:scale-[0.99]`). Used for primary form submissions, "Report Issue", "Assign Staff".
* **Secondary:** Soft Forest background (`bg-forest-100 text-forest-800 hover:bg-forest-200`). Used for secondary actions, "Cancel", "Back to Feed".
* **Outline:** Transparent with border (`border border-forest-300 text-forest-800 hover:bg-forest-50`).
* **Danger:** Rose background (`bg-rose-600 text-white hover:bg-rose-700`). Used for "Suspend User", "Reject Complaint".
* **Ghost:** Zero border, subtle hover highlight (`hover:bg-forest-100 text-forest-700`). Used for icon buttons.
* **Loading State:** Disabled button with integrated animated spinner (`Loader2` from Lucide) and `cursor-not-allowed`.

### 5.2 Cards & Containers (`components/common/Card.tsx`)
* Standard background: Soft mint `#e6f4eb` with subtle 1px border (`border-[#c2e2cc]`).
* Rounded corners: `rounded-2xl`.
* Interactive cards (e.g., Issue cards in feed) feature a smooth lift effect: `hover:shadow-card hover:-translate-y-0.5 transition-all duration-200`.

### 5.3 Form Controls (`Input.tsx`, `Select.tsx`, `Textarea.tsx`)
* Inputs feature clear accessible focus rings:
  ```css
  focus:ring-2 focus:ring-forest-600 focus:border-forest-600 outline-none
  ```
* Standard error handling includes an `AlertCircle` icon alongside descriptive red caption text below the field.
* Disabled fields feature `bg-slate-100 text-slate-500 cursor-not-allowed`.

### 5.4 Leaflet Map Elements
* **Map Container:** Rounded container (`rounded-2xl overflow-hidden border border-[#c2e2cc]`).
* **Popup Balloons:** Overridden via CSS to render in `#e6f4eb` with 12px border radius, no harsh white flash, and matching forest green typography.
* **Marker Pins:** Color-coded pins matching the category/status of the incident.

### 5.5 Hero Video Showcase (`VideoPlayer.tsx`)
* Seamlessly integrated into the public landing hero.
* Minimal player controls: Clean bottom progress/seek line with drag scrubber.
* Video framing: `object-contain` centering to ensure the complete original frame is visible without horizontal or vertical cropping.
* Rounded container with subtle border matching the civic surface card.

---

## 6. Layout Templates & Navigation

```
┌────────────────────────────────────────────────────────────────────────┐
│ Topbar (Logo, Portal Badge, Notifications Bell, User Avatar Dropdown)   │
├─────────────────┬──────────────────────────────────────────────────────┤
│ Sidebar         │ Main Content Area                                    │
│                 │                                                      │
│ - Dashboard     │   Breadcrumbs / Action Header                        │
│ - Complaints    │  ┌────────────────────────────────────────────────┐  │
│ - Map View      │  │ Metric Stat Cards (4-column grid)              │  │
│ - Departments   │  └────────────────────────────────────────────────┘  │
│ - Analytics     │  ┌────────────────────────────────────────────────┐  │
│ - Settings      │  │ Filter Bar (Category, Status, Ward, Search)    │  │
│                 │  └────────────────────────────────────────────────┘  │
│                 │  ┌───────────────────────┐┌──────────────────────┐   │
│                 │  │ Incident Data Table   ││ Interactive Map /    │   │
│                 │  │                       ││ Work Queue           │   │
│                 │  └───────────────────────┘└──────────────────────┘   │
└─────────────────┴──────────────────────────────────────────────────────┘
```

* **Public Layout (`PublicLayout.tsx`):** Transparent-to-sticky navbar with smooth anchor navigation (`#home`, `#explore`, `#how-it-works`, `#categories`, `#about`), hero section, and comprehensive civic footer.
* **Portal Layouts (`CitizenLayout.tsx`, `StaffLayout.tsx`, `AdminLayout.tsx`):**
  * Persistent responsive Sidebar on desktop (collapsible on mobile).
  * Topbar displaying current user role, notification count, and logout menu.
  * Auto-redirect protections ensuring logged-in users never accidentally escape to the public landing page while navigating internal features.

---

## 7. Accessibility (a11y) & Usability Standards

1. **Color Contrast:** All text meets or exceeds WCAG 2.1 AA requirements (minimum 4.5:1 contrast against `#F4F6F5` and `#e6f4eb`).
2. **Keyboard Navigation:** Full focus ring support using Tailwind `*:focus-visible` with a high-contrast 2px emerald outline (`#16a34a`).
3. **Screen Reader Readiness:** Form inputs maintain associated `<label>` tags with `htmlFor` attributes; icon-only buttons include `aria-label`.
4. **Touch & Native App Feel:** Disabled webkit tap highlight (`-webkit-tap-highlight-color: transparent`) and enforced `touch-action: manipulation` on all interactive touch elements.

