# Stage 0 Decisions

## Scope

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
- Checked JS lessons 00-07; avoided JS because the required Stage 0 behavior can be handled by static HTML/CSS and a plain page link.
