# RunwayIQ Browser UI Regression Checklist

Run this manual check on `index.html` and `login.html` at both **1280px** (desktop) and **390px** (mobile) before each commit, with DevTools Console open.

## General & Console

- [ ] Open `index.html`: zero console errors or warnings.
- [ ] Open `login.html`: displays `Demo mode · not secure`, explanation copy, and a working link to the sign-in screen on `index.html`.
- [ ] No horizontal page overflow at 1280px or 390px (except horizontal scroll inside `.strategy-table-wrap`).

## Observer (Default / Guest)

- [ ] Role chip reads `Observer · read-only`, Log out button hidden, Operations tools and Audit panel hidden.
- [ ] Runway card shows `Runway 09`, status `Occupied`, `LH760`, countdown `0:48`, and progress bar.
- [ ] Landing and Takeoff queue cards are disabled (`Why this slot?` does not open).
- [ ] **Runway alerts** panel is visible at the bottom with current alerts.

## Pilot (`pilot.6E442`)

- [ ] Role chip reads `Pilot`, `#board-dashboard` is hidden, `#pilot-summary` is visible for `6E442`.
- [ ] Slot, Time to slot, Fuel now, and Fuel at slot match the schedule.
- [ ] Submitting **Declare an emergency** (`MEDICAL` or `MAYDAY` with a reason) updates status, shows confirmation feedback, and clears the reason input.

## ATCO (`atco`)

- [ ] Operations tools visible with 4 tabs: `Add flight`, `Action`, `Alerts`, `Why`.
- [ ] `Runway`, `Scenarios`, `Compare`, clock controls, and Audit panel remain hidden.
- [ ] **Add flight**:
  - [ ] Selecting `Takeoff` hides fuel and alternate fields; selecting `Landing` shows them.
  - [ ] Invalid / duplicate IDs show inline field errors and focus the first invalid field.
  - [ ] Adding `BA118` (Landing, Medium, 30m fuel, 15m alternate) schedules it as `MAYDAY FUEL`.
- [ ] **Action**: `MAYDAY`, `MEDICAL`, `GO_AROUND`, `TAKE_NEXT` work; `DIVERT` and `CANCEL` are disabled; Admin override section is hidden.
- [ ] **Alerts**: sorted by severity (`MAYDAY`/`MEDICAL`/`MAYDAY FUEL` → `MIN FUEL` → `WATCH` → `Overdue`), **Acknowledge** updates KPI count and keeps focus on the row.
- [ ] **Why**: clicking any queued flight card opens the `Why` tab with tier, score bars, and neighbour comparison.

## Admin (`admin`)

- [ ] All 7 tabs visible (`Add flight`, `Action`, `Alerts`, `Why`, `Runway`, `Scenarios`, `Compare`).
- [ ] Clock controls (`1 sec`, `5 sec`, `20 sec`, `Step +1 second`, `Step +1 min`) advance SIM time and preserve started slots.
- [ ] **Action**: `DIVERT` and `CANCEL` (for takeoffs) enabled; **Admin sequence override** (`Move up (+1 slot)`, `Move down (-1 slot)`) preserves order across clock steps and shows `"Placed here by Admin override"` in `Why`.
- [ ] **Runway**:
  - [ ] Planned closure (e.g. 15 min) shifts slots, displays `"Closed until ..."`, and updates fuel alerts.
  - [ ] Emergency close now displays `"Closed (Emergency) · Reopen required"` and marks waiting flights unscheduled.
  - [ ] Reopen runway restores the sequence.
  - [ ] Switch to Runway 27 / 09 updates the runway heading and applies a 3-minute changeover closure.
- [ ] **Scenarios**: `Reset baseline`, `Fuel emergency (BA118)`, and `Rush hour` all load cleanly at `14:00:00`.
- [ ] **Compare**: table scrolls cleanly on 390px, `Best` badges appear only where strategies differ, and verdict matches the numbers.
- [ ] **Session audit**: consecutive clock steps collapse into one row, newest first; **Download session report** downloads `runwayiq-session-report.txt`.

## Stage 6: logins, random traffic, Play/Pause

- [ ] Login form: `admin` / `admin` signs in as Admin and closes the menu; a wrong password shows `Wrong username or password.`; `pilot.ZZ999` / `pilot` shows `No flight ZZ999 on the board.`
- [ ] `pilot.6E442` / `pilot` opens the pilot view for 6E442; **Random pilot** opens the pilot view for a queued flight.
- [ ] Admin → Scenarios → Random traffic with seed `777` and 5 flights loads at `14:00:00` and lists 5 new pilot logins; the same seed gives the same flights again; 50 flights shows `Choose 1 to 20 extra flights.`
- [ ] **▶ Play** turns into **❚❚ Pause**, shows the green **Running** badge, and advances SIM time by the selected step every second; switching to Observer or a pilot keeps the clock running; **Pause** stops it.
- [ ] Audit shows `SIM play`, one collapsed `SIM +…` row, and `SIM pause`.

## Keyboard & Accessibility

- [ ] Tab order reaches navigation, Switch role summary, Log out, clock controls, flight cards, ops tab buttons, active form fields, alerts, and sequence guide.
- [ ] Visible focus outline appears on every interactive control (`:focus`).
- [ ] Toast close (`×`) returns focus to the triggering control.
- [ ] `prefers-reduced-motion: reduce` disables smooth scroll and motion.

## Sign-in screen

- [ ] Opening or reloading `index.html` shows only the full-page sign-in screen, with Pilot, ATCO and Admin cards and no board behind it.
- [ ] Admin fills `admin` / `admin`; ATCO fills `atco` / `atco`; neither shows the flight list.
- [ ] Pilot shows **Which flight are you on?**; signing in before choosing shows `Choose the flight you are on.`; choosing a flight fills `pilot.<FLIGHT>` / `pilot` and signs in to that flight's panel.
- [ ] Log out returns to an empty sign-in screen.

## Queue live simulation

- [ ] There is no separate Simulator tab; the Queue screen starts with the Live simulation panel.
- [ ] As Admin, choose 20x and Start: the clock runs, the runway bar fills, the first card in each queue shows **Next**, and cards show **▲ 1** as flights ahead of them use the runway.
- [ ] **Add to queue** with 3 adds three **New** cards and three "joined the queue" lines to Queue movements.
- [ ] Reset pauses and returns to 14:00 with an empty movements log; as ATCO the panel shows without controls.
- [ ] Add flight → **🎲 Random data** fills every field with a new flight ID (fuel and alternate only for landings); **Add flight** then adds it with no errors.
