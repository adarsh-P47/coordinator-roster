# Smart Roster Management System

## Phase 1

React application for planning, generating, validating and editing monthly employee rosters.

## Assumptions

- The application is scaffolded at the workspace root.
- No existing application files were present, so the project starts clean.
- React, Vite, Tailwind CSS and supporting packages use pinned versions listed in `package.json`.
- Employee names are fictional Indian-style names.
- Brand names are fictional D2C brand names.
- December 2026 is the default selected month.
- React Router v6 is used.
- Tailwind CSS v3 is used.
- The app uses a light theme only.
- One weekly off is assumed per 7-day period unless the employee record defines another value.
- `weekly_offs_per_week` may be changed per employee.
- Comp-offs count as off days and are maintained manually.
- Public holidays are shared across all brands.
- Preferred weekly off is a soft preference, not a mandatory constraint.
- All local data access is routed through `src/services/api.js`.
- Supabase provides roster data and Edge Functions; Gemini credentials stay server-side.
- The 35 seed employees use fictional Indian-style names across five pods.
- The 15 fictional D2C brands have a 12/15 single-employee mix (80%); Bloomora, Skinovia and Zestora are the three multi-employee brands, each using different employees across processes and shared customer-support coverage.
- Seed coverage minimums are reduced to one wherever assigned staffing cannot safely support two, and sole-staff workflows generally close Sundays and public holidays.
- Trailnest (Ananya Iyer) and NutriHive (Saanvi Rao) intentionally remain sole-employee, daily-operating cases that may produce missing-weekly-off warnings.
- December 2026 includes Christmas on December 25 as the shared public holiday.
- Seed leaves and comp-offs are demo records for December 2026.
- The mock API seeds missing collections independently and preserves existing browser data.
- Reset sample data restores every local collection, including roster entries.
- Scheduling utilities are pure: calendar helpers determine operating days, the generator creates a best-effort schedule, and the validator independently checks manual or generated entries.
- A coverage conflict never hides the roster: generation returns entries together with explicit error and warning issues.
- Conflicts include a date-brand-process `groupKey`; UI groups nested details by this key.
- Preference warnings are collapsed by default in both roster and conflict views.
- Missing weekly-offs are warning-level conflicts except for partial weeks at month boundaries.

## Development

```bash
npm install
npm run dev
```

## Coordinator assistant

The assistant calls the `roster-assistant` Supabase Edge Function, which uses the
server-side `GEMINI_API_KEY` secret to reach Gemini. Configure that secret in the
Supabase project settings, then deploy the function:

```bash
supabase functions deploy roster-assistant
```

Do not add the Gemini key to a frontend file or any `VITE_` variable. If the
function is unavailable or Gemini is rate-limited, the assistant falls back to
the local roster parser.
