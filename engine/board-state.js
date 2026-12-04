/*
 * Stage 2 dashboard projection. This file contains no browser code.
 * It turns one Stage 1 schedule into the state shown by the Flow Board.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.findFlightById = function findFlightById(flights, id) {
  var i;
  for (i = 0; i < flights.length; i++) {
    if (flights[i].id === id) return flights[i];
  }
  return null;
};

RunwayIQ.getBoardSlotRangeText = function getBoardSlotRangeText() {
  var operations = ["LAND", "TAKEOFF"];
  var wakes = ["LIGHT", "MEDIUM", "HEAVY", "SUPER"];
  var op;
  var wake;
  var duration;
  var minimum;
  var maximum;
  var ranges = [];
  var i;
  var j;
  for (i = 0; i < operations.length; i++) {
    op = operations[i];
    minimum = 1000000;
    maximum = 0;
    for (j = 0; j < wakes.length; j++) {
      wake = wakes[j];
      duration = RunwayIQ.getOperationDurationMinutes(op, wake);
      if (duration < minimum) minimum = duration;
      if (duration > maximum) maximum = duration;
    }
    ranges.push(op + " " + minimum + "–" + maximum + " min");
  }
  return ranges[0] + "; " + ranges[1];
};

RunwayIQ.getBoardFuelThresholdText = function getBoardFuelThresholdText() {
  var thresholds = RunwayIQ.CONFIG.FUEL_THRESHOLDS;
  var wakes = ["LIGHT", "MEDIUM", "HEAVY", "SUPER"];
  var parts = [];
  var i;
  for (i = 0; i < wakes.length; i++) {
    parts.push(wakes[i] + " reserve " + RunwayIQ.getReserveMinutes(wakes[i]) + " min");
  }
  return "OK ≥" + thresholds.OK_MIN + " min; WATCH ≥" + thresholds.WATCH_MIN + " min and below OK (except at reserve); MIN FUEL at reserve or above reserve below " + thresholds.WATCH_MIN + "; MAYDAY FUEL below reserve. " + parts[0] + ", " + parts[1] + ", " + parts[2] + ", " + parts[3] + ".";
};

RunwayIQ.createBoardState = function createBoardState(simTimeSec, inputFlights, inputSlots, fixedScheduleResult) {
  var now = simTimeSec;
  var flights = inputFlights || RunwayIQ.BASELINE.flights;
  var slots = inputSlots || RunwayIQ.BASELINE.existingSlots;
  var result;
  var allSlots;
  var activeSlot = null;
  var nextSlot = null;
  var arrivals = [];
  var departures = [];
  var queueCount = 0;
  var waitTotal = 0;
  var maximumWait = 0;
  var alertCount = 0;
  var pending;
  var flight;
  var activeFlight;
  var entry;
  var fuelAtNow;
  var fuelAtStart;
  var waitMin;
  var rank = 0;
  var i;
  var state;
  var bookingTime;

  if (typeof now !== "number") now = RunwayIQ.BASELINE.simTimeSec;
  result = fixedScheduleResult;
  if (result === undefined || result === null) {
    result = RunwayIQ.scheduleFlights(flights, {
      simTimeSec: RunwayIQ.BASELINE.simTimeSec,
      existingSlots: slots,
      strategy: "RUNWAYIQ"
    });
  }
  allSlots = result.schedule;
  bookingTime = result.simTimeSec;

  for (i = 0; i < allSlots.length; i++) {
    entry = allSlots[i];
    if (entry.startSec <= now && now < entry.endSec) {
      activeSlot = entry;
    } else if (entry.startSec > now && nextSlot === null) {
      nextSlot = entry;
    }
  }

  if (activeSlot !== null) {
    activeFlight = RunwayIQ.findFlightById(flights, activeSlot.id);
    if (activeFlight !== null) {
      if (activeFlight.operation === "LAND") {
        fuelAtNow = RunwayIQ.getFuelAtSimTime(activeFlight, now);
        fuelAtStart = RunwayIQ.getFuelStatus(activeFlight, fuelAtNow);
        if (fuelAtStart === "WATCH" || fuelAtStart === "MIN FUEL" || fuelAtStart === "MAYDAY FUEL") alertCount += 1;
      }
      if (activeSlot.details && (activeSlot.details.tier === "MAYDAY" || activeSlot.details.tier === "MEDICAL" ||
          activeSlot.details.tier === "MAYDAY_FUEL" || activeSlot.details.tier === "OVERWAIT_TAKEOFF")) {
        if (activeFlight.operation !== "LAND" || (fuelAtStart !== "WATCH" && fuelAtStart !== "MIN FUEL" && fuelAtStart !== "MAYDAY FUEL")) {
          alertCount += 1;
        }
      }
    }
  }

  for (i = 0; i < allSlots.length; i++) {
    entry = allSlots[i];
    if (typeof entry.requestTimeSec !== "number" || entry.startSec <= now) continue;
    flight = RunwayIQ.findFlightById(flights, entry.id);
    if (flight === null) continue;

    rank += 1;
    waitMin = RunwayIQ.getWaitMinutes(flight, now);
    if (flight.operation === "LAND") {
      fuelAtNow = RunwayIQ.getFuelAtSimTime(flight, now);
      fuelAtStart = RunwayIQ.getProjectedFuelAtStart(flight, bookingTime, entry.startSec);
    } else {
      fuelAtNow = null;
      fuelAtStart = null;
    }
    pending = {
      id: flight.id,
      operation: flight.operation,
      wake: flight.wake,
      requestTimeSec: flight.requestTimeSec,
      startSec: entry.startSec,
      endSec: entry.endSec,
      durationMin: entry.durationMin,
      rank: rank,
      score: entry.details ? entry.details.score : 0,
      waitMin: waitMin,
      tier: entry.details ? entry.details.tier : "NORMAL",
      statusText: flight.operation === "LAND" ? RunwayIQ.getFuelStatus(flight, fuelAtNow) : "Ready"
    };
    if (flight.operation === "LAND") {
      pending.fuelAtNow = fuelAtNow;
      pending.fuelStatus = RunwayIQ.getFuelStatus(flight, fuelAtNow);
      pending.fuelAtStart = fuelAtStart;
      pending.fuelStatusAtStart = RunwayIQ.getFuelStatus(flight, fuelAtStart);
      pending.reserveMin = RunwayIQ.getReserveMinutes(flight.wake);
      if (pending.fuelStatus === "WATCH" || pending.fuelStatus === "MIN FUEL" || pending.fuelStatus === "MAYDAY FUEL" ||
          pending.tier === "MAYDAY" || pending.tier === "MEDICAL" || pending.tier === "MAYDAY_FUEL" || pending.tier === "OVERWAIT_TAKEOFF") {
        alertCount += 1;
      }
    } else if (pending.tier === "MAYDAY" || pending.tier === "MEDICAL" || pending.tier === "OVERWAIT_TAKEOFF") {
      alertCount += 1;
    }
    queueCount += 1;
    waitTotal += waitMin;
    if (waitMin > maximumWait) maximumWait = waitMin;
    if (flight.operation === "LAND") arrivals.push(pending);
    else departures.push(pending);
  }

  state = {
    simTimeSec: now,
    clockText: RunwayIQ.secondsToClock(now),
    activeSlot: activeSlot,
    runwayState: activeSlot === null ? "CLEAR" : "OCCUPIED",
    runwayCountdownSec: 0,
    nextSlot: nextSlot,
    arrivals: arrivals,
    departures: departures,
    queueCount: queueCount,
    averageWaitMin: queueCount === 0 ? 0 : waitTotal / queueCount,
    maximumWaitMin: maximumWait,
    alertCount: alertCount,
    waitFormula: "Live wait = SIM time − request time, clamped at 0.",
    slotRangeText: RunwayIQ.getBoardSlotRangeText(),
    fuelThresholdText: RunwayIQ.getBoardFuelThresholdText()
  };

  if (activeSlot !== null) {
    state.runwayCountdownSec = activeSlot.endSec - now;
  } else if (nextSlot !== null) {
    state.runwayCountdownSec = nextSlot.startSec - now;
  }
  return state;
};
