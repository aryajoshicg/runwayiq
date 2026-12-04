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
  var wholeMinutes = RunwayIQ.floorNumber(minutes);
  var seconds = RunwayIQ.floorNumber((minutes - wholeMinutes) * 60);
  if (seconds < 0) seconds = 0;
  if (seconds < 10) return wholeMinutes + "m 0" + seconds + "s";
  return wholeMinutes + "m " + seconds + "s";
};

RunwayIQ.formatBoardCountdown = function formatBoardCountdown(seconds) {
  var wholeMinutes = RunwayIQ.floorNumber(seconds / 60);
  var remainingSeconds = seconds % 60;
  if (remainingSeconds < 10) return wholeMinutes + ":0" + remainingSeconds;
  return wholeMinutes + ":" + remainingSeconds;
};

RunwayIQ.makeBoardParagraph = function makeBoardParagraph(className, text) {
  var paragraph = document.createElement("p");
  paragraph.classList.add(className);
  paragraph.textContent = text;
  return paragraph;
};

RunwayIQ.getBoardStatusClass = function getBoardStatusClass(status) {
  if (status === "OK") return "status-ok";
  if (status === "WATCH" || status === "MIN FUEL") return "status-warn";
  if (status === "MAYDAY FUEL" || status === "MAYDAY" || status === "MEDICAL") return "status-mayday";
  return "status-danger";
};

RunwayIQ.makeFlightCard = function makeFlightCard(flight) {
  var card = document.createElement("li");
  var heading = document.createElement("h3");
  var code = document.createElement("span");
  var rank = document.createElement("span");
  var status = document.createElement("p");
  var detail;
  var statusClass = flight.operation === "LAND" ? RunwayIQ.getBoardStatusClass(flight.statusText) : "status-ok";

  card.classList.add("flight-card");
  heading.classList.add("flight-heading");
  code.classList.add("flight-code");
  code.textContent = flight.id;
  heading.appendChild(code);
  rank.textContent = " · Rank " + flight.rank;
  heading.appendChild(rank);

  status.classList.add("flight-status");
  status.classList.add(statusClass);
  status.textContent = flight.operation === "LAND" ? flight.statusText + " · " + flight.tier : "Ready";

  if (flight.operation === "LAND") {
    detail = RunwayIQ.makeBoardParagraph("flight-detail",
      flight.wake + " " + flight.operation + " · " +
      RunwayIQ.secondsToHM(flight.startSec) + "–" + RunwayIQ.secondsToHM(flight.endSec) +
      " · Wait " + RunwayIQ.formatBoardDuration(flight.waitMin) + " · " +
      "Fuel now " + RunwayIQ.formatBoardDuration(flight.fuelAtNow) + " · " +
      "at slot " + RunwayIQ.formatBoardDuration(flight.fuelAtStart) + " (" + flight.fuelStatusAtStart + ")");
  } else {
    detail = RunwayIQ.makeBoardParagraph("flight-detail",
      flight.wake + " " + flight.operation + " · " +
      RunwayIQ.secondsToHM(flight.startSec) + "–" + RunwayIQ.secondsToHM(flight.endSec) +
      " · Wait " + RunwayIQ.formatBoardDuration(flight.waitMin));
  }

  card.appendChild(heading);
  card.appendChild(status);
  card.appendChild(detail);
  return card;
};

RunwayIQ.renderFlightQueue = function renderFlightQueue(selector, flights) {
  var container = document.querySelector(selector);
  var i;
  if (container === null) return;
  container.textContent = "";
  if (flights.length === 0) {
    var empty = document.createElement("li");
    empty.classList.add("empty-state");
    empty.textContent = "No flights are waiting in this queue.";
    container.appendChild(empty);
    return;
  }
  for (i = 0; i < flights.length; i++) {
    container.appendChild(RunwayIQ.makeFlightCard(flights[i]));
  }
};

RunwayIQ.renderBoardState = function renderBoardState(state) {
  var simTime = document.querySelector("#sim-time");
  var arrivalsCount = document.querySelector("#arrival-count");
  var departuresCount = document.querySelector("#departure-count");
  var runwayState = document.querySelector("#runway-state");
  var runwayFlight = document.querySelector("#runway-flight");
  var runwaySlot = document.querySelector("#runway-slot");
  var runwayCountdown = document.querySelector("#runway-countdown");
  var runwayNext = document.querySelector("#runway-next");
  var queueKpi = document.querySelector("#kpi-queue");
  var averageKpi = document.querySelector("#kpi-average");
  var maximumKpi = document.querySelector("#kpi-maximum");
  var alertKpi = document.querySelector("#kpi-alerts");
  var active = state.activeSlot;
  var next = state.nextSlot;
  var runwayMessage;

  if (simTime !== null) simTime.textContent = state.clockText;
  if (arrivalsCount !== null) arrivalsCount.textContent = "" + state.arrivals.length;
  if (departuresCount !== null) departuresCount.textContent = "" + state.departures.length;
  if (runwayState !== null) runwayState.textContent = active === null ? "Clear" : "Occupied";
  if (runwayFlight !== null) runwayFlight.textContent = active === null ? "No active movement" : active.id;
  if (runwaySlot !== null) {
    runwaySlot.textContent = active === null ? "No aircraft is on the runway." :
      active.operation + " · " + active.wake + " · " +
      RunwayIQ.secondsToHM(active.startSec) + "–" + RunwayIQ.secondsToHM(active.endSec);
  }
  if (runwayCountdown !== null) {
    if (active !== null) runwayCountdown.textContent = "Runway free in " + RunwayIQ.formatBoardCountdown(state.runwayCountdownSec);
    else if (next !== null) runwayCountdown.textContent = "Next slot in " + RunwayIQ.formatBoardCountdown(state.runwayCountdownSec);
    else runwayCountdown.textContent = "No movement scheduled";
  }
  if (runwayNext !== null) {
    runwayNext.textContent = next === null ? "No next slot" :
      next.id + " · " + next.operation + " · " + RunwayIQ.secondsToHM(next.startSec) + "–" + RunwayIQ.secondsToHM(next.endSec);
  }

  if (queueKpi !== null) queueKpi.textContent = "" + state.queueCount;
  if (averageKpi !== null) averageKpi.textContent = RunwayIQ.formatBoardDuration(state.averageWaitMin);
  if (maximumKpi !== null) maximumKpi.textContent = RunwayIQ.formatBoardDuration(state.maximumWaitMin);
  if (alertKpi !== null) alertKpi.textContent = "" + state.alertCount;

  RunwayIQ.renderFlightQueue("#arrival-queue", state.arrivals);
  RunwayIQ.renderFlightQueue("#departure-queue", state.departures);
  runwayMessage = "Manual preview · " + state.waitFormula + " Slot ranges: " + state.slotRangeText + ". " + state.fuelThresholdText;
  RunwayIQ.boardMessage(runwayMessage);
};

RunwayIQ.renderCurrentBoard = function renderCurrentBoard() {
  var state = RunwayIQ.createBoardState(RunwayIQ.BOARD_SIM_TIME,
    RunwayIQ.BOARD_FLIGHTS,
    RunwayIQ.BASELINE.existingSlots,
    RunwayIQ.BOARD_SCHEDULE);
  RunwayIQ.renderBoardState(state);
};

RunwayIQ.setBoardSectionVisible = function setBoardSectionVisible(selector, visible) {
  var element = document.querySelector(selector);
  if (element === null) return;
  if (visible) element.classList.remove("is-hidden");
  else element.classList.add("is-hidden");
};

RunwayIQ.renderPilotSummary = function renderPilotSummary(session) {
  var flightNode = document.querySelector("#pilot-flight");
  var slotNode = document.querySelector("#pilot-slot");
  var statusNode = document.querySelector("#pilot-status");
  var flight = RunwayIQ.findFlightById(RunwayIQ.BOARD_FLIGHTS, session.flightId);
  var slot = null;
  var currentFuel;
  var projectedFuel;
  var phase;
  var i;

  for (i = 0; i < RunwayIQ.BOARD_SCHEDULE.schedule.length; i++) {
    if (RunwayIQ.BOARD_SCHEDULE.schedule[i].id === session.flightId) {
      slot = RunwayIQ.BOARD_SCHEDULE.schedule[i];
    }
  }
  if (flight === null || slot === null) {
    if (flightNode !== null) flightNode.textContent = "Assigned flight unavailable";
    if (slotNode !== null) slotNode.textContent = "No slot is available";
    if (statusNode !== null) statusNode.textContent = "No current status";
    return;
  }

  currentFuel = RunwayIQ.getFuelAtSimTime(flight, RunwayIQ.BOARD_SIM_TIME);
  projectedFuel = RunwayIQ.getProjectedFuelAtStart(flight, RunwayIQ.BOARD_SCHEDULE.simTimeSec, slot.startSec);
  if (flightNode !== null) flightNode.textContent = flight.id;
  if (slotNode !== null) {
    slotNode.textContent = flight.operation + " · " + flight.wake + " · " +
      RunwayIQ.secondsToHM(slot.startSec) + "–" + RunwayIQ.secondsToHM(slot.endSec);
  }
  if (statusNode !== null) {
    if (RunwayIQ.BOARD_SIM_TIME >= slot.endSec) phase = "Slot completed";
    else if (RunwayIQ.BOARD_SIM_TIME >= slot.startSec) phase = "Slot in progress";
    else phase = "Awaiting slot";
    if (phase === "Slot completed") {
      statusNode.textContent = "Slot completed · " + RunwayIQ.getFuelStatus(flight, projectedFuel) + " at booked start";
    } else {
      statusNode.textContent = phase + " · " + RunwayIQ.getFuelStatus(flight, currentFuel) + " now · " +
        RunwayIQ.formatBoardDuration(currentFuel) + " · reserve " + RunwayIQ.getReserveMinutes(flight.wake) +
        " min · " + RunwayIQ.getFuelStatus(flight, projectedFuel) + " at booked start";
    }
  }
};

RunwayIQ.renderAuditPanel = function renderAuditPanel() {
  var list = document.querySelector("#audit-list");
  var entries = RunwayIQ.getDemoAuditLog();
  var item;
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
  for (i = 0; i < entries.length; i++) {
    item = document.createElement("li");
    item.textContent = entries[i].userId + " · " + entries[i].role + " · " +
      RunwayIQ.secondsToClock(entries[i].simTimeSec) + " SIM · " + entries[i].action;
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
    { selector: "#sign-in-supervisor", role: "Supervisor" },
    { selector: "#sign-in-admin", role: "Admin" }
  ];
  var i;
  var button;
  var canViewPilot;

  RunwayIQ.setBoardSectionVisible("#audit-panel", false);
  if (session === null) {
    if (userNode !== null) userNode.textContent = "Guest";
    if (roleNode !== null) roleNode.textContent = "Observer · read-only";
    if (messageNode !== null) messageNode.textContent = "Signed out. Viewing the board as a read-only observer.";
    if (signOut !== null) signOut.classList.add("is-hidden");
    RunwayIQ.setBoardSectionVisible("#board-dashboard", true);
    RunwayIQ.setBoardSectionVisible("#pilot-summary", false);
    RunwayIQ.setBoardSectionVisible("#sim-step", false);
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
    RunwayIQ.setBoardSectionVisible("#sim-step", RunwayIQ.canRole(session.role, "advanceSimulation"));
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
      RunwayIQ.recordDemoAudit(previous.userId, previous.role, RunwayIQ.BOARD_SIM_TIME, "role switch");
      RunwayIQ.recordDemoAudit(next.userId, next.role, RunwayIQ.BOARD_SIM_TIME, "sign in");
    }
    RunwayIQ.renderRoleInterface();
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
    RunwayIQ.renderRoleInterface();
  });
};

RunwayIQ.handleDemoSimulationStep = function handleDemoSimulationStep(button) {
  if (button === null) return;
  button.addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    var previousSimTime = RunwayIQ.BOARD_SIM_TIME;
    if (session === null || !RunwayIQ.canRole(session.role, "advanceSimulation")) {
      RunwayIQ.boardMessage("Sign in as Supervisor or Admin to advance SIM.");
      return;
    }
    RunwayIQ.BOARD_SIM_TIME += 1;
    try {
      RunwayIQ.renderCurrentBoard();
    } catch (error) {
      RunwayIQ.BOARD_SIM_TIME = previousSimTime;
      RunwayIQ.boardMessage("Dashboard could not update: " + (error.message || error));
      return;
    }
    RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME, "SIM step");
    RunwayIQ.renderRoleInterface();
  });
};

RunwayIQ.initializeBoard = function initializeBoard() {
  var stepButton = document.querySelector("#sim-step");
  RunwayIQ.BOARD_SIM_TIME = RunwayIQ.BASELINE.simTimeSec;
  try {
    RunwayIQ.BOARD_FLIGHTS = RunwayIQ.cloneFlights(RunwayIQ.BASELINE.flights);
    RunwayIQ.BOARD_SCHEDULE = RunwayIQ.scheduleFlights(RunwayIQ.BOARD_FLIGHTS, {
      simTimeSec: RunwayIQ.BASELINE.simTimeSec,
      existingSlots: RunwayIQ.BASELINE.existingSlots,
      strategy: "RUNWAYIQ"
    });
    RunwayIQ.renderCurrentBoard();
    RunwayIQ.bindDemoRoleButton("#sign-in-observer", "observer");
    RunwayIQ.bindDemoRoleButton("#sign-in-pilot", "pilot.6E442");
    RunwayIQ.bindDemoRoleButton("#sign-in-atco", "atco");
    RunwayIQ.bindDemoRoleButton("#sign-in-supervisor", "supervisor");
    RunwayIQ.bindDemoRoleButton("#sign-in-admin", "admin");
    RunwayIQ.handleDemoSignOut();
    RunwayIQ.handleDemoSimulationStep(stepButton);
    RunwayIQ.renderRoleInterface();
  } catch (error) {
    RunwayIQ.boardMessage("Dashboard could not load: " + (error.message || error));
  }
};

RunwayIQ.initializeBoard();
