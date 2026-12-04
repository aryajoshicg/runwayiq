/*
 * Stage 2 Flow Board: render one engine projection and advance SIM by button.
 * Load this classic script after the dashboard markup.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.boardMessage = function boardMessage(message) {
  var element = document.querySelector("#board-message");
  if (element !== null) element.textContent = message;
};

RunwayIQ.formatBoardDuration = function formatBoardDuration(minutes) {
  var totalSeconds = minutes > 0 ? RunwayIQ.floorNumber(minutes * 60 + 0.5) : 0;
  var wholeMinutes = RunwayIQ.floorNumber(totalSeconds / 60);
  var seconds = totalSeconds % 60;
  return wholeMinutes + "m " + RunwayIQ.pad2(seconds) + "s";
};

RunwayIQ.formatBoardCountdown = function formatBoardCountdown(seconds) {
  return RunwayIQ.floorNumber(seconds / 60) + ":" + RunwayIQ.pad2(seconds % 60);
};

RunwayIQ.getBoardStatusClass = function getBoardStatusClass(status) {
  if (status === "OK" || status === "Ready" || status === "Clear") return "status-ok";
  if (status === "WATCH" || status === "MIN FUEL" || status === "Overdue" || status === "Occupied") return "status-warn";
  if (status === "MAYDAY FUEL" || status === "MAYDAY" || status === "MEDICAL" || status === "Closed") return "status-mayday";
  return "status-neutral";
};

RunwayIQ.makeBoardParagraph = function makeBoardParagraph(className, text) {
  var paragraph = document.createElement("p");
  paragraph.classList.add(className);
  paragraph.textContent = text;
  return paragraph;
};

RunwayIQ.makeBoardLabel = function makeBoardLabel(className, value) {
  var label = document.createElement("span");
  label.className = className;
  label.textContent = value;
  return label;
};

RunwayIQ.setBoardValue = function setBoardValue(selector, value, className) {
  var element = document.querySelector(selector);
  if (element === null) return;
  if (element.textContent !== value) element.textContent = value;
  if (className) element.className = className;
};

RunwayIQ.formatBoardClock = function formatBoardClock(seconds) {
  if (seconds % 60 !== 0) return RunwayIQ.secondsToClock(seconds);
  return RunwayIQ.secondsToHM(seconds);
};

RunwayIQ.formatBoardSlot = function formatBoardSlot(slot) {
  var start = slot.startText || RunwayIQ.formatBoardClock(slot.startSec);
  var end = slot.endText || RunwayIQ.formatBoardClock(slot.endSec);
  return start + "–" + end;
};

RunwayIQ.makeBoardFuelBar = function makeBoardFuelBar(flight) {
  var bar = document.createElement("span");
  var fill = document.createElement("span");
  var marker = document.createElement("span");
  var reserve = flight.reserveMin;
  var scale = RunwayIQ.CONFIG.TRAFFIC.normalArrivalMax;

  if (reserve >= scale) scale = reserve + 1;
  if (flight.fuelAtNow > scale) scale = flight.fuelAtNow;

  bar.className = "fuel-bar " + RunwayIQ.getBoardStatusClass(flight.badgeText || flight.statusText);
  bar.title = reserve + " minutes reserve";
  bar.setAttribute("aria-hidden", "true");
  fill.className = "fuel-fill";
  fill.style.width = (flight.fuelAtNow / scale * 100) + "%";
  marker.className = "fuel-reserve";
  marker.style.left = (reserve / scale * 100) + "%";
  bar.appendChild(fill);
  bar.appendChild(marker);
  return bar;
};

RunwayIQ.canOpenBoardFlight = function canOpenBoardFlight() {
  var session = RunwayIQ.getDemoSession();
  return typeof RunwayIQ.openWhyForFlight === "function" && session !== null &&
    RunwayIQ.canRole(session.role, "viewOperations");
};

RunwayIQ.makeFlightCard = function makeFlightCard(flight) {
  var item = document.createElement("li");
  var card = document.createElement("button");
  var heading = document.createElement("span");
  var sequence = RunwayIQ.makeBoardLabel("sequence-chip", "Seq #" + flight.rank);
  var status = flight.badgeText || flight.statusText;
  var statusChip;
  var meta = document.createElement("span");

  if (!flight.badgeText && (flight.tier === "MAYDAY" || flight.tier === "MEDICAL")) status = flight.tier;
  if (!flight.badgeText && flight.tier === "MAYDAY_FUEL") status = "MAYDAY FUEL";
  if (status === "OVERWAIT TAKEOFF" || flight.tier === "OVERWAIT_TAKEOFF") status = "Overdue";

  card.className = "flight-card";
  if (flight.id === RunwayIQ.QUEUE_SELECTED) card.classList.add("is-selected");
  card.type = "button";
  card.title = "Show flight details";
  card.setAttribute("data-flight-id", flight.id);
  card.setAttribute("aria-pressed", flight.id === RunwayIQ.QUEUE_SELECTED ? "true" : "false");
  heading.className = "flight-heading";
  heading.appendChild(RunwayIQ.makeBoardLabel("flight-code", flight.id));
  sequence.title = "Runway sequence position across both queues";
  heading.appendChild(sequence);
  card.appendChild(heading);
  statusChip = RunwayIQ.makeBoardLabel("status-chip " + RunwayIQ.getBoardStatusClass(status), status);
  if (status === "Overdue") {
    statusChip.title = "Takeoff is prioritized after more than " + RunwayIQ.CONFIG.OVERWAIT_TAKEOFF_MIN + " minutes of waiting.";
  }
  card.appendChild(statusChip);

  meta.className = "flight-detail";
  meta.appendChild(RunwayIQ.makeBoardLabel("flight-slot-meta", "Slot " + RunwayIQ.formatBoardSlot(flight)));
  meta.appendChild(RunwayIQ.makeBoardLabel("flight-wait-meta", RunwayIQ.formatBoardDuration(flight.waitMin) + " waiting"));
  meta.appendChild(RunwayIQ.makeBoardLabel("flight-wake-meta", flight.wake));
  card.appendChild(meta);

  if (flight.operation === "LAND") {
    var fuel = RunwayIQ.makeBoardLabel("fuel-caption",
      RunwayIQ.formatBoardDuration(flight.fuelAtNow) + " fuel · " +
      RunwayIQ.formatBoardDuration(flight.fuelAtStart) + " at slot");
    fuel.appendChild(RunwayIQ.makeBoardLabel("visually-hidden", " · " + flight.reserveMin + "m reserve"));
    card.appendChild(RunwayIQ.makeBoardFuelBar(flight));
    card.appendChild(fuel);
  }

  card.addEventListener("click", function () {
    if (typeof RunwayIQ.selectQueueFlight === "function") RunwayIQ.selectQueueFlight(flight.id);
  });
  item.appendChild(card);
  return item;
};

RunwayIQ.renderFlightQueue = function renderFlightQueue(selector, flights) {
  var container = document.querySelector(selector);
  var i;
  if (container === null) return;
  container.textContent = "";
  if (flights.length === 0) {
    var empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No flights waiting.";
    container.appendChild(empty);
    return;
  }
  for (i = 0; i < flights.length; i++) {
    container.appendChild(RunwayIQ.makeFlightCard(flights[i]));
  }
};

RunwayIQ.makeBoardOperation = function makeBoardOperation(operation) {
  var badge = document.createElement("span");
  var arrow = RunwayIQ.makeBoardLabel("operation-arrow", operation === "LAND" ? "↘" : "↗");

  badge.className = "operation-badge " + (operation === "LAND" ? "operation-land" : "operation-takeoff");
  arrow.setAttribute("aria-hidden", "true");
  badge.appendChild(arrow);
  badge.appendChild(RunwayIQ.makeBoardLabel("operation-name", operation));
  return badge;
};

RunwayIQ.renderRunwayTimeline = function renderRunwayTimeline(state, schedule) {
  var active = state.activeSlot;
  var activeClosure = state.activeClosure;
  var nextClosure = state.nextClosure;
  var available = active !== null || state.nextSlot !== null || (activeClosure !== null && typeof activeClosure.endSec === "number");
  var progress = document.querySelector("#runway-progress");
  var progressFill = document.querySelector("#runway-progress-fill");
  var banner = document.querySelector("#runway-closure-banner");
  var operation = document.querySelector("#runway-operation");
  var upcoming = document.querySelector("#runway-next");
  var runwayStatus = activeClosure !== null ? "Closed" : (active === null ? "Clear" : "Occupied");
  var countdownLabel = "No movement scheduled";
  var elapsed;
  var duration;
  var percent;
  var slot;
  var row;
  var shown = 0;
  var i;

  RunwayIQ.setBoardValue("#runway-direction", state.runwayDirection || "09");
  RunwayIQ.setBoardValue("#runway-state", runwayStatus, "status-chip " + RunwayIQ.getBoardStatusClass(runwayStatus));
  if (banner !== null) {
    if (activeClosure !== null) {
      banner.textContent = activeClosure.endText
        ? "Closed until " + activeClosure.endText + (activeClosure.reason ? " · " + activeClosure.reason : "")
        : "Closed (Emergency) · Reopen required" + (activeClosure.reason ? " · " + activeClosure.reason : "");
      banner.className = "runway-closure-banner" + (activeClosure.kind === "EMERGENCY" ? "" : " is-planned");
    } else if (nextClosure !== null) {
      banner.textContent = "Planned closure " + nextClosure.startText + "–" +
        (nextClosure.endText || "open") + (nextClosure.reason ? " · " + nextClosure.reason : "");
      banner.className = "runway-closure-banner is-planned";
    } else {
      banner.textContent = "";
      banner.className = "runway-closure-banner is-hidden";
    }
  }
  RunwayIQ.setBoardValue("#runway-flight", active === null ? (activeClosure !== null ? "Runway closed" : "No active movement") : active.id);
  RunwayIQ.setBoardValue("#runway-slot", active === null ? "" : RunwayIQ.formatBoardSlot(active));
  if (activeClosure !== null) {
    countdownLabel = typeof activeClosure.endSec === "number" ? "Reopens in" : "Emergency closure active";
  } else if (active !== null) {
    countdownLabel = "Runway free in";
  } else if (state.nextSlot !== null) {
    countdownLabel = "Next slot in";
  }
  RunwayIQ.setBoardValue("#runway-countdown-label", countdownLabel);
  RunwayIQ.setBoardValue("#runway-countdown", available ? RunwayIQ.formatBoardCountdown(state.runwayCountdownSec) : "");
  if (operation !== null) {
    operation.textContent = "";
    if (active !== null) operation.appendChild(RunwayIQ.makeBoardOperation(active.operation));
  }
  if (progress !== null && progressFill !== null) {
    RunwayIQ.setBoardSectionVisible("#runway-progress", active !== null);
    if (active !== null) {
      duration = active.endSec - active.startSec;
      elapsed = state.simTimeSec - active.startSec;
      percent = duration > 0 ? (elapsed / duration) * 100 : 0;
      if (percent < 0) percent = 0;
      if (percent > 100) percent = 100;
      progressFill.style.width = percent + "%";
    }
  }

  if (upcoming === null) return;
  upcoming.textContent = "";
  for (i = 0; i < schedule.length && shown < 4; i++) {
    slot = schedule[i];
    if (slot.startSec <= state.simTimeSec) continue;
    row = document.createElement("li");
    row.className = "timeline-slot";
    row.appendChild(RunwayIQ.makeBoardOperation(slot.operation));
    row.appendChild(RunwayIQ.makeBoardLabel("timeline-flight flight-code", slot.id));
    row.appendChild(RunwayIQ.makeBoardLabel("timeline-time flight-code", RunwayIQ.formatBoardSlot(slot)));
    upcoming.appendChild(row);
    shown += 1;
  }
  if (shown === 0) {
    row = document.createElement("li");
    row.className = "empty-state";
    row.textContent = "No upcoming slots.";
    upcoming.appendChild(row);
  }
};

RunwayIQ.renderBoardState = function renderBoardState(state, schedule) {
  RunwayIQ.setBoardValue("#sim-time", state.clockText);
  RunwayIQ.setBoardValue("#arrival-count", "" + state.arrivals.length);
  RunwayIQ.setBoardValue("#departure-count", "" + state.departures.length);
  RunwayIQ.setBoardValue("#kpi-queue", "" + state.queueCount);
  RunwayIQ.setBoardValue("#kpi-average", RunwayIQ.formatBoardDuration(state.averageWaitMin));
  RunwayIQ.setBoardValue("#kpi-maximum", RunwayIQ.formatBoardDuration(state.maximumWaitMin));
  RunwayIQ.setBoardValue("#kpi-alerts", "" + state.alertCount);
  RunwayIQ.renderRunwayTimeline(state, schedule || (state.nextSlot === null ? [] : [state.nextSlot]));
  RunwayIQ.renderFlightQueue("#arrival-queue", state.arrivals);
  RunwayIQ.renderFlightQueue("#departure-queue", state.departures);
  RunwayIQ.setBoardValue("#board-message", "Simulation snapshot updated.");
  if (typeof RunwayIQ.renderOperationsPanels === "function") RunwayIQ.renderOperationsPanels(state);
  if (typeof RunwayIQ.renderViews === "function") RunwayIQ.renderViews(state);
};

RunwayIQ.renderCurrentBoard = function renderCurrentBoard() {
  var closures = RunwayIQ.OP_STATE ? RunwayIQ.OP_STATE.closures : [];
  var state = RunwayIQ.createBoardState(RunwayIQ.BOARD_SIM_TIME,
    RunwayIQ.BOARD_FLIGHTS,
    RunwayIQ.BASELINE.existingSlots,
    RunwayIQ.BOARD_SCHEDULE,
    closures,
    RunwayIQ.BOARD_RUNWAY_DIRECTION);
  RunwayIQ.renderBoardState(state, RunwayIQ.BOARD_SCHEDULE.schedule);
};

RunwayIQ.setBoardSectionVisible = function setBoardSectionVisible(selector, visible) {
  var element = document.querySelector(selector);
  if (element === null) return;
  if (visible) element.classList.remove("is-hidden");
  else element.classList.add("is-hidden");
};

RunwayIQ.renderPilotSummary = function renderPilotSummary(session) {
  var now = RunwayIQ.BOARD_SIM_TIME;
  var flight = RunwayIQ.findFlightById(RunwayIQ.BOARD_FLIGHTS, session.flightId);
  var slot = RunwayIQ.findFlightById(RunwayIQ.BOARD_SCHEDULE.schedule, session.flightId);
  var phase = "Awaiting slot";
  var countdown = "—";
  var currentFuel = "—";
  var projectedFuel = "—";
  var currentStatus = "";
  var projectedStatus = "";
  var reserve = "";
  var fuel;

  if (flight === null) phase = "Flight unavailable";
  else if (slot === null) phase = "No booked slot";
  else if (now >= slot.endSec) phase = "Slot completed";
  else if (now >= slot.startSec) phase = "Slot in progress";
  else countdown = RunwayIQ.formatBoardDuration((slot.startSec - now) / 60);

  if (flight !== null && flight.operation === "LAND") {
    reserve = RunwayIQ.getReserveMinutes(flight.wake) + "m reserve";
    if (slot === null || now < slot.endSec) {
      fuel = RunwayIQ.getFuelAtSimTime(flight, slot !== null && slot.startSec < now ? slot.startSec : now);
      currentFuel = RunwayIQ.formatBoardDuration(fuel);
      currentStatus = RunwayIQ.getFuelStatus(flight, fuel);
    }
    if (slot !== null) {
      fuel = RunwayIQ.getProjectedFuelAtStart(flight, RunwayIQ.BOARD_SCHEDULE.simTimeSec, slot.startSec);
      projectedFuel = RunwayIQ.formatBoardDuration(fuel);
      projectedStatus = RunwayIQ.getFuelStatus(flight, fuel);
    }
  }

  RunwayIQ.setBoardValue("#pilot-flight", flight === null ? session.flightId : flight.id);
  RunwayIQ.setBoardValue("#pilot-status", phase);
  RunwayIQ.setBoardValue("#pilot-slot", slot === null ? "—" : RunwayIQ.formatBoardSlot(slot));
  RunwayIQ.setBoardValue("#pilot-operation", flight === null ? "" : flight.operation + " · " + flight.wake);
  RunwayIQ.setBoardValue("#pilot-countdown", countdown);
  RunwayIQ.setBoardValue("#pilot-fuel-now", currentFuel, "pilot-value flight-code " + RunwayIQ.getBoardStatusClass(currentStatus));
  RunwayIQ.setBoardValue("#pilot-fuel-slot", projectedFuel, "pilot-value flight-code " + RunwayIQ.getBoardStatusClass(projectedStatus));
  RunwayIQ.setBoardValue("#pilot-fuel-status", currentStatus, "pilot-detail " + RunwayIQ.getBoardStatusClass(currentStatus));
  RunwayIQ.setBoardValue("#pilot-fuel-slot-status", projectedStatus, "pilot-detail " + RunwayIQ.getBoardStatusClass(projectedStatus));
  RunwayIQ.setBoardValue("#pilot-reserve", reserve);
};

RunwayIQ.renderAuditPanel = function renderAuditPanel() {
  var list = document.querySelector("#audit-list");
  var entries = RunwayIQ.getDemoAuditLog();
  var entry;
  var item;
  var time;
  var elapsed;
  var action;
  var i;
  if (list === null) return;
  list.textContent = "";
  if (entries.length === 0) {
    item = document.createElement("li");
    item.classList.add("empty-state");
    item.textContent = "No actions have been recorded in this session.";
    list.appendChild(item);
    return;
  }
  for (i = entries.length - 1; i >= 0; i--) {
    entry = entries[i];
    item = document.createElement("li");
    time = document.createElement("time");
    time.className = "audit-time flight-code";
    time.textContent = RunwayIQ.secondsToClock(entry.simTimeSec);
    action = entry.action;
    if (entry.action === "SIM step") {
      elapsed = entry.simTimeSec - entry.startSec;
      action = "SIM +" + (elapsed % 60 === 0 ? (elapsed / 60) + " min" : elapsed + " sec");
      time.textContent = RunwayIQ.secondsToClock(entry.startSec) + " → " + time.textContent;
    }
    item.appendChild(time);
    item.appendChild(RunwayIQ.makeBoardLabel("role-chip audit-user", entry.userId));
    item.appendChild(RunwayIQ.makeBoardLabel("audit-action", action));
    if (entry.targetId) item.appendChild(RunwayIQ.makeBoardLabel("audit-target flight-code", entry.targetId));
    if (entry.reason) item.appendChild(RunwayIQ.makeBoardLabel("audit-reason", entry.reason));
    list.appendChild(item);
  }
};

RunwayIQ.renderRoleInterface = function renderRoleInterface() {
  var session = RunwayIQ.getDemoSession();
  var userNode = document.querySelector("#role-user");
  var roleNode = document.querySelector("#role-name");
  var canViewPilot;

  var roleAccount = document.querySelector("#role-account");
  var boardHeading = document.querySelector("#board-heading");
  var roleClass = session ? session.role.toLowerCase() : "observer";
  var canOperate = session !== null && RunwayIQ.canRole(session.role, "advanceSimulation");

  if (roleAccount !== null) {
    roleAccount.className = "role-account role-account-" + roleClass;
  }
  if (boardHeading !== null) {
    if (canOperate) boardHeading.classList.add("board-heading-admin");
    else boardHeading.classList.remove("board-heading-admin");
  }

  RunwayIQ.setBoardSectionVisible("#audit-panel", false);
  if (session === null) {
    document.body.classList.add("is-signed-out");
    if (userNode !== null) userNode.textContent = "—";
    if (roleNode !== null) roleNode.textContent = "—";
    RunwayIQ.setBoardSectionVisible("#board-dashboard", false);
    RunwayIQ.setBoardSectionVisible("#pilot-summary", false);
  } else {
    document.body.classList.remove("is-signed-out");
    if (userNode !== null) userNode.textContent = session.displayName;
    if (roleNode !== null) roleNode.textContent = session.role;
    canViewPilot = RunwayIQ.canRole(session.role, "viewOwnFlight", session.flightId, session.userId);
    if (canViewPilot) {
      RunwayIQ.setBoardSectionVisible("#board-dashboard", false);
      RunwayIQ.setBoardSectionVisible("#pilot-summary", true);
      RunwayIQ.renderPilotSummary(session);
    } else {
      RunwayIQ.setBoardSectionVisible("#board-dashboard", RunwayIQ.canRole(session.role, "viewBoard"));
      RunwayIQ.setBoardSectionVisible("#pilot-summary", false);
    }
    if (RunwayIQ.canRole(session.role, "audit")) {
      RunwayIQ.setBoardSectionVisible("#audit-panel", true);
      RunwayIQ.renderAuditPanel();
    }
  }

  RunwayIQ.renderOperationsPanels();
  if (typeof RunwayIQ.renderViewNav === "function") RunwayIQ.renderViewNav();
};

RunwayIQ.signInDemoUser = function signInDemoUser(userId) {
  var previous = RunwayIQ.getDemoSession();
  var next = RunwayIQ.startDemoSession(userId);
  if (next === null) {
    RunwayIQ.boardMessage("This demo role is not available.");
    return false;
  }
  if (previous === null) {
    RunwayIQ.recordDemoAudit(next.userId, next.role, RunwayIQ.BOARD_SIM_TIME, "sign in");
  } else if (previous.userId !== next.userId || previous.role !== next.role) {
    RunwayIQ.recordDemoAudit(next.userId, next.role, RunwayIQ.BOARD_SIM_TIME,
      "role switch " + previous.userId + " → " + next.userId);
  }
  RunwayIQ.showOperationToast("");
  RunwayIQ.renderRoleInterface();
  window.scrollTo(0, 0);
  document.querySelector("#logout-button").focus();
  return true;
};

RunwayIQ.getBoardFlightIds = function getBoardFlightIds() {
  var ids = [];
  var i;
  for (i = 0; i < RunwayIQ.OP_STATE.flights.length; i++) ids.push(RunwayIQ.OP_STATE.flights[i].id);
  return ids;
};

/* Role picked on the sign-in screen: "Pilot", "ATCO", "Admin" or null. */
RunwayIQ.LOGIN_ROLE = null;

RunwayIQ.setLoginError = function setLoginError(message) {
  var error = document.querySelector("#login-error");
  var fields = ["#login-username", "#login-password"];
  var i;
  error.textContent = message;
  for (i = 0; i < fields.length; i++) {
    if (message === "") document.querySelector(fields[i]).removeAttribute("aria-invalid");
    else document.querySelector(fields[i]).setAttribute("aria-invalid", "true");
  }
};

/* Fill the flight list with every flight on the board, queued flights first. */
RunwayIQ.renderLoginFlights = function renderLoginFlights() {
  var select = document.querySelector("#login-flight");
  var chosen = select.value;
  var queued = RunwayIQ.getQueuedFlightIds();
  var flights = RunwayIQ.OP_STATE.flights;
  var ordered = [];
  var option;
  var i;
  for (i = 0; i < flights.length; i++) {
    if (queued.indexOf(flights[i].id) >= 0) ordered.push(flights[i]);
  }
  for (i = 0; i < flights.length; i++) {
    if (queued.indexOf(flights[i].id) < 0) ordered.push(flights[i]);
  }
  while (select.options.length > 1) select.remove(1);
  for (i = 0; i < ordered.length; i++) {
    option = document.createElement("option");
    option.value = ordered[i].id;
    option.textContent = ordered[i].id + " · " +
      (ordered[i].operation === "TAKEOFF" ? "Takeoff" : "Landing") +
      (queued.indexOf(ordered[i].id) >= 0 ? "" : " · not queued");
    select.appendChild(option);
  }
  select.value = chosen;
  if (select.value !== chosen) select.selectedIndex = 0;
};

/* Put the selected role's demo username and password into the form. */
RunwayIQ.fillLoginCredentials = function fillLoginCredentials() {
  var flightId = document.querySelector("#login-flight").value;
  var credentials = RunwayIQ.getDemoCredentials(RunwayIQ.LOGIN_ROLE, flightId);
  document.querySelector("#login-username").value = credentials === null ? "" : credentials.username;
  document.querySelector("#login-password").value = credentials === null ? "" : credentials.password;
};

RunwayIQ.selectLoginRole = function selectLoginRole(role) {
  var buttons = document.querySelectorAll(".login-role");
  var flightField = document.querySelector("#login-flight-field");
  var i;
  RunwayIQ.LOGIN_ROLE = role;
  for (i = 0; i < buttons.length; i++) {
    buttons[i].setAttribute("aria-pressed", buttons[i].getAttribute("data-role") === role ? "true" : "false");
  }
  if (role === "Pilot") {
    RunwayIQ.renderLoginFlights();
    flightField.classList.remove("is-hidden");
  } else {
    flightField.classList.add("is-hidden");
  }
  RunwayIQ.setLoginError("");
  RunwayIQ.fillLoginCredentials();
};

RunwayIQ.resetLoginScreen = function resetLoginScreen() {
  document.querySelector("#login-form").reset();
  RunwayIQ.selectLoginRole(null);
};

RunwayIQ.bindLoginForm = function bindLoginForm() {
  var form = document.querySelector("#login-form");
  var username = document.querySelector("#login-username");
  var password = document.querySelector("#login-password");
  var flight = document.querySelector("#login-flight");
  var buttons = document.querySelectorAll(".login-role");
  var i;
  if (form === null) return;
  for (i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function (event) {
      RunwayIQ.selectLoginRole(event.currentTarget.getAttribute("data-role"));
      if (RunwayIQ.LOGIN_ROLE === "Pilot") flight.focus();
    });
  }
  flight.addEventListener("change", function () {
    RunwayIQ.setLoginError("");
    RunwayIQ.fillLoginCredentials();
  });
  form.addEventListener("submit", function (event) {
    var result;
    event.preventDefault();
    if (RunwayIQ.LOGIN_ROLE === null) {
      RunwayIQ.setLoginError("Choose Pilot, ATCO or Admin.");
      buttons[0].focus();
      return;
    }
    if (RunwayIQ.LOGIN_ROLE === "Pilot" && flight.value === "") {
      RunwayIQ.setLoginError("Choose the flight you are on.");
      flight.focus();
      return;
    }
    result = RunwayIQ.authenticateDemoUser(username.value, password.value, RunwayIQ.getBoardFlightIds());
    if (result.ok && result.user.role !== RunwayIQ.LOGIN_ROLE) {
      result = { ok: false, message: "These details are not for a " + RunwayIQ.LOGIN_ROLE + " account." };
    }
    if (!result.ok) {
      RunwayIQ.setLoginError(result.message);
      if (username.value.trim() === "") username.focus();
      else password.focus();
      return;
    }
    RunwayIQ.signInDemoUser(result.user.userId);
    RunwayIQ.resetLoginScreen();
  });
};

RunwayIQ.handleDemoSignOut = function handleDemoSignOut() {
  var button = document.querySelector("#logout-button");
  if (button === null) return;
  button.addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    if (session !== null) {
      RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME, "sign out");
      RunwayIQ.endDemoSession();
    }
    RunwayIQ.showOperationToast("");
    RunwayIQ.resetLoginScreen();
    RunwayIQ.renderRoleInterface();
    window.scrollTo(0, 0);
    document.querySelector(".login-role").focus();
  });
};

/*
 * Move the simulation clock forward. Returns { ok, startSec } or
 * { ok: false, message } when the scheduler cannot replan.
 */
RunwayIQ.advanceSimulationClock = function advanceSimulationClock(seconds) {
  var startSec = RunwayIQ.BOARD_SIM_TIME;
  try {
    RunwayIQ.replanOperations(startSec + seconds);
  } catch (error) {
    return { ok: false, message: "Could not advance SIM: " + (error.message || error) };
  }
  RunwayIQ.BOARD_SIM_TIME = startSec + seconds;
  return { ok: true, action: "SIM step", startSec: startSec };
};

RunwayIQ.handleDemoSimulationStep = function handleDemoSimulationStep(button, fixedSeconds) {
  if (button === null) return;
  button.addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    var result;
    if (session === null || !RunwayIQ.canRole(session.role, "advanceSimulation")) {
      RunwayIQ.showOperationToast("Sign in as Admin to advance SIM.", true);
      return;
    }
    result = RunwayIQ.advanceSimulationClock(fixedSeconds || RunwayIQ.OP_STATE.speed);
    if (!result.ok) {
      RunwayIQ.showOperationToast(result.message, true);
      return;
    }
    RunwayIQ.finishOperation(session, result);
  });
};

/*
 * Play/pause. While playing, the clock advances one step (the selected
 * 1, 5 or 20 sim seconds) every real second. It keeps running when the user
 * switches role, so an Admin can start it and watch as Observer or Pilot.
 */
RunwayIQ.PLAY_TIMER = null;
RunwayIQ.PLAY_USER = null;

RunwayIQ.isSimulationPlaying = function isSimulationPlaying() {
  return RunwayIQ.PLAY_TIMER !== null;
};

RunwayIQ.renderPlayState = function renderPlayState() {
  var button = document.querySelector("#sim-play");
  var playing = RunwayIQ.isSimulationPlaying();
  RunwayIQ.setBoardSectionVisible("#sim-live", playing);
  if (button === null) return;
  button.textContent = playing ? "❚❚ Pause" : "▶ Play";
  button.setAttribute("aria-pressed", playing ? "true" : "false");
  if (playing) button.classList.add("is-active");
  else button.classList.remove("is-active");
  if (typeof RunwayIQ.renderSimulatorControls === "function") RunwayIQ.renderSimulatorControls();
};

RunwayIQ.playSimulationTick = function playSimulationTick() {
  var user = RunwayIQ.PLAY_USER;
  var session = RunwayIQ.getDemoSession();
  var result = RunwayIQ.advanceSimulationClock(RunwayIQ.OP_STATE.speed);
  if (!result.ok) {
    RunwayIQ.stopSimulation(user, result.message);
    RunwayIQ.showOperationToast(result.message, true);
    return;
  }
  RunwayIQ.recordDemoSimStep(user.userId, user.role, result.startSec, RunwayIQ.BOARD_SIM_TIME);
  if (typeof RunwayIQ.runAutoTraffic === "function") RunwayIQ.runAutoTraffic();
  RunwayIQ.renderCurrentBoard();
  if (session !== null && RunwayIQ.canRole(session.role, "audit")) RunwayIQ.renderAuditPanel();
  if (session !== null && RunwayIQ.canRole(session.role, "viewOwnFlight", session.flightId, session.userId)) {
    RunwayIQ.renderPilotSummary(session);
  }
};

RunwayIQ.startSimulation = function startSimulation(session) {
  if (RunwayIQ.isSimulationPlaying()) return;
  RunwayIQ.PLAY_USER = { userId: session.userId, role: session.role };
  RunwayIQ.PLAY_TIMER = setInterval(RunwayIQ.playSimulationTick, 1000);
  RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME, "SIM play",
    "", RunwayIQ.OP_STATE.speed + " sim sec per real sec");
  if (typeof RunwayIQ.addSimEvent === "function") {
    RunwayIQ.addSimEvent(RunwayIQ.BOARD_SIM_TIME, "Simulation started · " + RunwayIQ.OP_STATE.speed + " sim sec per real sec");
  }
  RunwayIQ.renderPlayState();
};

RunwayIQ.stopSimulation = function stopSimulation(session, reason) {
  if (!RunwayIQ.isSimulationPlaying()) return;
  clearInterval(RunwayIQ.PLAY_TIMER);
  RunwayIQ.PLAY_TIMER = null;
  RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME, "SIM pause", "", reason);
  if (typeof RunwayIQ.addSimEvent === "function") {
    RunwayIQ.addSimEvent(RunwayIQ.BOARD_SIM_TIME, "Simulation paused" + (reason ? " · " + reason : ""));
  }
  RunwayIQ.renderPlayState();
};

RunwayIQ.handleSimulationPlay = function handleSimulationPlay() {
  var button = document.querySelector("#sim-play");
  if (button === null) return;
  button.addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    if (session === null || !RunwayIQ.canRole(session.role, "advanceSimulation")) {
      RunwayIQ.showOperationToast("Sign in as Admin to play SIM.", true);
      return;
    }
    if (RunwayIQ.isSimulationPlaying()) RunwayIQ.stopSimulation(session);
    else RunwayIQ.startSimulation(session);
    if (RunwayIQ.canRole(session.role, "audit")) RunwayIQ.renderAuditPanel();
  });
};

RunwayIQ.initializeBoard = function initializeBoard() {
  var stepButton = document.querySelector("#sim-step");
  RunwayIQ.BOARD_SIM_TIME = RunwayIQ.BASELINE.simTimeSec;
  RunwayIQ.BOARD_RUNWAY_DIRECTION = RunwayIQ.CONFIG.DEFAULT_RUNWAY_DIRECTION || "09";
  try {
    RunwayIQ.initializeOperations(RunwayIQ.BASELINE.flights,
      RunwayIQ.BASELINE.simTimeSec,
      RunwayIQ.BASELINE.existingSlots);
    RunwayIQ.renderCurrentBoard();
    RunwayIQ.bindLoginForm();
    RunwayIQ.handleDemoSignOut();
    RunwayIQ.handleSimulationPlay();
    RunwayIQ.initializeViews();
    if (typeof RunwayIQ.initializeSimulator === "function") RunwayIQ.initializeSimulator();
    RunwayIQ.handleDemoSimulationStep(stepButton);
    RunwayIQ.handleDemoSimulationStep(document.querySelector("#sim-step-minute"), 60);
    RunwayIQ.initializeStage4Controls();
    RunwayIQ.renderRoleInterface();
    RunwayIQ.renderPlayState();
  } catch (error) {
    RunwayIQ.boardMessage("Dashboard could not load: " + (error.message || error));
  }
};

RunwayIQ.initializeBoard();
