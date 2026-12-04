# RunwayIQ - Stage 3

RunwayIQ is a course project built with HTML, CSS, and plain JavaScript. Stage 0 established the Flow Board and demo sign-in; Stage 1 added a deterministic scheduling engine; Stage 2 presented it as a responsive operations board; Stage 3 adds temporary demo roles and role-limited views. All flight data is synthetic. There is no live feed, password authentication, browser storage, or build tooling.

## How to open

1. Open the project folder: `/home/pal/Workspace/hack/runwayiq`
2. Open `index.html` in a browser with JavaScript enabled.
3. Choose a role in the **Demo access** panel. The demo uses no passwords.
4. Open `login.html` for the **Demo mode · not secure** explanation and its link back to role selection.

No build step is required.

## Stage 3: try the role demo

On load, the page shows the read-only **Observer** view as Guest. Choose **Pilot** to see only flight `6E442` and its own slot and fuel status. Choose **ATCO** to view the operations board. **Supervisor** and **Admin** can each advance the simulation by selecting **+ 1 sim second**; the clock does not run on a timer. **Admin** also sees the session audit list. Select **Log out** to return to read-only Observer.

Role and audit data live only for the current page session. Reloading `index.html` resets the view to Guest/Observer and clears the audit list. Audit entries use simulated time; the demo does not create real timestamps. This is a local role demonstration, not secure authentication or an access-control system.

## Stage 2: use the Flow Board

The responsive board shows a deterministic synthetic snapshot: landing and takeoff queues, current and next runway slots, and queue summary values. The simulation clock advances only through the role-gated manual button.

## Stage 1: run the terminal demo

From the project root, run this command with Node installed:

```sh
cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/stage1-demo.js | node
```

The demo prints the baseline schedule, fuel evaluations at 14:00, and a comparison of the ordinary baseline under the three strategies. It uses a fixed fixture, so rerunning it produces the same demo inputs. The engine also includes seeded traffic generation. The `tests/` folder contains separate test scripts; this README does not report test results.

## What is included

- **Flow Board (`index.html`)**: Responsive arrival queue, runway sequence, departure queue, summary values, role picker, current role, and role-specific views.
- **Demo Sign In (`login.html`)**: Information page labeled **Demo mode · not secure** with a direct link to `index.html#role-picker`. It does not collect credentials.
- **Shared CSS (`css/styles.css`)**: Stage 0 sign-in styling and board-scoped responsive styling for the board and role panels.

## What is intentionally not included

- No live flight feed or operational runway guidance.
- No automatic clock timer, APIs, browser storage, real timestamps, passwords, or real authentication.
- No JavaScript dependencies or frameworks.

## File-by-file explanation

- `index.html` - Main Flow Board page. Uses semantic structure (`header`, `nav`, `main`, `section`, `article`, `footer`) with a role picker, role panels, and the landing queue, runway sequence, and takeoff queue. Loads the local scripts in order.
- `login.html` - Demo sign-in information page. Links to the role picker; it does not collect credentials.
- `css/styles.css` - Shared stylesheet. Defines the exact RunwayIQ palette, base typography, layout with Flexbox, card/panel styling with rounded corners, and a media query for small screens.
- `README.md` - This file. Explains how to open, file responsibilities, and course references.
- `docs/decisions.md` - Stage 0–3 scope and implementation decisions.
- `docs/demo-script.md` - Simple presentation/demo script skeleton.
- `docs/engine-walkthrough.md` - Stage 1 rule explanation and worked examples.
- `engine/` - Stage 1 plain JavaScript configuration, scheduling, fuel, priority, traffic, and baseline files.
- `engine/board-state.js` and `js/app.js` - Stage 2 snapshot and Stage 3 browser board behavior.
- `js/auth/roles.js`, `js/auth/session.js`, and `js/data/store.js` - Demo roles, page-session state, and in-memory audit entries.
- `tests/stage1-demo.js` - Terminal presentation demo; `tests/stage1.test.js` and `tests/edge-cases.js` are separate test scripts.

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

HTML/CSS course references (Stages 0–3):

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

Stages 1–3 use plain JavaScript constructs from lessons 00–07 and classic script tags. The role demo keeps state in memory; it does not use browser storage, date APIs, external APIs, or modules.
