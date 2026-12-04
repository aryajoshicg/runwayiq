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
  } catch (error) {
    RunwayIQ.boardMessage("Dashboard could not load: " + (error.message || error));
  }
  if (stepButton !== null) {
    stepButton.addEventListener("click", function () {
      RunwayIQ.BOARD_SIM_TIME += 1;
      try {
        RunwayIQ.renderCurrentBoard();
      } catch (error) {
        RunwayIQ.boardMessage("Dashboard could not update: " + (error.message || error));
      }
    });
  }
};

RunwayIQ.initializeBoard();
