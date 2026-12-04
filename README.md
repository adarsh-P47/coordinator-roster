# Coordinator — Smart Roster Management System

Coordinator is a Supabase-backed roster planning application for organizing employees into pods and assigning them to brands and processes with minimum staffing requirements. It generates monthly schedules, applies approved leave and comp-off records, detects coverage conflicts and preference warnings, supports manual roster edits and backup suggestions, and provides an AI assistant for questions about the live workspace.

**Live URL:** https://coordinator-roster.vercel.app

**Demo Video:** https://www.loom.com/share/1f050647609c44c0a2105bdc8d82917c

## Features

- Employee, pod, brand, process, and assignment management
- Configurable coverage calendars and minimum staffing rules
- Monthly roster generation across company, pod, brand, process, and employee views
- Approved-leave, pending-leave, comp-off, and shared public-holiday handling
- Configurable preferred weekly offs and weekly-off counts
- Independent conflict validation for no coverage, understaffing, leave clashes, double-booking, preferences, fairness, and missing weekly offs
- Manual roster-cell editing, conflict navigation, backup suggestions, and CSV export/import
- CSV validation and bulk import for employees, leaves, and holidays
- Supabase Auth sign-up, sign-in, account recovery, and protected dashboard routes
- Roster-aware Gemini AI chat with quick prompts, voice input, highlights, follow-ups, and copy/retry controls
- Responsive dashboard with dark/light theme support and Framer Motion transitions

## Tech Stack

- React
- Vite
- Tailwind CSS
- Framer Motion
- Supabase (Postgres and Auth)
- Vercel
- Google Gemini (`gemini-3.5-flash-lite` via Supabase Edge Function)

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`, then fill in:

   ```text
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   ```

3. Run `supabase/schema.sql` in the Supabase SQL editor.
4. Run `supabase/seed.sql` in the Supabase SQL editor.
5. Start the development server:

   ```bash
   npm run dev
   ```

## Project Structure

```text
src/
├── App.jsx                         # Route definitions and protected-route composition
├── index.css                       # Tailwind and global application styles
├── main.jsx                        # React entry point and provider setup
├── components/
│   ├── BrandLogo.jsx               # Product and brand logo rendering
│   ├── RosterChatbot.jsx           # Roster-aware AI chat, voice input, and quick actions
│   ├── auth/
│   │   └── ProtectedRoute.jsx      # Redirects unauthenticated users to login
│   ├── layout/
│   │   ├── Navbar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── Footer.jsx
│   │   └── CommandPalette.jsx
│   ├── overview/
│   │   ├── CoverageHealth.jsx
│   │   ├── DashboardSection.jsx
│   │   ├── DashboardSkeleton.jsx
│   │   ├── NeedsAttention.jsx
│   │   ├── PodSummary.jsx
│   │   ├── QuickActions.jsx
│   │   ├── StatCard.jsx
│   │   ├── TodaySnapshot.jsx
│   │   ├── Upcoming.jsx
│   │   └── WelcomeBanner.jsx
│   ├── roster/
│   │   ├── BackupSuggestions.jsx
│   │   ├── ConflictPanel.jsx
│   │   ├── Legend.jsx
│   │   ├── MonthPicker.jsx
│   │   ├── RosterGrid.jsx
│   │   └── StatusCell.jsx
│   └── ui/
│       ├── Button.jsx
│       ├── Card.jsx
│       ├── ChatbotIcon.jsx
│       ├── ConfirmDialog.jsx
│       ├── CsvImportModal.jsx
│       ├── DataTable.jsx
│       ├── EmptyState.jsx
│       ├── ErrorBoundary.jsx
│       ├── FormField.jsx
│       ├── Loading.jsx
│       ├── Modal.jsx
│       ├── PageHeader.jsx
│       └── ThemeToggle.jsx
│       └── Toast.jsx
│       └── ToastProvider.jsx
├── context/
│   ├── AuthContext.jsx              # Supabase session and auth actions
│   └── ToastContext.js              # Application toast state
├── data/
│   ├── constants.js                 # Status, calendar, month, and app constants
│   └── seedData.js                  # Seed and sample application data
├── hooks/
│   ├── useData.js                   # Collection loading and reload state
│   ├── useRoster.js                 # Month, generation, editing, and validation state
│   ├── useTheme.js                  # Theme state
│   ├── useToast.js                  # Toast action hook
│   └── useValidation.js             # Validation state
├── layouts/
│   └── DashboardLayout.jsx          # Authenticated dashboard shell
├── pages/
│   ├── BrandsProcesses.jsx
│   ├── Conflicts.jsx
│   ├── Employees.jsx
│   ├── LeavesHolidays.jsx
│   ├── Login.jsx
│   ├── Overview.jsx
│   ├── Pods.jsx
│   ├── ResetPassword.jsx
│   ├── Roster.jsx
│   ├── Rules.jsx
│   └── Settings.jsx
├── services/
│   ├── api.js                       # Supabase CRUD and sample-data reset operations
│   ├── aiChatService.js             # Workspace context and assistant invocation
│   └── supabaseClient.js            # Shared Supabase client
└── utils/
    ├── calendar.js                  # Date, week, holiday, and coverage-calendar helpers
    ├── csv.js                       # CSV export
    ├── csvValidation.js             # CSV duplicate and row validation
    ├── generator.js                 # Monthly roster generation
    ├── helpers.js                   # Shared utility helpers
    ├── suggestions.js               # Backup and off-shift suggestions
    └── validator.js                 # Independent roster constraint validation

supabase/
├── schema.sql
├── seed.sql
├── functions/
│   ├── roster-chat/
│   │   └── index.ts                 # Conversational Gemini assistant
│   └── roster-assistant/
│       └── index.ts                 # Structured live-roster Gemini assistant
```

The `src/pages/` and `src/components/` directories contain the application views and reusable interface. The `src/hooks/` directory owns loading and roster state, `src/services/` connects to Supabase and Gemini, and `src/utils/` contains calendar, generation, validation, suggestion, and CSV logic.

## Assumptions

- An employee receives 1 weekly off per 7 days by default, with the value configurable per employee through `weekly_offs_per_week`.
- Comp-offs count as off days.
- The application uses one shared public-holiday list across brands and processes.
- Preferred weekly off is a soft preference rather than a hard constraint.
- Mandatory coverage always beats employee preferences.

## Tell Us How You Think

### How did you model employees, brands, processes, pods and their relationships?

We split the database into separate tables for `pods`, `employees`, `brands`, `processes`, and `assignments`. Each employee belongs to a pod, each process belongs to a brand, and the `assignments` table connects employees to the exact brand processes they handle. That way, one person can cover multiple brands or processes, and a single process can be shared across a team. Pods tie everything together for dashboard summaries, filters, and finding nearby backup staff.

### How does the system generate a roster and check constraints?

The generator builds one schedule entry per employee per day—locking in public holidays, approved leaves, and comp-offs first. Next, it assigns each person's weekly offs week by week, picking a safe coverage day first, then their preferred weekday, and falling back to any non-required day. Once the schedule is built, `validateRoster` runs an independent pass over the full month to flag missing coverage, understaffing, leave clashes, double-bookings, and fairness issues. That same validator runs after manual edits so hand-edited cells follow the exact same rules as generated ones.

### How are single-resource brands and multi-employee brands handled?

A single-resource brand simply has one assignment row for its process and a coverage rule requiring `min_staff = 1`. Before giving that employee a weekly off, the generator checks if removing them would drop the process below its minimum requirement and avoids scheduling their off on those days. Multi-employee brands have several people assigned to the same brand and process, so the validator counts everyone marked `working` (plus `public_holiday` on 365-day rules) against the daily minimum.

### What happens when an employee managing all processes of a brand is unavailable on a required day?

The generator checks every process an employee covers before assigning them a weekly off. If they already have an approved leave or comp-off, that unavailability stays locked in; if it is just a preferred off day, the generator shifts the off to another safe day that week. If they are still out due to leave or a manual edit, `validateRoster` flags a no-coverage or understaffing error on every affected process so a manager can assign a backup.

### How are conflicting requirements or insufficient staffing handled?

Every coverage rule sets a calendar and a minimum staff count for a brand process, and the validator compares those targets against who is actually working each day. When staffing falls short or rules clash—like double-bookings, leave overlaps, or missed weekly offs—the conflict panel and backup suggestions surface the exact gaps. The app never silently breaks coverage rules or pretends a backup was assigned until a manager saves the change.

### What is automated and what is left to human control, and why?

The app automates the repetitive work: generating the initial monthly schedule, blocking out leaves and comp-offs, picking safe off days, checking rules, and suggesting backups. Managers stay in control of team assignments, coverage rules, leave approvals, manual cell edits, and final conflict fixes. Keeping humans in the loop ensures unusual staffing calls and client priorities are decided by a person, while the math and rule checks stay consistent.

### What would change if the team and brand count doubled?

The table structure would still hold up, but looping through everything in browser memory during generation and validation would start to slow down. I would add tighter database indexes, move schedule generation and validation into a Supabase Edge Function, and virtualize or paginate the roster grid so scrolling stays smooth. For conflicts, I would group and rank the worst shortages first instead of showing a flat list of every minor warning.

### What would you improve first with one more week?

First, I would move roster generation and validation to the server and tighten Supabase Row-Level Security from open demo policies to role-based permissions. Second, I would add automated end-to-end tests covering 365-day rules, holidays, comp-offs, double-bookings, and manual edits. Finally, I would add one-click backup assignment and version snapshots so managers can compare edits and roll back mistakes easily.

## Demo Login Note

Reviewers can create their own account directly on the Login page. No shared credentials are included in this repository or README.
