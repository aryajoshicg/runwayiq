# RunwayIQ - Stage 0 and Stage 1

Stage 0 is a lean, static Flow Board and demo sign-in shell. Stage 1 adds a deterministic runway scheduling engine that runs in Node from the terminal. Both stages use only constructs from the listed course lessons; there are no frameworks, dependencies, or build tools.

## How to open

1. Open the project folder: `/home/pal/Workspace/hack/runwayiq`
2. Open `index.html` in a web browser to view the Flow Board.
3. Open `login.html` in a web browser to view the demo sign-in page.
4. You can also click **Sign In** / **Flow Board** links in the header to move between pages.

No build step is required.

## Stage 1: run the terminal demo

From the project root, run this command with Node installed:

```sh
cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/stage1-demo.js | node
```

The demo prints the baseline schedule, fuel evaluations at 14:00, and a comparison of the ordinary baseline under the three strategies. It uses a fixed fixture, so rerunning it produces the same demo inputs. The engine also includes seeded traffic generation. The `tests/` folder contains separate test scripts; this README does not report test results.

## What is included

- **Flow Board (`index.html`)**: Header/navigation, intro, three empty board shells (Landing, Runway 09/27, Departure), and an empty Analysis Panel shell.
- **Demo Sign In (`login.html`)**: Static demo page labeled **Demo mode · not secure**, with a short explanation and a working **Back to Flow Board** link. It does not collect credentials.
- **Shared CSS (`css/styles.css`)**: Responsive layout, palette, spacing, borders, rounded card/panel corners, and panel styling.

## What is intentionally not included

- No decorative numbers, fake flight data, or simulated operations.
- No future-stage behavior, APIs, persistence, or real authentication.
- No JavaScript dependencies or frameworks.

## File-by-file explanation

- `index.html` - Main Flow Board page. Uses semantic structure (`header`, `nav`, `main`, `section`, `article`, `footer`) and contains empty shells for Landing, Runway 09/27, Departure, and Analysis Panel, in that order.
- `login.html` - Demo sign-in page. Shows the demo-mode label and explanation, with a plain link back to the Flow Board. It does not collect credentials.
- `css/styles.css` - Shared stylesheet. Defines the exact RunwayIQ palette, base typography, layout with Flexbox, card/panel styling with rounded corners, and a media query for small screens.
- `README.md` - This file. Explains how to open, file responsibilities, and course references.
- `docs/decisions.md` - Short Stage 0 decisions and scope notes.
- `docs/demo-script.md` - Simple presentation/demo script skeleton.
- `docs/engine-walkthrough.md` - Stage 1 rule explanation and worked examples.
- `engine/` - Stage 1 plain JavaScript configuration, scheduling, fuel, priority, traffic, and baseline files.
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

Stage 0 HTML/CSS lesson references:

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

Stage 1 JavaScript reference scope (lessons 00-07 only):

- [00.Introduction_to_JavaScript.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/00.Introduction_to_JavaScript/Introduction_to_JavaScript.md)
- [01.Variables_And_Data_Types.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/01.Variables_And_Data_Types/Variables_And_Data_Types.md)
- [05.functions_and_scope/01.functions.md](https://github.com/codinggita/CGxSU_Semester_1/blob/main/Semester_1/javascript_for_backend%28sem_01%29/sem_01/05.functions_and_scope/01.functions.md)

Stage 0 remains static; Stage 1 JavaScript is limited to the listed lessons 00-07. The Stage 1 engine uses plain scripts loaded in command-line order rather than modules or external APIs.
