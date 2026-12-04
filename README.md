# ✈️ RunwayIQ

**One runway. Many flights. Who goes next, and why?**

RunwayIQ is a runway sequencing simulator. It orders arrivals and departures on a single shared runway, keeps low-fuel flights safe, and explains every decision in plain language.

### 🔗 [Open the live demo →](https://runwayiq-xi.vercel.app/index.html#role-picker)

> All flight data is synthetic. This is a course project, not an operational tool.

---

## What it does

- **Sequences fairly and safely.** It respects wake-turbulence gaps and slot lengths, and never pushes an emergency or low-fuel landing below reserve for routine traffic.
- **Explains every slot.** Click any flight to see *Why this slot?*: its priority tier, a score breakdown, and a sentence comparing it with its neighbour.
- **Warns before fuel becomes critical.** It shows current and projected fuel and raises alerts in stages: **WATCH → MIN FUEL → MAYDAY FUEL**.
- **Runs live.** Press Start and watch flights join, move up, land and take off in simulated time.
- **Shows each role what it needs.** Pilots see only their own flight, controllers act on the queue, and admins control the whole simulation.

## Try it

Open the [live demo](https://runwayiq-xi.vercel.app/index.html#role-picker) and pick a role. The username and password fill in for you.

| Role | Login | What you can do |
|---|---|---|
| **Pilot** | `pilot.<FLIGHT>` / `pilot` (e.g. `pilot.6E442`) | See your own slot and fuel status, declare MAYDAY or MEDICAL |
| **ATCO** | `atco` / `atco` | Add flights, declare emergencies, request go-arounds, acknowledge alerts, read *Why this slot?* |
| **Admin** | `admin` / `admin` | Everything ATCO can do, plus run the clock, close the runway, switch direction (`09` ↔ `27`), override the sequence, divert flights and export a session report |

There is also an `observer` / `observer` account that can view the board without acting on it.

> Demo passwords are public and live in `js/auth/roles.js`. This is not real authentication.

### Things to try

1. **Watch it run.** Sign in as Admin, open the **Queue** view and press **Start**. Turn on auto traffic or add random flights and see how the order changes.
2. **Trigger a fuel emergency.** As ATCO, add `BA118` as a **Medium** landing with **30** min fuel and **15** min to alternate. As time advances, it becomes MAYDAY FUEL and moves ahead of routine traffic.
3. **Close the runway.** As Admin, open the **Runway** tab, add a closure and watch the schedule replan around it.
4. **Ask why.** Click any queued flight and read its explanation.

## Board views

| View | Shows |
|---|---|
| **Flow Board** | Landing queue, runway sequence and takeoff queue |
| **Queue** | Live simulation: clock, speed (1x / 5x / 20x), the flight on the runway and the movement log |
| **Alerts** | Fuel and runway alerts, sorted by severity |
| **Analytics** | Queue mix, aircraft sizes, projected waits and fuel margins |
| **Emergency watch** | Flights under MAYDAY, MEDICAL or fuel alerts |
| **Radar** | Approach radar with the selected flight and aircraft on the ground |

## Run it locally

No install and no build step. Clone the repo and open `index.html` in a browser.

```sh
git clone https://github.com/paldedania/runwayiq.git
cd runwayiq
xdg-open index.html   # or just double-click it
```

### Run the tests

The engine tests run in Node by joining the scripts they need:

```sh
cat engine/{config,utils,fuel,priority,scheduler,comparator,traffic,baseline}.js tests/{assert,stage1.test}.js | node
cat engine/{config,utils,fuel,priority,scheduler}.js tests/edge-cases.js | node
cat engine/{config,utils,fuel,priority,scheduler,comparator,baseline,board-state}.js tests/{assert,board-state.test}.js | node
cat engine/{config,utils}.js js/data/store.js tests/{assert,audit.test}.js | node
cat engine/{config,utils,traffic}.js js/auth/roles.js tests/{assert,stage6.test}.js | node
```

A manual browser checklist is in [`tests/ui-checklist.md`](tests/ui-checklist.md).

## Project structure

```
runwayiq/
├── index.html            Sign-in screen and the Flow Board
├── login.html            About the demo sign-in
├── css/                  styles, features, insights and views stylesheets
├── engine/               Scheduling engine (plain JavaScript)
│   ├── scheduler.js      Builds the runway sequence
│   ├── priority.js       Scores and tiers each flight
│   ├── fuel.js           Fuel reserve and alert rules
│   ├── board-state.js    Board snapshot, closures and direction
│   ├── traffic.js        Seeded random traffic
│   └── ...               config, utils, comparator, baseline
├── js/
│   ├── app.js            Board rendering and startup
│   ├── operations.js     Forms, actions, alerts and clock controls
│   ├── simulator.js      Live queue simulation
│   ├── views.js          Queue, Alerts, Analytics and Radar views
│   ├── auth/             Demo roles and session
│   └── data/store.js     In-memory audit log
├── docs/                 Decisions, engine walkthrough, demo script, course audit
└── tests/                Engine tests and UI checklist
```

## Tech and scope

- Plain **HTML, CSS and JavaScript**, loaded with classic `<script>` tags.
- No frameworks, libraries, build tools, APIs or browser storage. State lives in memory and resets on reload.
- Everything is a deterministic simulation: the same inputs and seed always give the same schedule.
- Code uses only what the course repositories teach. See [`docs/course-audit.md`](docs/course-audit.md) and [`docs/decisions.md`](docs/decisions.md).

### Colour palette

| Navy | Surface | Line | Accent | OK | Warn | Danger | Text | Muted |
|---|---|---|---|---|---|---|---|---|
| `#0B1220` | `#151F32` | `#26364D` | `#38BDF8` | `#22C55E` | `#F59E0B` | `#EF4444` | `#F1F5F9` | `#94A3B8` |

## Further reading

- [`docs/engine-walkthrough.md`](docs/engine-walkthrough.md): how the scheduling rules work, with examples
- [`docs/demo-script.md`](docs/demo-script.md): a 5-minute walkthrough across every role
- [`docs/decisions.md`](docs/decisions.md): scope and design decisions

<details>
<summary><strong>Course references</strong></summary>

**HTML** ([CGXSwarrnim](https://github.com/codinggita/CGXSwarrnim))

- [Introduction to HTML and CSS](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/01.Introduction_To_HTML_And_CSS/01.Introduction_To_HTML_And_CSS.md)
- [Linking](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/05.Linking/01.Linking.md)
- [Table](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/06.Table)
- [List](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/07.List)
- [Semantic elements](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/11.Sementic_Elements/01.Sementic_Elements.md)
- [Entities and symbols](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/HTML/12.Entities_And_Symbols/01.Entities_And_Symbols.md)
- [Form](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/HTML/13.Form)

**CSS**

- [Introduction to CSS](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/01.Introduction_to_CSS/01.Introduction_to_CSS.md)
- [Selectors](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/02.CSS_Selectors/01.CSS_Selectors.md)
- [Comments](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/03.CSS_Comments/01.CSS_Comments.md)
- [Margin and padding](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/07.CSS_Margin_Padding/01.CSS_Margin_Padding.md)
- [Box model](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/09.CSS_Box_Model/01.CSS_Box_Model.md)
- [Display](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/15.CSS_Display/01.CSS_Display.md)
- [Positions](https://github.com/codinggita/CGXSwarrnim/tree/main/Semester-1/HTML_CSS_JS/CSS/17.CSS_Positions)
- [Pseudo-classes](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/19.CSS_Pseudo_Class/01.CSS_pseudo_Class.md)
- [Navbar](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/22.CSS_Navbar/01.CSS_Navbar.md)
- [Media queries](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/26.CSS_Media_queries/01.CSS_Media_queries.md)
- [Flexbox](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/32.CSS_Flex/01.CSS_Flex.md)
- [Grid](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/33.CSS_Grid/01.CSS_Grid.md)
- [Variables](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/36.CSS_Variables/01.CSS_Variables.md)
- [Clip path](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/CSS/37.CSS_Clip_Path/01.CSS_Clip_Path.md)

**JavaScript DOM**

- [Introduction to the DOM](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/01.Introduction_to%20DOM/01.introduction_to_DOM.md)
- [Event listeners](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/02.Event_Listeners/01.Event_Listeners.md)
- [Creating elements](https://github.com/codinggita/CGXSwarrnim/blob/main/Semester-1/HTML_CSS_JS/Javascript_DOM/03.Create_Element/01.Create_Elements.md)

**JavaScript, lessons 00–07** ([CGxSU_Semester_1](https://github.com/codinggita/CGxSU_Semester_1))

- [00 Introduction](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/00.Introduction_to_JavaScript/Introduction_to_JavaScript.md)
- [01 Variables and data types](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/01.Variables_And_Data_Types/Variables_And_Data_Types.md)
- [02 Operators](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/02.Operators/Operators.md)
- [03 Conditionals](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/03.Control_Structures_Conditionals/JS_Conditional_Statements.md)
- [04 Loops](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/04.Control_Structures_Loop/Control_Structures_Loop.md)
- [05 Functions and scope](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/05.functions_and_scope/01.functions.md)
- [06 Array methods](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/06.array_and_objects/02.array_methods.md)
- [07 Error handling and debugging](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/07.error_handling_and_debugging/01.%20Error_Handling_%26_Debugging.md)

</details>
