# RunwayIQ Decisions

## Stage 0 scope

- Build only Stage 0 in `/home/pal/Workspace/hack/runwayiq`.
- Keep the implementation static: HTML + CSS only.
- No frameworks, dependencies, build tools, external assets, or copied repos.

## UI decisions

- **Flow Board first**: `index.html` is the main page with three empty shells (Landing, Runway 09/27, Departure) and an Analysis Panel shell.
- **No fake data**: shells contain only labels and empty-state text, with no hard-coded operational statuses.
- **Demo sign-in**: `login.html` is clearly labeled `Demo mode · not secure` and offers a plain `Back to Flow Board` link. It has no credential form, so no credentials are collected or sent.
- **Palette**: exact hex values from the prompt are used directly in CSS.

## Course-alignment decisions

- Used semantic HTML, linking, external CSS, selectors, box model, margin/padding, display, flex, rounded card corners, navbar patterns, and media queries as demonstrated in permitted course lessons.
- Stage 0 remains static: its required behavior is handled by HTML/CSS and a plain page link.

## Stage 1 scope and implementation

- Add a deterministic scheduling model in plain JavaScript, limited to constructs taught in JavaScript lessons 00–07. Load scripts in command-line order with Node stdin; do not add modules, TypeScript, external APIs, dependencies, or build tooling.
- Keep baseline and generated traffic synthetic and repeatable. Scenario values such as fuel and request times are demonstration inputs, not operational measurements.
- Preserve an existing runway slot exactly as given. Round new slot starts up to a whole minute, enforce configured wake gaps and durations, and use a priority tier before strategy-specific ordering.
- Model fuel reserves as 45 minutes for Light and 30 minutes for other wake classes. When a landing can no longer be scheduled at/above reserve, divert only if the alternate remains reachable with reserve; otherwise surface MAYDAY FUEL and schedule it as an emergency case when a slot is available.
- Treat Stage 1 as a teaching and comparison model, not software for real runway operations.

## Stage 2 board decisions

- Keep the existing Sign In navigation and Stage 0 demo page. Replace the empty board shell with three semantic areas in desktop order: landing queue, runway sequence, takeoff queue.
- Show the Stage 1 baseline as a deterministic simulation snapshot. Label it clearly as simulation data; do not imply a live feed.
- Advance the simulated clock only through a manual button that adds one sim second. Do not add an automatic timer.
- Use a responsive card layout, readable text labels with status colors, visible keyboard focus, and a CSS-only runway strip. Keep the board and sign-in styling separate through board-scoped CSS.
- Keep Stage 2 limited to the board view and manual clock step; do not add later-stage features such as persistence, live APIs, or strategy controls.

## Stage 3 role demo decisions (historical baseline)

- Keep the role picker on `index.html` and use ordinary page anchors to reach it from the top navigation and the informational `login.html` page. The separate page remains labeled **Demo mode · not secure** and collects no credentials.
- Use four in-memory identities: `observer`, `pilot.6E442`, `atco`, and `admin`. Start in a Guest view with read-only Observer permissions. Logout returns to that view.
- Keep the role picker available and show panels by permission. Pilot sees flight `6E442` and its own slot and fuel status. Admin sees the audit list and advances the clock.
- Wrap operational data in `#board-dashboard`; Pilot sees the pilot panel in place of the general board. The dashboard, role, and audit state reset on page reload.
- Keep audit entries in memory for the current page session and label them with simulation time only. Do not add browser storage, real timestamp APIs, passwords, or external authentication.
- Limit Stage 3 to this role demonstration and its views; do not add later-stage persistence or live operations.

## Stage 4 interactions

- Admin is the only role that can advance the simulation clock, choose the manual step size, or divert a flight. ATCO and Admin can use the shared flight forms, alerts, and slot explanation panel.
- Let ATCO and Admin add flight details and apply a selected flight action with a reason. Keep the fields labeled and validate through native form constraints and clear status messages.
- Keep the Pilot declaration form limited to the assigned `6E442` flight and MAYDAY/MEDICAL types. Do not expose the general operations board or action form to the Pilot.
- Provide a flight selector for the scheduler's “Why this slot?” score components and a polite live alerts list. Keep action feedback in an accessible status toast.
- Offer 1, 5, and 20 sim-second manual steps and a one-minute shortcut. Preserve started slots as time advances.
- Preserve started slots on replan. Take next confirms the engine's next slot for a landing projected below reserve. Track acknowledged alerts for staff and count unacknowledged alerts in the KPI and Observer list.
- Show seconds on non-minute slot boundaries. Use `badgeText` for the card's status badge. It uses the more urgent of current and projected fuel unless a declared emergency or departure priority supplies the badge.
- Demonstrate `BA118` with a Medium class, 30 minutes of fuel, and a 15-minute alternate time; do not divert it because it cannot reach the alternate with reserve. Routine flights remain in the schedule.
- Keep scenario and comparison drafts outside the Stage 4 interactions review.
- Reserve manual diversion for Admin. Keep a projected reserve breach visible until the flight lands or Admin diverts it.

## Stage 5: course alignment, closures, direction, override, cancel, export, and accessibility

- **Course-repo alignment**: Removed non-taught CSS (`clamp()`, `color-mix()`, `:focus-visible`, `:has()`, `:is()`, `:where()`, `@container`, logical properties), `<progress>`, ARIA tablist/role attributes, and non-taught JS (`Array.from`, `.every()`, `.some()`, `.closest()`, `.dataset`, `Number.isSafeInteger`, regex literals). Replaced tabs with plain buttons toggling `.is-hidden` via `classList` and `<progress>` with a styled `<div>` bar.
- **Rush hour comparison trade-off**: In Rush hour (`BASELINE.flights` + 10 seeded flights with `seed: 42`), `RUNWAYIQ` schedules all 17 flights with **0 diversions** (62.8 min average wait, 134 min runway clearance), whereas `FCFS` clears the runway in 104 min (52.2 min average wait) only by **diverting 4 landings**, and `LANDINGS_FIRST` diverts 1 landing. `CONFIG.PRIORITY_WEIGHTS` were intentionally not altered to game wait metrics; the Scheduled column was added to the comparison table so the full trade-off is transparent.
- **Runway closures and direction change**: Added `closures` (`PLANNED`, `EMERGENCY`, `DIRECTION_CHANGE`) to `scheduler.js` and `board-state.js`. Bounded closures push slots past `ceilToMinute(endSec)` and update projected fuel/alerts accurately; open-ended emergency closures halt new slot assignments until Admin reopens the runway at current SIM time. Switching runway direction (`09` ↔ `27`) adds a configurable `CONFIG.RUNWAY_CHANGEOVER_MIN` (3 min) changeover closure.
- **Controller override and departure cancel**: Admin can move a queued flight up or down 1 position via explicit `{ earlierId, laterId, overrideFlightId, reason }` order constraints preserved across schedule recalculations (while never letting a non-emergency block a declared `MAYDAY`/`MEDICAL` flight). Admin can cancel queued departures with a reason.
- **Session report export**: Admin can download an in-memory plain-text report (SIM time, direction, closures, schedule, strategy comparison, and audit log) via an `<a download href="data:text/plain;charset=utf-8,...">` element without browser storage.
- **Accessibility pass (WCAG 2.1 AA)**: Verified foreground/background ratios in `css/styles.css` (`#F1F5F9`, `#94A3B8`, `#38BDF8`, `#22C55E`, `#F59E0B`, and `#FCA5A5` all exceed 6.4:1 on `#0B1220` and `#151F32`), unified visible `:focus` outlines, kept `aria-live="polite"` on toast and alert regions, and added `@media (prefers-reduced-motion: reduce)` animation/transition suppression.

## Stage 6: demo logins, random traffic, and Play/Pause

- **Scope change (requested by the project owner, 2026-12-04):** Stage 6 goes beyond JavaScript lessons 00–07. `setInterval`/`clearInterval` come from lesson 14 (sync vs async) and `Math.random` from lesson 10; both are listed in `docs/course-audit.md`. This replaces the earlier "no automatic timer" and "no credential form" decisions.
- **Logins:** a username/password form sits in the **Switch role** menu. Accounts are `observer`, `atco`, and `admin` (password = username) plus `pilot.<FLIGHT>` / `pilot` for every flight currently on the board. Passwords are plain text in `js/auth/roles.js`; the page stays labeled **Demo mode · not secure**. Sessions are still in memory only and end on reload. The quick role buttons remain, with a **Random pilot** button.
- **Random traffic:** `RunwayIQ.generateNamedTraffic` wraps the seeded `generateTraffic` and gives each flight an airline-style ID (for example `AI512`) that never repeats an existing ID. The Rush hour scenario keeps its original `T1`–`T10` flights so its documented comparison numbers do not change. Random traffic loads like a scenario: baseline flights plus the new ones, restarted at 14:00. A blank seed picks one with `Math.random`, and the seed is shown and audited so a run can be repeated.
- **Play/Pause:** Admin-only. Play advances one step of the selected size (1, 5, or 20 sim seconds) per real second. It keeps running across role switches and sign-out so Admin can watch as Observer or Pilot; only Admin can pause. Play ticks collapse into one `SIM +…` audit row, and `SIM play`/`SIM pause` are audited. `#sim-time` is no longer an `aria-live` region so screen readers are not interrupted every second.
