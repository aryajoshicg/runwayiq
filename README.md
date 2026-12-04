# RunwayIQ - Stage 5

RunwayIQ is a course project built with HTML, CSS, and plain JavaScript. Stage 0 established the Flow Board and demo sign-in; Stage 1 added a deterministic scheduling engine; Stage 2 presented it as a responsive operations board; Stage 3 added temporary demo roles; Stage 4 added role-gated flight actions and explanations; Stage 5 completes the course-repo audit, runway closures, runway direction switching (`09` ↔ `27`), controller sequence overrides and departure cancellations, session report export, WCAG 2.1 AA accessibility pass, and walkthrough/regression docs. All flight data is synthetic. There is no live feed, password authentication, browser storage, or build tooling.

## Project goals

RunwayIQ answers one question: **with one shared runway, who should go next, and why?**

1. **Sequence fairly and safely.** Order arrivals and departures on one runway with wake gaps and slot lengths respected. Emergencies and low-fuel landings must never be pushed below reserve for routine traffic.
2. **Explain every decision.** Any controller should be able to click a flight and read why it holds its slot, in plain language, not just a score.
3. **Warn before fuel becomes critical.** Show current fuel and projected fuel at the slot. Raise alerts early: WATCH → MIN FUEL → MAYDAY FUEL.
4. **Prove it beats simple rules.** Compare RunwayIQ against FIFO and "landings first" on the same queue with honest metrics.
5. **Show role-appropriate views.** Observer reads, Pilot sees only their own flight, ATCO acts, and Admin controls the simulation and audit.
6. **Stay inside the course scope.** Plain HTML, CSS, and classic-script JavaScript. No frameworks, build tools, browser storage, or live data. Everything is a deterministic simulation.

## Status

| Stage | What it delivers | State |
|---|---|---|
| 0 | Static Flow Board shell and demo sign-in page | Done, committed |
| 1 | Deterministic scheduling engine, fuel rules, and terminal demo | Done, committed |
| 2 | Responsive Flow Board driven by the engine | Done, committed |
| 3 | Demo roles and session audit | Done, committed |
| 4 | Flight actions, alerts, "Why this slot?", scenarios, strategy comparison, and redesigned board | Done, committed |
| 4.1 | Polish round: honest strategy comparison, plain-language explanations, alert triage, mobile tabs | Done, committed |
| 5 | Course-repo audit, runway closures, direction toggle (`09` ↔ `27`), override & cancel, session export, accessibility pass, demo script & UI checklist | Done |
| 6 | Username/password demo logins, random traffic generator with pilot logins, Play/Pause clock | Done, not committed |

## Remaining work and how to do it

Each item lists the files to touch, the steps, and how to know it's done. Respect the project rules in [`docs/decisions.md`](docs/decisions.md). Record any new decision there.

> **Course-only rule (applies to every item below).** Write code only with what the course repositories teach, listed under [Relevant course references](#relevant-course-references):
> - [codinggita/CGXSwarrnim](https://github.com/codinggita/CGXSwarrnim) for HTML, CSS, and the JavaScript DOM.
> - [codinggita/CGxSU_Semester_1](https://github.com/codinggita/CGxSU_Semester_1) for JavaScript lessons 00–07.
>
> Before using a tag, CSS property, or JavaScript feature, find the lesson that teaches it and add that lesson's link to the references list. If no lesson covers it, don't use it. Find a taught alternative or leave the feature out. No libraries, frameworks, test tools, or code copied from other repos.

### Done in Stage 4.1

- [x] **Strategy comparison is honest and meaningful.** Scheduler bugs fixed: the score now accounts for wake gaps and slot length, and readiness follows the projected runway timeline. An overdue takeoff can no longer take a slot that would push a landing below reserve. The table shows fuel margin, landings below reserve, priority wait, and runway clearance time. "Best" badges appear only where strategies differ, and the verdict line is generated from the numbers.
- [x] **"Why this slot?" in plain language.** It shows the tier first, then a bar per score component, then a sentence comparing the flight with its neighbour.
- [x] **Alerts** are sorted by severity, each has its own Acknowledge button, and events stay out of the alert list.
- [x] **Audit log** collapses consecutive clock steps into one row, newest first.
- [x] **Add flight form** hides the fuel fields for takeoffs and shows inline field errors.
- [x] **Mobile:** tabbed operations tools, a dismissible toast, an "Overdue" chip, and a fuel-bar legend.

**Known limit (honest result):** in **Fuel emergency (BA118)**, BA118 is still about 3 minutes below reserve at touchdown under every strategy. LH760 holds the runway until 14:00:48, and the Heavy → Medium wake gap pushes the earliest possible slot to 14:03. No ordering can avoid this. RunwayIQ's win in that scenario is protecting the *next* landing: AI203 lands at reserve instead of 6 minutes below it, which costs the overdue takeoff UK811 about 10 minutes.

### Done in Stage 5

- [x] **0. Course-repo audit (`docs/course-audit.md`):** Audited every file against `CGXSwarrnim` and `CGxSU_Semester_1` (lessons 00–07), replaced non-taught CSS/HTML/JS features (`clamp()`, `color-mix()`, `:focus-visible`, `:has()`, `:is()`, `:where()`, `@container`, `<progress>`, ARIA tab roles, `Array.from`, `.every()`, `.some()`, `.closest()`, `.dataset`, `Number.isSafeInteger`, regex literals) with taught equivalents.
- [x] **1. Rush hour comparison trade-off:** Documented in `docs/decisions.md` and added the `Scheduled` column to the comparison table so FIFO's 4 diversions vs RunwayIQ's 0 diversions are clear without tuning weights.
- [x] **2. Runway closures (planned and emergency):** Added `closures` support to `engine/scheduler.js` and `engine/board-state.js`, Admin planned/emergency closure + reopen controls in the **Runway** tab, and closure banner/countdown on the Runway card.
- [x] **3. Runway direction change (`09` ↔ `27`):** Added `BOARD_RUNWAY_DIRECTION` and `CONFIG.RUNWAY_CHANGEOVER_MIN` (3 min) changeover closure, Admin direction toggle with reason and audit entry.
- [x] **4. Controller override and cancel:** Added Admin up/down 1-slot override constraints preserved across replanning (with `"Placed here by Admin override"` in **Why this slot?**) and departure cancellation in **Action**.
- [x] **5. Session report export:** Added Admin **Download session report** button in **Session audit** exporting schedule, comparison, and audit entries via a `data:` download link.
- [x] **6. Updated demo script (`docs/demo-script.md`):** Rewrote as a 5-minute walkthrough across Observer, Pilot, ATCO, Admin, and Audit.
- [x] **7. Browser regression checklist (`tests/ui-checklist.md`):** Added manual verification checklist for 1280px and 390px across all roles and forms.
- [x] **8. Accessibility pass (WCAG 2.1 AA):** Verified >= 6.4:1 contrast for amber, red, and muted text on `#0B1220` and `#151F32`, unified `:focus` outlines, `aria-live="polite"` announcements, and `prefers-reduced-motion` rules.

### 9. Publish

1. Push to [github.com/paldedania/runwayiq](https://github.com/paldedania/runwayiq) (`git push origin master:main`), then enable **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root). The site will be at `https://paldedania.github.io/runwayiq/`.
2. The site is fully static, so `index.html` works as-is.

### Not planned (by design)

These are listed under "What is intentionally not included" below. Change `docs/decisions.md` first if the course scope changes:

- Live flight data.
- Real authentication. The Stage 6 login form checks demo passwords stored in `js/auth/roles.js`, so it is not secure.
- Browser storage.
- Frameworks.

## How to open

1. Open the project folder: `/home/pal/Workspace/hack/runwayiq`
2. Open `index.html` in a browser with JavaScript enabled.
3. Choose a role in the **Demo access** panel. The demo uses no passwords.
4. Open `login.html` for the **Demo mode · not secure** explanation and its link back to the sign-in screen.

No build step is required.

## Stage 6: log in, generate traffic, and press Play

- **Log in:** open **Switch role** and enter a demo account: `observer` / `observer`, `atco` / `atco`, `admin` / `admin`, or `pilot.<FLIGHT>` / `pilot` for any flight on the board (for example `pilot.6E442`). The quick role buttons still work, and **Random pilot** signs in as the pilot of a random queued flight.
- **Random traffic (Admin → Scenarios):** choose 1–20 extra flights and an optional seed, then **Generate random traffic**. The board restarts at 14:00 with the baseline plus the new flights. The same seed always gives the same flights, and the message lists the new pilot logins.
- **Random data (ATCO/Admin → Add flight):** **🎲 Random data** fills the form with a new unused flight ID, operation, aircraft size, fuel and alternate minutes (landings only, fuel always above the alternate) and a passenger count that fits the size. Press it again for another set, then **Add flight**.
- **Live simulation (Queue screen):** the Queue screen opens with a Live simulation panel: SIM clock, Start/Pause, speed (1x, 5x, 20x), Reset, the flight on the runway now with a progress bar, the next movement, and counts of waiting, landed, departed and joined flights. While it runs, cards show **Next**, **▲ n** when a flight moves up, and **New** when it joins; the Queue movements log lists joins, runway use, landings and takeoffs. Admin can add 1–10 random flights to the current queue with **🎲 Add random flights** or turn on auto traffic (1 flight every 3 SIM minutes). ATCO sees the same live panel without the controls.
- **Play/Pause (Admin):** **▶ Play** advances one step (1, 5, or 20 sim seconds) every real second until **❚❚ Pause**. A green **Running** badge shows on the board for every role. The clock keeps running when you switch role, so you can start it as Admin and watch as ATCO or a pilot.

## Stage 3: try the role demo

On load, the page shows a full-page sign-in screen instead of the board. Choose **Pilot**, **ATCO**, or **Admin**; the demo username and password fill in automatically. A **Pilot** first picks the flight they are on (any flight on the board) and then sees only that flight's slot and fuel status. Choose **ATCO** to view the operations board and its flight controls. **Admin** can advance the simulation with manual steps and sees the session audit list. Select **Log out** to return to the sign-in screen.

Role and audit data live only for the current page session. Reloading `index.html` returns to the sign-in screen and clears the audit list. Audit entries use simulated time; the demo does not create real timestamps. This is a local role demonstration, not secure authentication or an access-control system.

## Stage 4: try the interactions

As **ATCO** or **Admin**, add a flight, declare MAYDAY or MEDICAL, request a go-around or next slot, acknowledge an alert, or select a flight in **Why this slot?**. Enter a short reason when submitting a flight action. **Admin** can divert eligible flights and advance SIM in 1-, 5-, or 20-second steps or by one minute. As **Pilot**, declare MAYDAY or MEDICAL with a reason for flight `6E442` only.

To see the fuel boundary, add `BA118` as a landing with **Medium** size, **30** minutes of fuel, and **15** minutes to alternate; leave the optional passenger count blank. Those 30 minutes meet the Medium reserve, but the alternate trip would leave only 15, so diversion is not possible. As the simulation advances, BA118 is handled as MAYDAY FUEL; routine traffic remains in the schedule.

Click a queued flight as ATCO or Admin to select its slot explanation. Scenario and strategy-comparison drafts are reserved for later checkpoints.

## Stage 2: use the Flow Board

The responsive board shows a deterministic synthetic snapshot: landing and takeoff queues, current and next runway slots, and queue summary values. The simulation clock advances only through the role-gated manual button.

## Stage 1: run the terminal demo

From the project root, run this command with Node installed:

```sh
cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/stage1-demo.js | node
```

The demo prints the baseline schedule, fuel evaluations at 14:00, and a comparison of the ordinary baseline under the three strategies. It uses a fixed fixture, so rerunning it produces the same demo inputs. The engine also includes seeded traffic generation. Run the regression suites separately from the project root:

```sh
cat engine/{config,utils,fuel,priority,scheduler,comparator,traffic,baseline}.js tests/{assert,stage1.test}.js | node
cat engine/{config,utils,fuel,priority,scheduler}.js tests/edge-cases.js | node
cat engine/{config,utils,fuel,priority,scheduler,comparator,baseline,board-state}.js tests/{assert,board-state.test}.js | node
cat engine/{config,utils}.js js/data/store.js tests/{assert,audit.test}.js | node
cat engine/{config,utils,traffic}.js js/auth/roles.js tests/{assert,stage6.test}.js | node
```

## What is included

- **Flow Board (`index.html`)**: Opens on a full-page sign-in screen (Pilot, ATCO or Admin; a pilot picks their flight and the demo login fills in), then shows the responsive arrival queue, runway sequence, departure queue, summary values, role-specific panels, clock controls, and ATCO/Admin interactions.
- **Demo Sign In (`login.html`)**: Information page labeled **Demo mode · not secure** that lists the demo accounts and links to the sign-in screen on `index.html`.
- **Shared CSS (`css/styles.css`)**: Stage 0 sign-in styling and board-scoped responsive styling for the board and role panels.

## What is intentionally not included

- No live flight feed or operational runway guidance.
- No APIs, browser storage, real timestamps, or real authentication. Stage 6 demo passwords are visible in the source on purpose.
- No JavaScript dependencies or frameworks.

## File-by-file explanation

- `index.html` - Main Flow Board page. Uses semantic structure (`header`, `nav`, `main`, `section`, `article`, `footer`) with role panels, forms, alerts, runway closure/direction controls, and the landing queue, runway sequence, and takeoff queue. Loads the local scripts in order.
- `login.html` - Demo sign-in information page. Links to the sign-in screen; it does not collect credentials.
- `css/styles.css` - Shared stylesheet. Defines the exact RunwayIQ palette, base typography, layout with Flexbox/Grid, card/panel styling, WCAG AA contrast, and media queries for small screens and `prefers-reduced-motion`.
- `css/features.css` - Operations tabs, toast, closures, override controls, and scenario/comparison layout styling.
- `css/insights.css` - Strategy comparison table and "Why this slot?" score bar styling.
- `README.md` - This file. Explains how to open, file responsibilities, and course references.
- `docs/course-audit.md` - Line-by-line mapping of HTML, CSS, DOM, and JS features to the course lessons.
- `docs/decisions.md` - Stage 0–5 scope and implementation decisions.
- `docs/demo-script.md` - 5-minute walkthrough script across all demo roles.
- `docs/engine-walkthrough.md` - Stage 1 rule explanation and worked examples.
- `tests/ui-checklist.md` - Manual browser regression checklist for 1280px and 390px viewports.
- `engine/` - Stage 1 plain JavaScript configuration, scheduling, fuel, priority, traffic, and baseline files.
- `engine/board-state.js` and `js/app.js` - Stage 2 snapshot and Stage 3 browser board behavior.
- `js/auth/roles.js`, `js/auth/session.js`, and `js/data/store.js` - Demo roles, page-session state, and in-memory audit entries.
- `js/operations.js` - Stage 4 form actions, alerts, manual clock controls, and score explanations.
- `tests/stage1-demo.js` - Terminal presentation demo; `tests/stage1.test.js`, `tests/edge-cases.js`, and `tests/board-state.test.js` are separate test scripts.

## Exact palette

- Navy: `#0B1220`
- Surface: `#151F32`
- Line: `#26364D`
- Accent: `#38BDF8`
- OK: `#22C55E`
- Warn: `#F59E0B`
- Danger: `#EF4444`
- Text: `#F1F5F9`
- Muted: `#94A3B8`

## Relevant course references

HTML/CSS course references (Stages 0–4):

HTML lesson references:

- [01.Introduction_To_HTML_And_CSS.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/01.Introduction_To_HTML_And_CSS/01.Introduction_To_HTML_And_CSS.md) - basic HTML document structure.
- [05.Linking/01.Linking.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/05.Linking/01.Linking.md) - page links/navigation between `index.html` and `login.html`.
- [06.Table/01.Table.md](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/06.Table) - strategy comparison table structure.
- [07.List/01.List.md](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/07.List) - queue, alert, timeline, and audit lists (`ol`, `ul`, `dl`).
- [11.Sementic_Elements/01.Sementic_Elements.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/11.Sementic_Elements/01.Sementic_Elements.md) - semantic layout elements (`header`, `nav`, `main`, `section`, `article`, `footer`, `details`, `summary`).
- [12.Entities_And_Symbols/01.Entities_And_Symbols.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/12.Entities_And_Symbols/01.Entities_And_Symbols.md) - symbols and `aria-label` usage.
- [13.Form/01.Form.md](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/13.Form) - labeled form inputs, selects, validation attributes, and buttons.

CSS lesson references:

- [01.Introduction_to_CSS/01.Introduction_to_CSS.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/01.Introduction_to_CSS/01.Introduction_to_CSS.md) - external CSS and basic syntax.
- [02.CSS_Selectors/01.CSS_Selectors.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/02.CSS_Selectors/01.CSS_Selectors.md) - element/class selectors, including the rounded card example.
- [03.CSS_Comments/01.CSS_Comments.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/03.CSS_Comments/01.CSS_Comments.md) - CSS comments.
- [07.CSS_Margin_Padding/01.CSS_Margin_Padding.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/07.CSS_Margin_Padding/01.CSS_Margin_Padding.md) - spacing.
- [09.CSS_Box_Model/01.CSS_Box_Model.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/09.CSS_Box_Model/01.CSS_Box_Model.md) - box sizing, padding, border, margin.
- [15.CSS_Display/01.CSS_Display.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/15.CSS_Display/01.CSS_Display.md) - block/flex display behavior.
- [17.CSS_Positions/01.CSS_Positions.md](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/CSS/17.CSS_Positions) - relative/absolute/fixed positioning for bars, dropdowns, and toast.
- [19.CSS_Pseudo_Class/01.CSS_pseudo_Class.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/19.CSS_Pseudo_Class/01.CSS_pseudo_Class.md) - `:hover`, `:focus`, `:disabled`, `:empty`.
- [22.CSS_Navbar/01.CSS_Navbar.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/22.CSS_Navbar/01.CSS_Navbar.md) - simple navigation bar styling and ARIA attributes.
- [26.CSS_Media_queries/01.CSS_Media_queries.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/26.CSS_Media_queries/01.CSS_Media_queries.md) - responsive behavior for small screens.
- [32.CSS_Flex/01.CSS_Flex.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/32.CSS_Flex/01.CSS_Flex.md) - flex layout for the header and board cards.
- [33.CSS_Grid/01.CSS_Grid.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/33.CSS_Grid/01.CSS_Grid.md) - grid layout for the board and summary cards.
- [36.CSS_Variables/01.CSS_Variables.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/36.CSS_Variables/01.CSS_Variables.md) - `:root` custom properties and `var()`.
- [37.CSS_Clip_Path/01.CSS_Clip_Path.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/37.CSS_Clip_Path/01.CSS_Clip_Path.md) - `clip-path: inset(50%)` for `.visually-hidden`.

Stage 3–5 DOM lesson references:

- [01.introduction_to_DOM.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/01.Introduction_to%20DOM/01.introduction_to_DOM.md) - finding and updating page elements.
- [01.Event_Listeners.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/02.Event_Listeners/01.Event_Listeners.md) - responding to role, form, tab, and action events.
- [01.Create_Elements.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/03.Create_Element/01.Create_Elements.md) - creating elements, `classList`, `setAttribute`, `prepend`, `forEach`.

JavaScript reference scope (lessons 00-07 only):

- [00.Introduction_to_JavaScript.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/00.Introduction_to_JavaScript/Introduction_to_JavaScript.md)
- [01.Variables_And_Data_Types.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/01.Variables_And_Data_Types/Variables_And_Data_Types.md)
- [02.Operators.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/02.Operators/Operators.md)
- [03.JS_Conditional_Statements.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/03.Control_Structures_Conditionals/JS_Conditional_Statements.md)
- [04.Control_Structures_Loop.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/04.Control_Structures_Loop/Control_Structures_Loop.md)
- [05.functions_and_scope/01.functions.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/05.functions_and_scope/01.functions.md)
- [06.array_and_objects/02.array_methods.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/06.array_and_objects/02.array_methods.md)
- [07.error_handling_and_debugging/01. Error_Handling_&_Debugging.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/07.error_handling_and_debugging/01.%20Error_Handling_%26_Debugging.md)

Stages 1–5 use plain JavaScript constructs from lessons 00–07 and classic script tags. The role demo keeps state in memory; it does not use browser storage, date APIs, external APIs, or modules.
