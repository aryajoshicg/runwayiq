# RunwayIQ 5-Minute Walkthrough Script

This demo uses synthetic simulation data in memory only. Reloading `index.html` resets the session to Guest (Observer).

## 1. Observer view (0:00 – 1:00)

- Open `index.html`.
- Point out the top bar (**Guest / Observer · read-only**), SIM clock (`14:00:00`), KPI summary row, and three-column board: **Landing queue**, **Runway 09**, and **Takeoff queue**.
- Show `LH760` occupying the active slot (`13:52:48–14:00:48`) with 48 seconds remaining, and the upcoming timeline below it.
- Point out the **Runway alerts** panel at the bottom for Observer (`6E442 · WATCH at slot`, `AI203 · MIN FUEL`).

## 2. Pilot view & emergency jump (1:00 – 2:00)

- Click **Switch role** → **Pilot (Flight 6E442)**.
- Show that the general board is hidden and the Pilot sees only `6E442`: booked slot (`14:11–14:18`), time to slot (`11m 00s`), fuel now (`65m 00s OK`), and projected fuel at slot (`54m 00s WATCH`).
- Under **Declare an emergency**, select `MEDICAL`, enter `"Passenger medical emergency"`, and click **Send declaration**.
- Click **Switch role** → **ATCO (Flight controls)**. Show that `6E442` jumped ahead of `AI203` to `14:03–14:10` and a critical `MEDICAL` alert appeared.

## 3. ATCO: "Why this slot?" & alert triage (2:00 – 3:00)

- Click any queued flight card (for example `AI203` or `UK811`) to jump straight to the **Why** tab.
- Walk through the priority tier label, score component bars (Waiting time, Fuel urgency, Landing preference, Holding cost, Slot duration, Wake separation), and the plain-language comparison sentence against its neighbour.
- Switch to the **Alerts** tab and click **Acknowledge** on the `MEDICAL` alert for `6E442`; note how the active alert KPI drops while the alert stays visible as Acknowledged.

## 4. Admin: Fuel emergency, Rush hour, & Runway controls (3:00 – 4:30)

- Click **Switch role** → **Admin (Simulation controls)**.
- Open the **Scenarios** tab and click **Fuel emergency (BA118)**.
  - Click **Step +1 min** a few times in the header clock controls to watch `BA118` drop below reserve into **MAYDAY FUEL** (`Alternate cannot be reached with reserve`) while routine flights stay scheduled.
  - Open the **Compare** tab to show how RunwayIQ protects `AI203` at reserve compared with FIFO and Landings first, with honest metrics and the generated verdict.
- Load **Rush hour** and revisit **Compare**: point out that RunwayIQ schedules all 17 flights with **0 diversions**, whereas FIFO clears sooner only by diverting 4 flights.
- Open the **Runway** tab:
  - Schedule a 15-minute planned closure or switch runway direction (`09` → `27`, 3-minute changeover) and show the board slots shifting and fuel alerts updating.
  - Test **Action → Admin sequence override** (Move up/down +1 slot) and click the moved flight to show `"Placed here by Admin override"` in **Why this slot?**.

## 5. Session audit & report export (4:30 – 5:00)

- Scroll to **Session audit** (Admin view) to show every role switch, emergency declaration, clock step (collapsed into clean ranges), scenario load, closure, and override recorded in simulated time.
- Click **Download session report** to export `runwayiq-session-report.txt` directly from memory.
