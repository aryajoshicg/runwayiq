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

RunwayIQ.formatSlotClock = function formatSlotClock(seconds) {
  return seconds % 60 === 0 ? RunwayIQ.secondsToHM(seconds) : RunwayIQ.secondsToClock(seconds);
};

RunwayIQ.describeBoardSlot = function describeBoardSlot(slot) {
  if (slot === null) return null;
  var view = RunwayIQ.cloneSlots([slot])[0];
  view.startText = RunwayIQ.formatSlotClock(slot.startSec);
  view.endText = RunwayIQ.formatSlotClock(slot.endSec);
  return view;
};

RunwayIQ.getWorseFuelStatus = function getWorseFuelStatus(nowStatus, slotStatus) {
  var statuses = ["OK", "WATCH", "MIN FUEL", "MAYDAY FUEL"];
  return statuses.indexOf(slotStatus) > statuses.indexOf(nowStatus) ? slotStatus : nowStatus;
};

RunwayIQ.getBoardAlerts = function getBoardAlerts(now, flights, result) {
  var alerts = [];
  var slot;
  var flight;
  var nowStatus;
  var slotStatus;
  var status;
  var i;
  for (i = 0; i < result.schedule.length; i++) {
    slot = result.schedule[i];
    if (slot.endSec <= now) continue;
    flight = RunwayIQ.findFlightById(flights, slot.id);
    if (flight === null) continue;

    if (flight.operation === "LAND") {
      // Once movement starts, use the booked fuel instead of accruing queue burn.
      nowStatus = RunwayIQ.getFuelStatus(flight, RunwayIQ.getFuelAtSimTime(flight, now < slot.startSec ? now : slot.startSec));
      slotStatus = RunwayIQ.getFuelStatus(flight, RunwayIQ.getFuelAtSimTime(flight, slot.startSec));
      status = RunwayIQ.getWorseFuelStatus(nowStatus, slotStatus);
      if (status !== "OK") {
        alerts.push({
          alertId: "FUEL:" + flight.id,
          type: status,
          flightId: flight.id,
          message: flight.id + " · " + status + (now < slot.startSec && status !== nowStatus ? " at slot" : "") +
            (status === "MAYDAY FUEL" ? (RunwayIQ.canDivert(flight, RunwayIQ.getFuelAtSimTime(flight, now))
              ? " · Alternate reachable with reserve" : " · Alternate cannot be reached with reserve") : "")
        });
      }
    }
    if (flight.emergencyType === "MAYDAY" || flight.emergencyType === "MEDICAL") {
      alerts.push({
        alertId: "EMERGENCY:" + flight.id,
        type: flight.emergencyType,
        flightId: flight.id,
        message: flight.id + " · " + flight.emergencyType + " declared"
      });
    } else if (slot.details && slot.details.tier === "OVERWAIT_TAKEOFF") {
      alerts.push({
        alertId: "OVERWAIT:" + flight.id,
        type: "OVERWAIT_TAKEOFF",
        flightId: flight.id,
        message: flight.id + " · takeoff wait priority"
      });
    }
  }
  return alerts;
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
  var alerts;
  var pending;
  var flight;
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
      startText: RunwayIQ.formatSlotClock(entry.startSec),
      endText: RunwayIQ.formatSlotClock(entry.endSec),
      durationMin: entry.durationMin,
      rank: rank,
      score: entry.details ? entry.details.score : 0,
      waitMin: waitMin,
      tier: entry.details ? entry.details.tier : "NORMAL",
      statusText: "Ready",
      badgeText: "Ready"
    };
    if (flight.operation === "LAND") {
      pending.fuelAtNow = fuelAtNow;
      pending.fuelStatus = RunwayIQ.getFuelStatus(flight, fuelAtNow);
      pending.fuelAtStart = fuelAtStart;
      pending.fuelStatusAtStart = RunwayIQ.getFuelStatus(flight, fuelAtStart);
      pending.reserveMin = RunwayIQ.getReserveMinutes(flight.wake);
      pending.statusText = pending.fuelStatus;
      pending.badgeText = RunwayIQ.getWorseFuelStatus(pending.fuelStatus, pending.fuelStatusAtStart);
    }
    if (pending.tier === "MAYDAY" || pending.tier === "MEDICAL") pending.badgeText = pending.tier;
    if (pending.tier === "OVERWAIT_TAKEOFF") pending.badgeText = "OVERWAIT TAKEOFF";
    queueCount += 1;
    waitTotal += waitMin;
    if (waitMin > maximumWait) maximumWait = waitMin;
    if (flight.operation === "LAND") arrivals.push(pending);
    else departures.push(pending);
  }

  alerts = RunwayIQ.getBoardAlerts(now, flights, result);
  state = {
    simTimeSec: now,
    clockText: RunwayIQ.secondsToClock(now),
    activeSlot: RunwayIQ.describeBoardSlot(activeSlot),
    runwayState: activeSlot === null ? "CLEAR" : "OCCUPIED",
    runwayCountdownSec: 0,
    nextSlot: RunwayIQ.describeBoardSlot(nextSlot),
    arrivals: arrivals,
    departures: departures,
    queueCount: queueCount,
    averageWaitMin: queueCount === 0 ? 0 : waitTotal / queueCount,
    maximumWaitMin: maximumWait,
    alerts: alerts,
    alertCount: alerts.length,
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
