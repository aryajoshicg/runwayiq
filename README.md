# RunwayIQ - Stage 4.1

RunwayIQ is a course project built with HTML, CSS, and plain JavaScript. Stage 0 established the Flow Board and demo sign-in; Stage 1 added a deterministic scheduling engine; Stage 2 presented it as a responsive operations board; Stage 3 added temporary demo roles; Stage 4 adds role-gated flight actions and explanations. All flight data is synthetic. There is no live feed, password authentication, browser storage, or build tooling.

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
| 4.1 | Polish round: honest strategy comparison, plain-language explanations, alert triage, mobile tabs | Done, committed; **course-repo audit pending (item 0)** |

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

### 0. First: check the existing code against the course repos

Do this before anything else. The Stage 4 and 4.1 code has **not** yet been checked against the lessons. Only code taught in these two repos is allowed:

- HTML, CSS, and JavaScript DOM: [codinggita/CGXSwarrnim](https://github.com/codinggita/CGXSwarrnim) (`Semester-1/HTML_CSS_JS/`)
- JavaScript lessons 00–07: [codinggita/CGxSU_Semester_1](https://github.com/codinggita/CGxSU_Semester_1) (`Semester_1/javascript_for_backend(sem_01)/sem_01/`)

**How to do it**

1. Open the lesson folders in both repos and keep them side by side with the code.
2. Go through every file: `index.html`, `login.html`, `css/*.css`, `js/**/*.js`, and `engine/*.js`. For each tag, attribute, CSS property or selector, and JavaScript method or syntax, find the lesson that teaches it.
3. Record the result in a new file, `docs/course-audit.md`, as a table with the columns: *feature · file:line · lesson link, or "not taught"*.
4. For every "not taught" feature, replace it with something a lesson teaches, or remove it. Re-run all the tests in [Stage 1: run the terminal demo](#stage-1-run-the-terminal-demo) and check every role in the browser at 1280px and 390px.
5. Add each lesson you relied on to [Relevant course references](#relevant-course-references).

**Features to check first.** A code scan flagged these as possibly not taught:

| Feature | Where | Taught alternative if no lesson covers it |
|---|---|---|
| CSS custom properties `var(--…)` | `css/styles.css` (~137 uses), `css/features.css` | Write the palette hex values directly, as Stage 0 did |
| `clamp()` | `css/styles.css` | Fixed sizes plus a `@media` query |
| `:focus-visible` | `css/*.css` | `:focus` |
| CSS Grid (`grid-template-*`) | `css/*.css` | Already referenced (lesson 33). Confirm the exact properties used are in it, or use Flexbox |
| `<details>` / `<summary>` disclosures | `index.html` | A plain section, or a button that toggles a class (taught in the DOM event lessons) |
| ARIA tabs (`role="tab"`, `aria-selected`) and arrow-key `keydown` handling | `index.html`, `js/operations.js` | Plain buttons that show or hide sections with `classList` |
| `role="progressbar"` | `index.html` | A styled `div` with a text value |
| `Array.forEach` | `js/operations.js` (2) | A `for` loop |
| `Number.toFixed` | `js/operations.js` (4) | Only if taught. Otherwise round with `Math.round(x * 10) / 10` |

Already fine: no arrow functions, `let`/`const`, template literals, timers, `Date`, browser storage, classes, modules, or libraries.

**Done when:** `docs/course-audit.md` lists every feature with a lesson link, nothing is marked "not taught", and all tests and browser checks pass.

### 1. Next: re-check the strategy story in Rush hour

In Rush hour, RunwayIQ schedules all 17 flights with no diversions, but FIFO clears the runway about 30 minutes sooner after diverting 4 flights. Decide which trade-off the demo should present. If the wait times are unacceptable, look at `CONFIG.PRIORITY_WEIGHTS` in `engine/config.js` with a test per change in `tests/board-state.test.js`. Don't tune the weights only to win the comparison.

### 2. Runway closures (planned and emergency)

The permissions already exist in `js/auth/roles.js`: `plannedClose`, `emergencyClose`, and `reopen`. Nothing uses them yet.

1. In `engine/scheduler.js`, accept a list of closure windows `{ startSec, endSec, reason }` in the options and skip any slot that overlaps one.
2. Add a `closures` array to the board state in `engine/board-state.js` so the runway card can show "Closed until 14:35".
3. Add an Admin form in `index.html` / `js/operations.js`: closure start, duration, and reason, plus a Reopen button. Gate it with `RunwayIQ.canRole(role, "plannedClose")` and record each change in the audit log.
4. Emergency close starts now with an open-ended window. Reopen ends it at the current simulated time.
5. Add tests in `tests/` covering a slot pushed past a closure and landings that turn MIN FUEL because of a closure.

**Done when:** closing the runway for 15 minutes pushes every slot back, fuel alerts update, and reopening restores the sequence.

### 3. Runway direction change (09 ↔ 27)

The `setRunwayDirection` permission exists but is not used.

1. Add `RunwayIQ.BOARD_RUNWAY_DIRECTION` (`"09"` or `"27"`) and show it on the runway card.
2. A direction change blocks the runway for a configurable changeover time (add it to `engine/config.js`). Model this as a short closure, reusing item 2.
3. Admin-only toggle with a reason, recorded in the audit log.

### 4. Controller override and cancel

The `override` and `cancel` permissions exist but are not used.

1. **Override:** let Admin move a flight up or down one position. Store it as an explicit manual order constraint passed to the scheduler, not by editing scores, so "Why this slot?" can say "Placed here by Admin override: reason".
2. **Cancel:** remove a departure from the queue (with a reason) and audit it.
3. Add tests showing that an override is preserved after the schedule is recalculated.

### 5. Export the session

The `export` permission exists but is not used.

1. Admin button: "Download session report".
2. Build a plain-text or CSV string from the audit log, the current schedule, and the strategy comparison.
3. Offer it through a `data:` link (`<a download>`). This doesn't need browser storage.

### 6. Update the demo script

`docs/demo-script.md` is still the Stage 0 skeleton. Rewrite it as a 5-minute walkthrough:

1. Observer view: board, runway timeline, alerts.
2. Pilot view: own flight tiles, declare MEDICAL, then switch to ATCO and see it jump the queue.
3. ATCO: click a card → "Why this slot?".
4. Admin: **Fuel emergency (BA118)** scenario, step +1 min a few times, show MAYDAY FUEL and the strategy comparison.
5. Close on the audit log.

### 7. Browser regression checks

The engine has Node tests, but the UI has none.

1. Add `tests/ui-checklist.md`: a manual checklist covering each role at 1280px and 390px, every form, every scenario, keyboard-only use, and no console errors.
2. Run it by hand before each commit. Automated browser tools such as Playwright are outside the course-only rule, so don't add them.

### 8. Accessibility pass

Run a WCAG 2.1 AA check covering:

- Colour contrast for amber and red chips on navy.
- Focus order through the tabs and cards.
- Screen-reader announcements for the toast and alerts.
- `prefers-reduced-motion`.

Fix any issues in `css/styles.css`.

### 9. Publish

1. Push to [github.com/paldedania/runwayiq](https://github.com/paldedania/runwayiq) (`git push origin master:main`), then enable **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root). The site will be at `https://paldedania.github.io/runwayiq/`.
2. The site is fully static, so `index.html` works as-is.

### Not planned (by design)

These are listed under "What is intentionally not included" below. Change `docs/decisions.md` first if the course scope changes:

- Automatic clock.
- Live flight data.
- Real authentication.
- Browser storage.
- Frameworks.

## How to open

1. Open the project folder: `/home/pal/Workspace/hack/runwayiq`
2. Open `index.html` in a browser with JavaScript enabled.
3. Choose a role in the **Demo access** panel. The demo uses no passwords.
4. Open `login.html` for the **Demo mode · not secure** explanation and its link back to role selection.

No build step is required.

## Stage 3: try the role demo

On load, the page shows the read-only **Observer** view as Guest. The available demo roles are Observer, Pilot (`pilot.6E442`), ATCO, and Admin. Choose **Pilot** to see only flight `6E442` and its own slot and fuel status. Observers can read current runway alerts. Choose **ATCO** to view the operations board and its flight controls. **Admin** can advance the simulation with manual steps and sees the session audit list. Select **Log out** to return to read-only Observer.

Role and audit data live only for the current page session. Reloading `index.html` resets the view to Guest/Observer and clears the audit list. Audit entries use simulated time; the demo does not create real timestamps. This is a local role demonstration, not secure authentication or an access-control system.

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
```

## What is included

- **Flow Board (`index.html`)**: Responsive arrival queue, runway sequence, departure queue, summary values, role picker, role-specific panels, clock controls, and ATCO/Admin interactions.
- **Demo Sign In (`login.html`)**: Information page labeled **Demo mode · not secure** with a direct link to `index.html#role-picker`. It does not collect credentials.
- **Shared CSS (`css/styles.css`)**: Stage 0 sign-in styling and board-scoped responsive styling for the board and role panels.

## What is intentionally not included

- No live flight feed or operational runway guidance.
- No automatic clock timer, APIs, browser storage, real timestamps, passwords, or real authentication.
- No runway closures.
- No JavaScript dependencies or frameworks.

## File-by-file explanation

- `index.html` - Main Flow Board page. Uses semantic structure (`header`, `nav`, `main`, `section`, `article`, `footer`) with role panels, forms, alerts, and the landing queue, runway sequence, and takeoff queue. Loads the local scripts in order.
- `login.html` - Demo sign-in information page. Links to the role picker; it does not collect credentials.
- `css/styles.css` - Shared stylesheet. Defines the exact RunwayIQ palette, base typography, layout with Flexbox, card/panel styling with rounded corners, and a media query for small screens.
- `css/features.css` - Stage 4 clock, scenario, comparison, alert, and explanation panel styling.
- `README.md` - This file. Explains how to open, file responsibilities, and course references.
- `docs/decisions.md` - Stage 0–4 scope and implementation decisions.
- `docs/demo-script.md` - Simple presentation/demo script skeleton.
- `docs/engine-walkthrough.md` - Stage 1 rule explanation and worked examples.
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
- [11.Sementic_Elements/01.Sementic_Elements.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/11.Sementic_Elements/01.Sementic_Elements.md) - semantic layout elements like `header`, `nav`, `main`, `section`, `article`, `footer`.

CSS lesson references:

- [01.Introduction_to_CSS/01.Introduction_to_CSS.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/01.Introduction_to_CSS/01.Introduction_to_CSS.md) - external CSS and basic syntax.
- [02.CSS_Selectors/01.CSS_Selectors.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/02.CSS_Selectors/01.CSS_Selectors.md) - element/class selectors, including the rounded card example.
- [03.CSS_Comments/01.CSS_Comments.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/03.CSS_Comments/01.CSS_Comments.md) - CSS comments.
- [07.CSS_Margin_Padding/01.CSS_Margin_Padding.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/07.CSS_Margin_Padding/01.CSS_Margin_Padding.md) - spacing.
- [09.CSS_Box_Model/01.CSS_Box_Model.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/09.CSS_Box_Model/01.CSS_Box_Model.md) - box sizing, padding, border, margin.
- [15.CSS_Display/01.CSS_Display.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/15.CSS_Display/01.CSS_Display.md) - block/flex display behavior.
- [22.CSS_Navbar/01.CSS_Navbar.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/22.CSS_Navbar/01.CSS_Navbar.md) - simple navigation bar styling.
- [26.CSS_Media_queries/01.CSS_Media_queries.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/26.CSS_Media_queries/01.CSS_Media_queries.md) - responsive behavior for small screens.
- [32.CSS_Flex/01.CSS_Flex.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/32.CSS_Flex/01.CSS_Flex.md) - flex layout for the header and board cards.
- [33.CSS_Grid/01.CSS_Grid.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/33.CSS_Grid/01.CSS_Grid.md) - grid layout for the board and summary cards.

Stage 3 DOM lesson references:

- [01.introduction_to_DOM.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/01.Introduction_to%20DOM/01.introduction_to_DOM.md) - finding and updating page elements.
- [01.Event_Listeners.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/02.Event_Listeners/01.Event_Listeners.md) - responding to role and logout buttons.
- [01.Create_Elements.md](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/03.Create_Element/01.Create_Elements.md) - adding audit entries to the page.

Stage 1 JavaScript reference scope (lessons 00-07 only):

- [00.Introduction_to_JavaScript.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/00.Introduction_to_JavaScript/Introduction_to_JavaScript.md)
- [01.Variables_And_Data_Types.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/01.Variables_And_Data_Types/Variables_And_Data_Types.md)
- [05.functions_and_scope/01.functions.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/05.functions_and_scope/01.functions.md)

Stages 1–4 use plain JavaScript constructs from lessons 00–07 and classic script tags. The role demo keeps state in memory; it does not use browser storage, date APIs, external APIs, or modules.
