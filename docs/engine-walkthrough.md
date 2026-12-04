# RunwayIQ Stage 1: presentation walkthrough

RunwayIQ Stage 1 is a deterministic queue model for comparing runway scheduling policies. It creates non-overlapping slots, applies wake gaps, projects fuel against reserve, and reports priority and alerts. It is a course project, not operational air-traffic-control software.

## Run the demo

From the project root, with Node installed, run:

```sh
cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/stage1-demo.js | node
```

The terminal output presents the baseline schedule, selected fuel evaluations at 14:00, and a strategy comparison. The baseline fixture is fixed, so the same inputs are repeatable. Seeded traffic generation is available as a separate engine function. The tests are separate scripts and are not part of this presentation command.

## Explain the worked slot

The engine represents times as seconds from midnight. Its simulated time is 14:00:00. `LH760` is already occupying a Heavy landing slot from **13:52:48 to 14:00:48**; the engine leaves that current slot as supplied. New slot start values are rounded up to the next whole minute before they are stored.

| Flight | Rule | Slot |
| --- | --- | --- |
| `LH760` | Existing slot retained | 13:52:48–14:00:48 |
| `AI203` Heavy landing | After the current slot ends, Heavy-to-Heavy gap is 0; rounded start is 14:01; landing duration is 8 minutes | 14:01–14:09 |
| `6E442` Medium landing | Heavy-to-Medium gap is 2 minutes; 7-minute landing | 14:11–14:18 |

At 14:00:00, the current slot has **48 seconds** remaining. Durations vary by operation and wake class; the configuration holds those values and the wake-gap table.

## Explain fuel and priority

Reserve is **45 minutes for Light** and **30 minutes for Medium, Heavy, and Super**. Fuel decreases by elapsed time since the request. The engine checks projected fuel at the actual slot start. A landing below reserve is diverted only when its alternate remains reachable with reserve; when diversion is not possible, it remains an emergency case and is scheduled in an available slot as MAYDAY FUEL. Takeoffs do not divert in this model. In the fuel snapshot, `6E442` has 65 minutes at 14:00 (**OK**) and a projected 54 minutes at its scheduled 14:11 start (**WATCH**).

The separate `BA118` case has 30 minutes of fuel and a 15-minute alternate flight. It is a Medium aircraft with a 30-minute reserve, so it cannot reach the alternate and retain reserve. It is labeled **MAYDAY FUEL** and scheduled as an emergency case. At exactly reserve, the fuel label is **MIN FUEL**; below reserve it is **MAYDAY FUEL** (including a Light aircraft at 44 minutes).

Priority tiers, from highest to lower, are **MAYDAY**, **MEDICAL**, **MAYDAY FUEL**, **over-wait takeoff** (waiting more than 20 minutes), then **normal**. These tiers take precedence under all strategies, so an ordinary flight cannot be ranked ahead of a higher emergency tier. `FCFS` orders within a tier by request time; `LANDINGS_FIRST` prefers ordinary landings within the normal tier; `RUNWAYIQ` ranks by tier and then its deterministic score, with request time and flight ID as tie-breakers.

## Explain what is deterministic

The baseline is a synthetic fixture. Its aircraft, request times, fuel amounts, and alternate times are scenario inputs chosen for the demonstration, not live or measured flight data. Seeded traffic generation returns repeatable inputs for the same seed and options; it does not read the wall clock or call `Math.random`.

## Explain the implementation

The engine consists of plain JavaScript files that add functions and configuration to a shared `RunwayIQ` object. The terminal command concatenates them in dependency order, so there are no modules, TypeScript, libraries, or build tools. The implementation uses variables, arithmetic, conditionals, loops, functions, arrays, objects, and error handling from the permitted JavaScript lessons 00–07. See the course links in the project README.

## Model limits

Slots are coarse blocks of 5–10 minutes, including assumed taxi time; wake gaps are fixed at 0, 2, or 3 minutes. The model does not represent weather, aircraft performance, radar, runway exits, or real airline fuel policy. It is intended to illustrate scheduling trade-offs, not to guide real operations.
