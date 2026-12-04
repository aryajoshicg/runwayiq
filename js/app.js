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
  card.type = "button";
  card.title = "Why this slot?";
  if (!RunwayIQ.canOpenBoardFlight()) card.setAttribute("disabled", "");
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
    if (typeof RunwayIQ.openWhyForFlight === "function") RunwayIQ.openWhyForFlight(flight.id);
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
};

RunwayIQ.bindBoardRoleDisclosure = function bindBoardRoleDisclosure() {
  var signIn = document.querySelector('.site-nav a[href="#role-picker"]');
  var picker = document.querySelector("#role-picker");
  if (picker === null) return;
  if (signIn !== null) {
    signIn.addEventListener("click", function () {
      picker.setAttribute("open", "");
    });
  }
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
  var messageNode = document.querySelector("#role-message");
  var signOut = document.querySelector("#logout-button");
  var roleButtons = [
    { selector: "#sign-in-observer", role: "Observer" },
    { selector: "#sign-in-pilot", role: "Pilot" },
    { selector: "#sign-in-atco", role: "ATCO" },
    { selector: "#sign-in-admin", role: "Admin" }
  ];
  var i;
  var button;
  var canViewPilot;
  var cards;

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
    if (userNode !== null) userNode.textContent = "Guest";
    if (roleNode !== null) roleNode.textContent = "Observer · read-only";
    if (messageNode !== null) messageNode.textContent = "Signed out. Viewing the board as a read-only observer.";
    if (signOut !== null) signOut.classList.add("is-hidden");
    RunwayIQ.setBoardSectionVisible("#board-dashboard", true);
    RunwayIQ.setBoardSectionVisible("#pilot-summary", false);
  } else {
    if (userNode !== null) userNode.textContent = session.displayName;
    if (roleNode !== null) roleNode.textContent = session.role;
    if (messageNode !== null) messageNode.textContent = "Signed in for this page session. Demo permissions only.";
    if (signOut !== null) signOut.classList.remove("is-hidden");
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

  for (i = 0; i < roleButtons.length; i++) {
    button = document.querySelector(roleButtons[i].selector);
    if (button !== null) {
      button.classList.remove("is-active");
      if (session !== null && session.role === roleButtons[i].role) button.classList.add("is-active");
    }
  }
  RunwayIQ.renderOperationsPanels();
  cards = document.querySelectorAll("button.flight-card");
  for (i = 0; i < cards.length; i++) {
    if (RunwayIQ.canOpenBoardFlight()) cards[i].removeAttribute("disabled");
    else cards[i].setAttribute("disabled", "");
  }
};

RunwayIQ.bindDemoRoleButton = function bindDemoRoleButton(selector, userId) {
  var button = document.querySelector(selector);
  if (button === null) return;
  button.addEventListener("click", function () {
    var previous = RunwayIQ.getDemoSession();
    var next = RunwayIQ.startDemoSession(userId);
    if (next === null) {
      RunwayIQ.boardMessage("This demo role is not available.");
      return;
    }
    if (previous === null) {
      RunwayIQ.recordDemoAudit(next.userId, next.role, RunwayIQ.BOARD_SIM_TIME, "sign in");
    } else if (previous.userId !== next.userId || previous.role !== next.role) {
      RunwayIQ.recordDemoAudit(next.userId, next.role, RunwayIQ.BOARD_SIM_TIME,
        "role switch " + previous.userId + " → " + next.userId);
    }
    RunwayIQ.showOperationToast("");
    RunwayIQ.renderRoleInterface();
    document.querySelector("#role-picker").removeAttribute("open");
    document.querySelector("#role-picker summary").focus();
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
    RunwayIQ.renderRoleInterface();
    document.querySelector("#role-picker summary").focus();
  });
};

RunwayIQ.handleDemoSimulationStep = function handleDemoSimulationStep(button, fixedSeconds) {
  if (button === null) return;
  button.addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    var seconds;
    var nextSimTime;
    if (session === null || !RunwayIQ.canRole(session.role, "advanceSimulation")) {
      RunwayIQ.showOperationToast("Sign in as Admin to advance SIM.", true);
      return;
    }
    seconds = fixedSeconds || RunwayIQ.OP_STATE.speed;
    nextSimTime = RunwayIQ.BOARD_SIM_TIME + seconds;
    try {
      RunwayIQ.replanOperations(nextSimTime);
    } catch (error) {
      RunwayIQ.showOperationToast("Could not advance SIM: " + (error.message || error), true);
      return;
    }
    RunwayIQ.BOARD_SIM_TIME = nextSimTime;
    RunwayIQ.finishOperation(session, { ok: true, action: "SIM step", startSec: nextSimTime - seconds });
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
    RunwayIQ.bindBoardRoleDisclosure();
    RunwayIQ.renderCurrentBoard();
    RunwayIQ.bindDemoRoleButton("#sign-in-observer", "observer");
    RunwayIQ.bindDemoRoleButton("#sign-in-pilot", "pilot.6E442");
    RunwayIQ.bindDemoRoleButton("#sign-in-atco", "atco");
    RunwayIQ.bindDemoRoleButton("#sign-in-admin", "admin");
    RunwayIQ.handleDemoSignOut();
    RunwayIQ.handleDemoSimulationStep(stepButton);
    RunwayIQ.handleDemoSimulationStep(document.querySelector("#sim-step-minute"), 60);
    RunwayIQ.initializeStage4Controls();
    RunwayIQ.renderRoleInterface();
  } catch (error) {
    RunwayIQ.boardMessage("Dashboard could not load: " + (error.message || error));
  }
};

RunwayIQ.initializeBoard();
