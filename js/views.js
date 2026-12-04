/*
 * Stage 7 board views: Queue, Alerts, Analytics, Emergency watch, Radar, and
 * the runway strip picture. Everything is drawn from the current board state,
 * so the views update after every action and every Play tick.
 * Load this classic script after operations.js and before app.js.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.ACTIVE_VIEW = "view-board";
RunwayIQ.LAST_BOARD_STATE = null;
RunwayIQ.RADAR_SELECTED = null;
RunwayIQ.QUEUE_SELECTED = null;
RunwayIQ.VIEW_IDS = ["view-board", "view-queue", "view-alerts", "view-analytics", "view-emergency", "view-radar"];

RunwayIQ.canSeeView = function canSeeView(viewId, role) {
  if (viewId === "view-emergency") return RunwayIQ.canRole(role, "viewOperations");
  return RunwayIQ.canRole(role, "viewBoard");
};

RunwayIQ.getViewRole = function getViewRole() {
  var session = RunwayIQ.getDemoSession();
  return session === null ? "Observer" : session.role;
};

RunwayIQ.showView = function showView(viewId) {
  var buttons = document.querySelectorAll("#view-nav .view-button");
  var selected;
  var i;
  if (!RunwayIQ.canSeeView(viewId, RunwayIQ.getViewRole())) viewId = "view-board";
  RunwayIQ.ACTIVE_VIEW = viewId;
  for (i = 0; i < RunwayIQ.VIEW_IDS.length; i++) {
    RunwayIQ.setBoardSectionVisible("#" + RunwayIQ.VIEW_IDS[i], RunwayIQ.VIEW_IDS[i] === viewId);
  }
  for (i = 0; i < buttons.length; i++) {
    selected = buttons[i].getAttribute("data-view") === viewId;
    if (selected) buttons[i].classList.add("is-active");
    else buttons[i].classList.remove("is-active");
    buttons[i].setAttribute("aria-pressed", selected ? "true" : "false");
  }
  RunwayIQ.renderActiveView();
};

RunwayIQ.renderViewNav = function renderViewNav() {
  var role = RunwayIQ.getViewRole();
  RunwayIQ.setBoardSectionVisible("#view-button-emergency", RunwayIQ.canSeeView("view-emergency", role));
  if (!RunwayIQ.canSeeView(RunwayIQ.ACTIVE_VIEW, role)) RunwayIQ.showView("view-board");
  else RunwayIQ.renderActiveView();
};

/* Called by renderBoardState after every board update. */
RunwayIQ.renderViews = function renderViews(state) {
  var alerts;
  var critical = 0;
  var i;
  RunwayIQ.LAST_BOARD_STATE = state;
  RunwayIQ.renderRunwayStrip(state);
  alerts = RunwayIQ.getOperationAlerts(state.simTimeSec, state.alerts);
  for (i = 0; i < alerts.length; i++) {
    if (RunwayIQ.ALERT_SEVERITY[alerts[i].type].rank === 0) critical += 1;
  }
  RunwayIQ.setBoardValue("#view-count-queue", "" + state.queueCount);
  RunwayIQ.setBoardValue("#view-count-alerts", "" + alerts.length);
  RunwayIQ.setBoardValue("#view-count-emergency", critical > 0 ? "" + critical : "");
  if (typeof RunwayIQ.trackSimulationEvents === "function") RunwayIQ.trackSimulationEvents(state);
  RunwayIQ.renderActiveView();
};

RunwayIQ.renderActiveView = function renderActiveView() {
  var state = RunwayIQ.LAST_BOARD_STATE;
  if (state === null) return;
  if (RunwayIQ.ACTIVE_VIEW === "view-queue") RunwayIQ.renderQueueView(state);
  else if (RunwayIQ.ACTIVE_VIEW === "view-alerts") RunwayIQ.renderAlertsView(state);
  else if (RunwayIQ.ACTIVE_VIEW === "view-analytics") RunwayIQ.renderAnalyticsView(state);
  else if (RunwayIQ.ACTIVE_VIEW === "view-emergency") RunwayIQ.renderEmergencyView(state);
  else if (RunwayIQ.ACTIVE_VIEW === "view-radar") RunwayIQ.renderRadarView(state);
};

/* ---------- shared helpers ---------- */

RunwayIQ.getFlightStatusText = function getFlightStatusText(flight) {
  var status = flight.badgeText || flight.statusText;
  if (status === "OVERWAIT TAKEOFF") return "Overdue";
  return status;
};

RunwayIQ.isEmergencyFlight = function isEmergencyFlight(flight) {
  return flight.tier === "MAYDAY" || flight.tier === "MEDICAL" || flight.tier === "MAYDAY_FUEL" ||
    flight.badgeText === "MAYDAY FUEL";
};

RunwayIQ.isFuelRiskFlight = function isFuelRiskFlight(flight) {
  var status = flight.badgeText;
  return status === "WATCH" || status === "MIN FUEL" || status === "MAYDAY FUEL";
};

RunwayIQ.getQueuedBoardFlights = function getQueuedBoardFlights(state) {
  return state.arrivals.concat(state.departures).sort(function (first, second) {
    return first.rank - second.rank;
  });
};

RunwayIQ.formatSignedDuration = function formatSignedDuration(minutes) {
  if (minutes < 0) return "−" + RunwayIQ.formatBoardDuration(-minutes);
  return "+" + RunwayIQ.formatBoardDuration(minutes);
};

RunwayIQ.makeTableCell = function makeTableCell(text, className) {
  var cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
};

RunwayIQ.makeStatusCell = function makeStatusCell(status) {
  var cell = document.createElement("td");
  cell.appendChild(RunwayIQ.makeBoardLabel("status-chip " + RunwayIQ.getBoardStatusClass(status), status));
  return cell;
};

/* Flight ID cell: a button that opens the flight's details on the Queue screen. */
RunwayIQ.makeFlightCell = function makeFlightCell(flightId) {
  var cell = document.createElement("td");
  var button = document.createElement("button");
  button.type = "button";
  button.className = "table-flight-button flight-code";
  button.textContent = flightId;
  button.title = "Show flight details";
  button.setAttribute("data-flight-id", flightId);
  cell.appendChild(button);
  return cell;
};

RunwayIQ.getFocusedFlightId = function getFocusedFlightId(container) {
  if (container === null || !container.contains(document.activeElement)) return null;
  return document.activeElement.getAttribute("data-flight-id");
};

RunwayIQ.restoreFlightFocus = function restoreFlightFocus(container, flightId) {
  var buttons;
  var i;
  if (flightId === null) return;
  buttons = container.querySelectorAll("[data-flight-id]");
  for (i = 0; i < buttons.length; i++) {
    if (buttons[i].getAttribute("data-flight-id") === flightId) {
      buttons[i].focus();
      return;
    }
  }
};

RunwayIQ.addEmptyRow = function addEmptyRow(body, columns, text) {
  var row = document.createElement("tr");
  var cell = RunwayIQ.makeTableCell(text, "empty-state");
  cell.setAttribute("colspan", "" + columns);
  row.appendChild(cell);
  body.appendChild(row);
};

/* ---------- runway strip ---------- */

RunwayIQ.renderRunwayStrip = function renderRunwayStrip(state) {
  var strip = document.querySelector("#runway-strip");
  var plane = document.querySelector("#runway-plane");
  var direction = state.runwayDirection || "09";
  var active = state.activeSlot;
  var next = state.nextSlot;
  var caption;
  var progress;
  if (strip === null) return;
  RunwayIQ.setBoardValue("#runway-end-start", direction);
  RunwayIQ.setBoardValue("#runway-end-finish", direction === "09" ? "27" : "09");
  if (state.activeClosure !== null) strip.classList.add("is-closed");
  else strip.classList.remove("is-closed");

  if (active !== null && state.activeClosure === null) {
    progress = (state.simTimeSec - active.startSec) / (active.endSec - active.startSec);
    if (progress < 0) progress = 0;
    if (progress > 1) progress = 1;
    plane.style.left = (8 + progress * 80) + "%";
    plane.className = "runway-plane " + (active.operation === "LAND" ? "plane-land" : "plane-takeoff");
    caption = active.id + (active.operation === "LAND" ? " landing" : " taking off") + " · " +
      RunwayIQ.formatBoardCountdown(state.runwayCountdownSec) + " left";
  } else {
    plane.className = "runway-plane is-hidden";
    caption = state.activeClosure !== null ? "Runway closed" : "Runway clear";
  }
  if (next !== null) {
    caption += " · Next: " + next.id + " " + (next.operation === "LAND" ? "landing" : "takeoff") + " at " + next.startText;
  }
  RunwayIQ.setBoardValue("#runway-strip-caption", caption);
};

/* ---------- Queue view ---------- */

RunwayIQ.filterQueueFlights = function filterQueueFlights(flights, search, operation, status, sort) {
  var term = search.trim().toUpperCase();
  var shown = [];
  var flight;
  var i;
  for (i = 0; i < flights.length; i++) {
    flight = flights[i];
    if (term !== "" && flight.id.indexOf(term) < 0) continue;
    if (operation !== "ALL" && flight.operation !== operation) continue;
    if (status === "EMERGENCY" && !RunwayIQ.isEmergencyFlight(flight)) continue;
    if (status === "FUEL" && !RunwayIQ.isFuelRiskFlight(flight)) continue;
    if (status === "READY" && !(flight.badgeText === "OK" || flight.badgeText === "Ready")) continue;
    shown.push(flight);
  }
  shown.sort(function (first, second) {
    var a;
    var b;
    if (sort === "WAIT") return second.waitMin - first.waitMin;
    if (sort === "ID") return first.id < second.id ? -1 : (first.id > second.id ? 1 : 0);
    if (sort === "FUEL") {
      a = typeof first.fuelAtStart === "number" ? first.fuelAtStart - first.reserveMin : 100000;
      b = typeof second.fuelAtStart === "number" ? second.fuelAtStart - second.reserveMin : 100000;
      return a - b;
    }
    return first.rank - second.rank;
  });
  return shown;
};

RunwayIQ.renderQueueView = function renderQueueView(state) {
  var board = document.querySelector(".queue-board");
  var focused = RunwayIQ.getFocusedFlightId(board);
  var all = RunwayIQ.getQueuedBoardFlights(state);
  var flights = RunwayIQ.filterQueueFlights(all,
    document.querySelector("#queue-search").value,
    document.querySelector("#queue-operation").value,
    document.querySelector("#queue-status").value,
    document.querySelector("#queue-sort").value);
  var arrivals = [];
  var departures = [];
  var i;
  for (i = 0; i < flights.length; i++) {
    if (flights[i].operation === "LAND") arrivals.push(flights[i]);
    else departures.push(flights[i]);
  }
  RunwayIQ.renderFlightQueue("#arrival-queue", arrivals);
  RunwayIQ.renderFlightQueue("#departure-queue", departures);
  RunwayIQ.setBoardValue("#arrival-count", arrivals.length === state.arrivals.length ? "" + arrivals.length : arrivals.length + "/" + state.arrivals.length);
  RunwayIQ.setBoardValue("#departure-count", departures.length === state.departures.length ? "" + departures.length : departures.length + "/" + state.departures.length);
  RunwayIQ.setBoardValue("#queue-view-summary", "Showing " + flights.length + " of " + all.length + " queued flights. Select a card for details.");
  RunwayIQ.renderFlightDetail("#queue-detail", state, RunwayIQ.QUEUE_SELECTED, "Select a flight card to see its details.", true);
  if (typeof RunwayIQ.renderQueueSimulation === "function") RunwayIQ.renderQueueSimulation(state);
  RunwayIQ.restoreFlightFocus(board, focused);
};

RunwayIQ.selectQueueFlight = function selectQueueFlight(flightId) {
  RunwayIQ.QUEUE_SELECTED = flightId;
  if (RunwayIQ.ACTIVE_VIEW !== "view-queue") RunwayIQ.showView("view-queue");
  else RunwayIQ.renderActiveView();
};

/* ---------- Alerts view ---------- */

RunwayIQ.getAlertGroup = function getAlertGroup(alert) {
  var rank = RunwayIQ.ALERT_SEVERITY[alert.type].rank;
  if (rank === 0) return "CRITICAL";
  if (rank <= 2) return "WARNING";
  return "ADVISORY";
};

RunwayIQ.getFilteredViewAlerts = function getFilteredViewAlerts(alerts) {
  var severity = document.querySelector("#alert-severity-filter").value;
  var openOnly = document.querySelector("#alert-state-filter").value === "OPEN";
  var shown = [];
  var i;
  for (i = 0; i < alerts.length; i++) {
    if (severity !== "ALL" && RunwayIQ.getAlertGroup(alerts[i]) !== severity) continue;
    if (openOnly && alerts[i].acknowledged) continue;
    shown.push(alerts[i]);
  }
  return shown;
};

RunwayIQ.renderAlertsView = function renderAlertsView(state) {
  var role = RunwayIQ.getViewRole();
  var canAcknowledge = RunwayIQ.canRole(role, "acknowledgeAlert");
  var alerts = RunwayIQ.getOperationAlerts(state.simTimeSec, state.alerts);
  var shown = RunwayIQ.getFilteredViewAlerts(alerts);
  var summary = document.querySelector("#alert-summary");
  var counts = { CRITICAL: 0, WARNING: 0, ADVISORY: 0 };
  var acknowledged = 0;
  var open = 0;
  var i;
  for (i = 0; i < alerts.length; i++) {
    counts[RunwayIQ.getAlertGroup(alerts[i])] += 1;
    if (alerts[i].acknowledged) acknowledged += 1;
  }
  for (i = 0; i < shown.length; i++) {
    if (!shown[i].acknowledged) open += 1;
  }
  summary.textContent = "";
  summary.appendChild(RunwayIQ.makeBoardLabel("status-chip status-mayday", "Critical " + counts.CRITICAL));
  summary.appendChild(RunwayIQ.makeBoardLabel("status-chip status-warn", "Warning " + counts.WARNING));
  summary.appendChild(RunwayIQ.makeBoardLabel("status-chip status-neutral", "Advisory " + counts.ADVISORY));
  summary.appendChild(RunwayIQ.makeBoardLabel("status-chip status-ok", "Acknowledged " + acknowledged));
  RunwayIQ.setBoardSectionVisible("#alert-ack-all", canAcknowledge && open > 0);
  RunwayIQ.renderAlertList("#alerts-view-list", shown, canAcknowledge);
};

RunwayIQ.acknowledgeShownAlerts = function acknowledgeShownAlerts(session) {
  var state = RunwayIQ.LAST_BOARD_STATE;
  var shown = RunwayIQ.getFilteredViewAlerts(RunwayIQ.getOperationAlerts(state.simTimeSec, state.alerts));
  var count = 0;
  var result;
  var i;
  for (i = 0; i < shown.length; i++) {
    if (shown[i].acknowledged) continue;
    result = RunwayIQ.acknowledgeOperationAlert(shown[i].alertId, RunwayIQ.BOARD_SIM_TIME);
    if (result.ok) count += 1;
  }
  if (count === 0) return { ok: false, message: "No alerts are waiting for acknowledgement." };
  return {
    ok: true,
    action: "acknowledge all alerts",
    reason: count + (count === 1 ? " alert" : " alerts"),
    message: count + (count === 1 ? " alert acknowledged." : " alerts acknowledged.")
  };
};

/* ---------- Analytics view ---------- */

/* rows: [{ label, value, text, className }]. Bar width is value / largest value. */
RunwayIQ.renderBarChart = function renderBarChart(selector, rows, emptyText) {
  var list = document.querySelector(selector);
  var largest = 0;
  var size;
  var item;
  var track;
  var fill;
  var i;
  list.textContent = "";
  for (i = 0; i < rows.length; i++) {
    size = rows[i].value < 0 ? -rows[i].value : rows[i].value;
    if (size > largest) largest = size;
  }
  for (i = 0; i < rows.length; i++) {
    size = rows[i].value < 0 ? -rows[i].value : rows[i].value;
    item = document.createElement("li");
    item.className = "bar-row";
    item.appendChild(RunwayIQ.makeBoardLabel("bar-label flight-code", rows[i].label));
    track = document.createElement("span");
    track.className = "bar-track";
    track.setAttribute("aria-hidden", "true");
    fill = document.createElement("span");
    fill.className = "bar-fill " + (rows[i].className || "status-neutral");
    fill.style.width = (largest === 0 ? 0 : (size / largest) * 100) + "%";
    track.appendChild(fill);
    item.appendChild(track);
    item.appendChild(RunwayIQ.makeBoardLabel("bar-value", rows[i].text));
    list.appendChild(item);
  }
  if (rows.length === 0) {
    item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = emptyText || "No data.";
    list.appendChild(item);
  }
};

RunwayIQ.renderAnalyticsView = function renderAnalyticsView(state) {
  var flights = RunwayIQ.getQueuedBoardFlights(state);
  var wakes = ["LIGHT", "MEDIUM", "HEAVY", "SUPER"];
  var wakeCounts = [0, 0, 0, 0];
  var waitRows = [];
  var marginRows = [];
  var sizeRows = [];
  var strategyRows = [];
  var comparison;
  var flight;
  var wait;
  var margin;
  var best = null;
  var i;
  for (i = 0; i < flights.length; i++) {
    flight = flights[i];
    if (wakes.indexOf(flight.wake) >= 0) wakeCounts[wakes.indexOf(flight.wake)] += 1;
    wait = (flight.startSec - flight.requestTimeSec) / 60;
    if (wait < 0) wait = 0;
    waitRows.push({
      label: flight.id,
      value: wait,
      text: RunwayIQ.formatBoardDuration(wait),
      className: RunwayIQ.getBoardStatusClass(RunwayIQ.getFlightStatusText(flight))
    });
    if (flight.operation === "LAND") {
      margin = flight.fuelAtStart - flight.reserveMin;
      marginRows.push({
        label: flight.id,
        value: margin,
        text: RunwayIQ.formatSignedDuration(margin),
        className: margin < 0 ? "status-mayday" : (margin < 15 ? "status-warn" : "status-ok")
      });
    }
  }
  marginRows.sort(function (first, second) { return first.value - second.value; });
  for (i = 0; i < wakes.length; i++) {
    sizeRows.push({ label: wakes[i], value: wakeCounts[i], text: "" + wakeCounts[i], className: "status-neutral" });
  }
  RunwayIQ.renderBarChart("#chart-mix", flights.length === 0 ? [] : [
    { label: "Landings", value: state.arrivals.length, text: "" + state.arrivals.length, className: "bar-land" },
    { label: "Takeoffs", value: state.departures.length, text: "" + state.departures.length, className: "bar-takeoff" }
  ], "No flights waiting.");
  RunwayIQ.renderBarChart("#chart-size", flights.length === 0 ? [] : sizeRows, "No flights waiting.");
  RunwayIQ.renderBarChart("#chart-wait", waitRows, "No flights waiting.");
  RunwayIQ.renderBarChart("#chart-margin", marginRows, "No landings waiting.");

  try {
    comparison = RunwayIQ.getComparisonRows();
  } catch (error) {
    comparison = [];
  }
  for (i = 0; i < comparison.length; i++) {
    strategyRows.push({
      label: RunwayIQ.STRATEGY_LABELS[comparison[i].strategy] || comparison[i].strategy,
      value: comparison[i].avgWaitMin,
      text: comparison[i].avgWaitMin.toFixed(1) + " min · " + comparison[i].diverted + " diverted",
      className: comparison[i].strategy === "RUNWAYIQ" ? "bar-accent" : "status-neutral"
    });
    if (best === null || comparison[i].avgWaitMin < best.avgWaitMin) best = comparison[i];
  }
  RunwayIQ.renderBarChart("#chart-strategy", strategyRows, "No flights to compare.");
  RunwayIQ.setBoardValue("#chart-strategy-note", best === null ? "" :
    "Lowest average wait: " + (RunwayIQ.STRATEGY_LABELS[best.strategy] || best.strategy) +
    ". Check diversions too: a lower wait can come from sending landings away.");
};

/* ---------- Emergency watch view ---------- */

RunwayIQ.renderEmergencyView = function renderEmergencyView(state) {
  var body = document.querySelector("#watch-table-body");
  var alerts = RunwayIQ.getOperationAlerts(state.simTimeSec, state.alerts);
  var flights = RunwayIQ.getQueuedBoardFlights(state);
  var landings = state.arrivals.slice();
  var critical = 0;
  var warning = 0;
  var declared = 0;
  var flight;
  var raw;
  var margin;
  var row;
  var alternate;
  var i;
  for (i = 0; i < alerts.length; i++) {
    if (RunwayIQ.getAlertGroup(alerts[i]) === "CRITICAL") critical += 1;
    else if (RunwayIQ.getAlertGroup(alerts[i]) === "WARNING") warning += 1;
  }
  for (i = 0; i < flights.length; i++) {
    if (flights[i].tier === "MAYDAY" || flights[i].tier === "MEDICAL") declared += 1;
  }
  landings.sort(function (first, second) {
    return (first.fuelAtStart - first.reserveMin) - (second.fuelAtStart - second.reserveMin);
  });
  RunwayIQ.setBoardValue("#watch-critical", "" + critical);
  RunwayIQ.setBoardValue("#watch-warning", "" + warning);
  RunwayIQ.setBoardValue("#watch-declared", "" + declared);
  if (landings.length === 0) {
    RunwayIQ.setBoardValue("#watch-lowest", "—", "kpi-value");
  } else {
    margin = landings[0].fuelAtStart - landings[0].reserveMin;
    RunwayIQ.setBoardValue("#watch-lowest", landings[0].id + " " + RunwayIQ.formatSignedDuration(margin),
      "kpi-value flight-code " + (margin < 0 ? "status-mayday" : (margin < 15 ? "status-warn" : "status-ok")));
  }

  body.textContent = "";
  for (i = 0; i < landings.length; i++) {
    flight = landings[i];
    raw = RunwayIQ.findOperationFlight(flight.id);
    margin = flight.fuelAtStart - flight.reserveMin;
    alternate = raw !== null && RunwayIQ.canDivert(raw, flight.fuelAtNow) ? "Reachable" : "Not reachable";
    row = document.createElement("tr");
    if (margin < 0) row.className = "watch-row-critical";
    row.appendChild(RunwayIQ.makeFlightCell(flight.id));
    row.appendChild(RunwayIQ.makeTableCell(flight.wake));
    row.appendChild(RunwayIQ.makeTableCell(RunwayIQ.formatBoardSlot(flight), "flight-code"));
    row.appendChild(RunwayIQ.makeTableCell(RunwayIQ.formatBoardDuration(flight.fuelAtNow)));
    row.appendChild(RunwayIQ.makeTableCell(RunwayIQ.formatBoardDuration(flight.fuelAtStart)));
    row.appendChild(RunwayIQ.makeTableCell(flight.reserveMin + "m"));
    row.appendChild(RunwayIQ.makeTableCell(RunwayIQ.formatSignedDuration(margin),
      margin < 0 ? "status-mayday" : (margin < 15 ? "status-warn" : "status-ok")));
    row.appendChild(RunwayIQ.makeTableCell(alternate));
    row.appendChild(RunwayIQ.makeStatusCell(RunwayIQ.getFlightStatusText(flight)));
    body.appendChild(row);
  }
  if (landings.length === 0) RunwayIQ.addEmptyRow(body, 9, "No landings waiting.");
};

/* ---------- Radar view ---------- */

/*
 * 16 compass directions as x/y steps on a unit circle (written out so no
 * trigonometry is needed). The same flight ID always gets the same direction,
 * so blips do not jump around between updates.
 */
RunwayIQ.RADAR_DIRECTIONS = [
  [0, -1], [0.38, -0.92], [0.71, -0.71], [0.92, -0.38],
  [1, 0], [0.92, 0.38], [0.71, 0.71], [0.38, 0.92],
  [0, 1], [-0.38, 0.92], [-0.71, 0.71], [-0.92, 0.38],
  [-1, 0], [-0.92, -0.38], [-0.71, -0.71], [-0.38, -0.92]
];

RunwayIQ.getRadarDirection = function getRadarDirection(flightId) {
  var characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  var total = 0;
  var i;
  for (i = 0; i < flightId.length; i++) total = (total * 31 + characters.indexOf(flightId[i]) + 1) % 9973;
  return RunwayIQ.RADAR_DIRECTIONS[total % RunwayIQ.RADAR_DIRECTIONS.length];
};

RunwayIQ.findQueuedBoardFlight = function findQueuedBoardFlight(state, flightId) {
  var flights = RunwayIQ.getQueuedBoardFlights(state);
  var i;
  for (i = 0; i < flights.length; i++) {
    if (flights[i].id === flightId) return flights[i];
  }
  return null;
};

/* Details for one queued flight. withWhy adds a "Why this slot?" button for ATCO/Admin. */
RunwayIQ.renderFlightDetail = function renderFlightDetail(selector, state, flightId, emptyText, withWhy) {
  var panel = document.querySelector(selector);
  var flight = flightId === null ? null : RunwayIQ.findQueuedBoardFlight(state, flightId);
  var list;
  var lines;
  var item;
  var button;
  var i;
  panel.textContent = "";
  panel.appendChild(RunwayIQ.makeBoardParagraph("radar-detail-title", flight === null ? "Flight details" : flight.id));
  if (flight === null) {
    panel.appendChild(RunwayIQ.makeBoardParagraph("chart-note",
      flightId === null ? emptyText : flightId + " is no longer in the queue. It has used its slot or left the board."));
    return;
  }
  lines = [
    ["Operation", (flight.operation === "LAND" ? "Landing" : "Takeoff") + " · " + flight.wake],
    ["Sequence", "#" + flight.rank],
    ["Slot", RunwayIQ.formatBoardSlot(flight)],
    ["Slot in", RunwayIQ.formatBoardDuration((flight.startSec - state.simTimeSec) / 60)],
    ["Waiting", RunwayIQ.formatBoardDuration(flight.waitMin)],
    ["Status", RunwayIQ.getFlightStatusText(flight)]
  ];
  if (flight.operation === "LAND") {
    lines.push(["Fuel now", RunwayIQ.formatBoardDuration(flight.fuelAtNow)]);
    lines.push(["Fuel at slot", RunwayIQ.formatBoardDuration(flight.fuelAtStart) + " (" + flight.reserveMin + "m reserve)"]);
    lines.push(["Margin at slot", RunwayIQ.formatSignedDuration(flight.fuelAtStart - flight.reserveMin)]);
  }
  list = document.createElement("dl");
  list.className = "radar-facts";
  for (i = 0; i < lines.length; i++) {
    item = document.createElement("dt");
    item.textContent = lines[i][0];
    list.appendChild(item);
    item = document.createElement("dd");
    item.textContent = lines[i][1];
    list.appendChild(item);
  }
  panel.appendChild(list);
  if (withWhy && RunwayIQ.canOpenBoardFlight()) {
    button = document.createElement("button");
    button.type = "button";
    button.className = "form-submit detail-why-button";
    button.textContent = "Why this slot? →";
    button.setAttribute("data-why-id", flight.id);
    panel.appendChild(button);
  }
};

RunwayIQ.makeRadarButton = function makeRadarButton(flight, className, text, label) {
  var button = document.createElement("button");
  button.type = "button";
  button.className = className + " " + RunwayIQ.getBoardStatusClass(RunwayIQ.getFlightStatusText(flight));
  if (flight.id === RunwayIQ.RADAR_SELECTED) button.classList.add("is-selected");
  button.setAttribute("data-flight-id", flight.id);
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-pressed", flight.id === RunwayIQ.RADAR_SELECTED ? "true" : "false");
  button.textContent = text;
  return button;
};

RunwayIQ.renderRadarView = function renderRadarView(state) {
  var blips = document.querySelector("#radar-blips");
  var ground = document.querySelector("#radar-ground");
  var focusedBlip = RunwayIQ.getFocusedFlightId(blips);
  var focusedGround = RunwayIQ.getFocusedFlightId(ground);
  var flight;
  var minutes;
  var distance;
  var direction;
  var button;
  var item;
  var i;
  blips.textContent = "";
  ground.textContent = "";
  for (i = 0; i < state.arrivals.length; i++) {
    flight = state.arrivals[i];
    minutes = (flight.startSec - state.simTimeSec) / 60;
    if (minutes < 0) minutes = 0;
    if (minutes > 60) minutes = 60;
    // Rings have radius 10/20/30/40% for 15/30/45/60 minutes, so 1 minute = 40/60 %.
    distance = (minutes / 60) * 40;
    if (distance < 3) distance = 3;
    direction = RunwayIQ.getRadarDirection(flight.id);
    button = RunwayIQ.makeRadarButton(flight, "radar-blip", flight.id,
      flight.id + ", landing slot in " + RunwayIQ.formatBoardDuration(minutes) + ", " + RunwayIQ.getFlightStatusText(flight));
    button.style.left = (50 + distance * direction[0]) + "%";
    button.style.top = (50 + distance * direction[1]) + "%";
    blips.appendChild(button);
  }
  for (i = 0; i < state.departures.length; i++) {
    flight = state.departures[i];
    item = document.createElement("li");
    item.appendChild(RunwayIQ.makeRadarButton(flight, "radar-ground-button",
      flight.id + " · " + flight.startText + " · " + RunwayIQ.getFlightStatusText(flight),
      flight.id + ", takeoff at " + flight.startText + ", " + RunwayIQ.getFlightStatusText(flight)));
    ground.appendChild(item);
  }
  if (state.departures.length === 0) {
    item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = "No departures waiting.";
    ground.appendChild(item);
  }
  RunwayIQ.renderFlightDetail("#radar-detail", state, RunwayIQ.RADAR_SELECTED, "Select a blip or a departure.", false);
  RunwayIQ.restoreFlightFocus(blips, focusedBlip);
  RunwayIQ.restoreFlightFocus(ground, focusedGround);
};

/* ---------- event wiring ---------- */

RunwayIQ.openWhyFromView = function openWhyFromView(flightId) {
  RunwayIQ.showView("view-board");
  if (!RunwayIQ.openWhyForFlight(flightId)) RunwayIQ.showOperationToast("Sign in as ATCO or Admin to see why a flight has its slot.", true);
};

RunwayIQ.initializeViews = function initializeViews() {
  var nav = document.querySelector("#view-nav");
  var queueFilters = document.querySelectorAll("#queue-filters input, #queue-filters select");
  var alertFilters = document.querySelectorAll("#alert-filters select");
  var i;
  if (nav === null) return;
  nav.addEventListener("click", function (event) {
    var target = event.target;
    var viewId = target.getAttribute("data-view") || target.parentNode.getAttribute("data-view");
    if (viewId) RunwayIQ.showView(viewId);
  });
  for (i = 0; i < queueFilters.length; i++) {
    queueFilters[i].addEventListener("input", RunwayIQ.renderActiveView);
    queueFilters[i].addEventListener("change", RunwayIQ.renderActiveView);
  }
  for (i = 0; i < alertFilters.length; i++) alertFilters[i].addEventListener("change", RunwayIQ.renderActiveView);
  document.querySelector("#queue-filters").addEventListener("submit", function (event) { event.preventDefault(); });
  document.querySelector("#alert-filters").addEventListener("submit", function (event) { event.preventDefault(); });

  document.querySelector("#queue-detail").addEventListener("click", function (event) {
    var flightId = event.target.getAttribute("data-why-id");
    if (flightId) RunwayIQ.openWhyFromView(flightId);
  });
  document.querySelector("#watch-table-body").addEventListener("click", function (event) {
    var flightId = event.target.getAttribute("data-flight-id");
    if (flightId) RunwayIQ.selectQueueFlight(flightId);
  });

  document.querySelector("#alerts-view-list").addEventListener("click", function (event) {
    var session = RunwayIQ.getDemoSession();
    var alertId = event.target.getAttribute("data-alert-id");
    if (!alertId || event.target.tagName !== "BUTTON" || !session || !RunwayIQ.canRole(session.role, "acknowledgeAlert")) return;
    RunwayIQ.finishOperation(session, RunwayIQ.acknowledgeOperationAlert(alertId, RunwayIQ.BOARD_SIM_TIME));
  });
  document.querySelector("#alert-ack-all").addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    if (!session || !RunwayIQ.canRole(session.role, "acknowledgeAlert")) return;
    RunwayIQ.finishOperation(session, RunwayIQ.acknowledgeShownAlerts(session));
    document.querySelector("#alert-severity-filter").focus();
  });

  function selectRadarFlight(event) {
    var flightId = event.target.getAttribute("data-flight-id");
    if (!flightId) return;
    RunwayIQ.RADAR_SELECTED = flightId;
    RunwayIQ.renderActiveView();
  }
  document.querySelector("#radar-blips").addEventListener("click", selectRadarFlight);
  document.querySelector("#radar-ground").addEventListener("click", selectRadarFlight);
};
