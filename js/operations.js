/*
 * Stage 4+ operation state and scheduling glue. All state is in memory and all
 * runway bookings still come from the Stage 1 scheduler.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.OP_STATE = null;

RunwayIQ.initializeOperations = function initializeOperations(flights, simTimeSec, existingSlots) {
  var copiedFlights = RunwayIQ.cloneFlights(flights);
  var scheduleResult = RunwayIQ.scheduleFlights(copiedFlights, {
    simTimeSec: simTimeSec,
    existingSlots: existingSlots,
    closures: [],
    overrides: [],
    strategy: "RUNWAYIQ",
    requireDiversionApproval: true
  });
  var usedIds = [];
  var i;
  for (i = 0; i < copiedFlights.length; i++) usedIds.push(copiedFlights[i].id);
  for (i = 0; i < existingSlots.length; i++) {
    usedIds.push(existingSlots[i].id || existingSlots[i].flightId);
  }
  RunwayIQ.BOARD_RUNWAY_DIRECTION = RunwayIQ.CONFIG.DEFAULT_RUNWAY_DIRECTION || "09";
  RunwayIQ.OP_STATE = {
    flights: copiedFlights,
    scheduleResult: scheduleResult,
    usedFlightIds: usedIds,
    alerts: [],
    pendingDiversions: [],
    closures: [],
    nextClosureId: 1,
    overrides: [],
    speed: 1
  };
  RunwayIQ.applyOperationSchedule(scheduleResult);
  return RunwayIQ.OP_STATE;
};

RunwayIQ.syncOperationAliases = function syncOperationAliases() {
  if (RunwayIQ.OP_STATE === null) return;
  RunwayIQ.BOARD_FLIGHTS = RunwayIQ.OP_STATE.flights;
  RunwayIQ.BOARD_SCHEDULE = RunwayIQ.OP_STATE.scheduleResult;
};

RunwayIQ.findOperationFlight = function findOperationFlight(flightId) {
  if (RunwayIQ.OP_STATE === null) return null;
  return RunwayIQ.findFlightById(RunwayIQ.OP_STATE.flights, flightId);
};

RunwayIQ.findOperationSlot = function findOperationSlot(flightId) {
  var schedule;
  var i;
  if (RunwayIQ.OP_STATE === null) return null;
  schedule = RunwayIQ.OP_STATE.scheduleResult.schedule;
  for (i = 0; i < schedule.length; i++) {
    if (schedule[i].id === flightId) return schedule[i];
  }
  return null;
};

RunwayIQ.findOperationAlert = function findOperationAlert(alertId) {
  var i;
  if (RunwayIQ.OP_STATE === null) return null;
  for (i = 0; i < RunwayIQ.OP_STATE.alerts.length; i++) {
    if (RunwayIQ.OP_STATE.alerts[i].alertId === alertId) return RunwayIQ.OP_STATE.alerts[i];
  }
  return null;
};

RunwayIQ.hasOperationReason = function hasOperationReason(reason) {
  var i;
  var character;
  if (typeof reason !== "string") return false;
  for (i = 0; i < reason.length; i++) {
    character = reason[i];
    if (character !== " " && character !== "\t" && character !== "\n" && character !== "\r") return true;
  }
  return false;
};

RunwayIQ.isAlphanumericUpper = function isAlphanumericUpper(text) {
  var allowed = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  var i;
  if (typeof text !== "string" || text === "") return false;
  for (i = 0; i < text.length; i++) {
    if (allowed.indexOf(text[i]) < 0) return false;
  }
  return true;
};

RunwayIQ.isWholeNumber = function isWholeNumber(num) {
  return typeof num === "number" && !isNaN(num) && isFinite(num) && num % 1 === 0;
};

RunwayIQ.refreshOperationAlerts = function refreshOperationAlerts(simTimeSec, boardAlerts) {
  var state = RunwayIQ.OP_STATE;
  var alerts;
  var incoming;
  var alertId;
  var stored;
  var seen = [];
  var i;
  if (state === null) return;
  alerts = (boardAlerts || RunwayIQ.getBoardAlerts(simTimeSec, state.flights, state.scheduleResult)).slice();
  for (i = 0; i < state.scheduleResult.alerts.length; i++) {
    incoming = state.scheduleResult.alerts[i];
    if (incoming.type === "UNSCHEDULED") alerts.push(incoming);
  }
  for (i = 0; i < alerts.length; i++) {
    incoming = alerts[i];
    alertId = incoming.alertId || incoming.type + ":" + incoming.flightId;
    stored = RunwayIQ.findOperationAlert(alertId);
    if (stored === null) {
      stored = { alertId: alertId, flightId: incoming.flightId };
      state.alerts.push(stored);
    }
    if (!stored.active || stored.type !== incoming.type) {
      stored.acknowledged = false;
      stored.simTimeSec = simTimeSec;
    }
    stored.type = incoming.type;
    stored.message = incoming.message;
    stored.active = true;
    seen.push(stored.alertId);
  }
  for (i = 0; i < state.alerts.length; i++) {
    stored = state.alerts[i];
    if (seen.indexOf(stored.alertId) < 0) stored.active = false;
  }
};

RunwayIQ.getOperationAlerts = function getOperationAlerts(simTimeSec, boardAlerts) {
  var alerts = [];
  var alert;
  var i;
  if (RunwayIQ.OP_STATE === null) return alerts;
  RunwayIQ.refreshOperationAlerts(simTimeSec, boardAlerts);
  for (i = 0; i < RunwayIQ.OP_STATE.alerts.length; i++) {
    alert = RunwayIQ.OP_STATE.alerts[i];
    if (!alert.active) continue;
    alerts.push({
      alertId: alert.alertId,
      type: alert.type,
      flightId: alert.flightId,
      message: alert.message,
      simTimeSec: alert.simTimeSec,
      acknowledged: alert.acknowledged
    });
  }
  return alerts.sort(function (first, second) {
    return RunwayIQ.ALERT_SEVERITY[first.type].rank - RunwayIQ.ALERT_SEVERITY[second.type].rank;
  });
};

RunwayIQ.getOperationQueue = function getOperationQueue(simTimeSec) {
  var state = RunwayIQ.OP_STATE;
  var schedule = state.scheduleResult.schedule;
  var lockedSlots = [];
  var lockedIds = [];
  var pendingFlights = [];
  var slot;
  var i;
  for (i = 0; i < schedule.length; i++) {
    slot = schedule[i];
    if (slot.startSec <= simTimeSec || typeof slot.requestTimeSec !== "number") {
      lockedSlots.push(slot);
      lockedIds.push(slot.id);
    }
  }
  for (i = 0; i < state.flights.length; i++) {
    if (lockedIds.indexOf(state.flights[i].id) < 0) pendingFlights.push(state.flights[i]);
  }
  return { flights: pendingFlights, lockedSlots: lockedSlots, lockedIds: lockedIds };
};

RunwayIQ.pruneOperationOverrides = function pruneOperationOverrides(pendingFlights) {
  var state = RunwayIQ.OP_STATE;
  var pendingIds = [];
  var kept = [];
  var i;
  var rule;
  if (!state || !state.overrides) return;
  for (i = 0; i < pendingFlights.length; i++) {
    pendingIds.push(pendingFlights[i].id);
  }
  for (i = 0; i < state.overrides.length; i++) {
    rule = state.overrides[i];
    if (pendingIds.indexOf(rule.earlierId) >= 0 && pendingIds.indexOf(rule.laterId) >= 0) {
      kept.push(rule);
    }
  }
  state.overrides = kept;
};

RunwayIQ.replanOperations = function replanOperations(simTimeSec, takeNextId) {
  var state = RunwayIQ.OP_STATE;
  var queue = RunwayIQ.getOperationQueue(simTimeSec);
  var result;
  var next;
  RunwayIQ.pruneOperationOverrides(queue.flights);
  result = RunwayIQ.scheduleFlights(queue.flights, {
    simTimeSec: simTimeSec,
    existingSlots: queue.lockedSlots,
    closures: state.closures,
    overrides: state.overrides,
    strategy: "RUNWAYIQ",
    requireDiversionApproval: true
  });
  next = result.schedule[queue.lockedSlots.length];
  if (takeNextId && (!next || next.id !== takeNextId)) {
    return { ok: false, message: next ? next.id + " has the next slot under engine priority." : "No next slot is available." };
  }
  RunwayIQ.applyOperationSchedule(result);
  return { ok: true };
};

RunwayIQ.applyOperationSchedule = function applyOperationSchedule(result) {
  var state = RunwayIQ.OP_STATE;
  var i;
  var alert;
  state.scheduleResult = result;
  for (i = 0; i < result.diverted.length; i++) {
    RunwayIQ.removeOperationFlight(result.diverted[i].id);
  }
  for (i = 0; i < result.alerts.length; i++) {
    alert = result.alerts[i];
    if (alert.type === "DIVERTED") state.pendingDiversions.push(alert);
  }
  RunwayIQ.syncOperationAliases();
  RunwayIQ.refreshOperationAlerts(result.simTimeSec);
};

RunwayIQ.removeOperationFlight = function removeOperationFlight(flightId) {
  var flights = RunwayIQ.OP_STATE.flights;
  var i;
  for (i = 0; i < flights.length; i++) {
    if (flights[i].id === flightId) {
      flights.splice(i, 1);
      return;
    }
  }
};

RunwayIQ.isUniqueOperationFlightId = function isUniqueOperationFlightId(id) {
  var i;
  if (!RunwayIQ.isAlphanumericUpper(id)) return false;
  for (i = 0; i < RunwayIQ.OP_STATE.usedFlightIds.length; i++) {
    if (RunwayIQ.OP_STATE.usedFlightIds[i] === id) return false;
  }
  return true;
};

RunwayIQ.parseOperationInteger = function parseOperationInteger(value, minimum) {
  var parsed = Number(value);
  if (typeof value !== "string" || value.trim() === "" || !RunwayIQ.isWholeNumber(parsed) || parsed < minimum) return null;
  return parsed;
};

RunwayIQ.addOperationFlight = function addOperationFlight(input, simTimeSec) {
  var flight;
  var operation;
  var wake;
  var fuel;
  var alternate;
  var passengers;
  var id;
  if (RunwayIQ.OP_STATE === null) return { ok: false, message: "Operations are not initialized." };
  id = typeof input.id === "string" ? input.id.trim().toUpperCase() : "";
  if (!RunwayIQ.isUniqueOperationFlightId(id)) {
    return { ok: false, message: "Enter a unique flight ID using uppercase letters and numbers." };
  }
  operation = input.operation;
  wake = input.wake;
  if (!RunwayIQ.CONFIG.DURATIONS_MIN[operation] || typeof RunwayIQ.CONFIG.DURATIONS_MIN[operation][wake] !== "number") {
    return { ok: false, message: "Choose a valid operation and aircraft size." };
  }
  flight = {
    id: id,
    operation: operation,
    wake: wake,
    requestTimeSec: simTimeSec,
    emergencyType: "NONE"
  };
  if (operation === "LAND") {
    fuel = RunwayIQ.parseOperationInteger(input.fuel, 1);
    alternate = RunwayIQ.parseOperationInteger(input.alternateMin, 1);
    if (fuel === null || alternate === null) return { ok: false, message: "Landing flights need positive fuel and alternate minutes." };
    flight.initialFuelMin = fuel;
    flight.alternateMin = alternate;
  }
  if (input.passengers !== "") {
    passengers = RunwayIQ.parseOperationInteger(input.passengers, 0);
    if (passengers === null) return { ok: false, message: "Passenger count must be a whole number of zero or more." };
    flight.passengers = passengers;
  }
  RunwayIQ.OP_STATE.flights.push(flight);
  RunwayIQ.OP_STATE.usedFlightIds.push(flight.id);
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: "add flight",
    targetId: flight.id,
    message: RunwayIQ.findOperationFlight(flight.id) === null ? flight.id + " diverted by the scheduler." :
      flight.id + " added to the simulation."
  };
};

RunwayIQ.emergencyRank = function emergencyRank(type) {
  if (type === "MAYDAY") return RunwayIQ.CONFIG.PRIORITY_TIERS.MAYDAY;
  if (type === "MEDICAL") return RunwayIQ.CONFIG.PRIORITY_TIERS.MEDICAL;
  return 0;
};

RunwayIQ.declareOperationEmergency = function declareOperationEmergency(flightId, type, reason, simTimeSec) {
  var flight = RunwayIQ.findOperationFlight(flightId);
  var slot = RunwayIQ.findOperationSlot(flightId);
  var currentRank;
  var newRank;
  if (flight === null) return { ok: false, message: "That flight is not in the current queue." };
  if (slot !== null && slot.endSec <= simTimeSec) return { ok: false, message: "Completed flights cannot receive a new declaration." };
  if (type !== "MAYDAY" && type !== "MEDICAL") return { ok: false, message: "Choose MAYDAY or MEDICAL." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the declaration." };
  currentRank = RunwayIQ.emergencyRank(flight.emergencyType);
  newRank = RunwayIQ.emergencyRank(type);
  if (currentRank > newRank) {
    return { ok: false, message: flight.emergencyType + " has higher priority and remains in effect." };
  }
  if (currentRank === newRank) return { ok: true, message: type + " is already declared for " + flightId + "." };
  flight.emergencyType = type;
  RunwayIQ.replanOperations(simTimeSec);
  return { ok: true, action: "declare " + type, targetId: flightId, reason: reason, message: type + " declared for " + flightId + "." };
};

RunwayIQ.goAroundOperationFlight = function goAroundOperationFlight(flightId, reason, simTimeSec) {
  var flight = RunwayIQ.findOperationFlight(flightId);
  var slot = RunwayIQ.findOperationSlot(flightId);
  var tier;
  if (flight === null || slot === null) return { ok: false, message: "That flight is not in the current sequence." };
  if (flight.operation !== "LAND") return { ok: false, message: "Go-around applies only to a landing flight." };
  if (slot.startSec <= simTimeSec) return { ok: false, message: "Only a waiting or approach landing can go around." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the go-around." };
  tier = RunwayIQ.getPriorityTier(flight, simTimeSec, slot.startSec);
  if (tier.name === "MAYDAY" || tier.name === "MAYDAY_FUEL") {
    return { ok: false, message: "This demo keeps a MAYDAY flight's runway priority. Review its next slot or diversion." };
  }
  flight.readyAfterSec = slot.endSec;
  RunwayIQ.replanOperations(simTimeSec);
  return { ok: true, action: "go around", targetId: flightId, reason: reason, message: flightId + " went around and will rejoin after its planned slot window." };
};

RunwayIQ.divertOperationFlight = function divertOperationFlight(flightId, reason, simTimeSec) {
  var flight = RunwayIQ.findOperationFlight(flightId);
  var slot = RunwayIQ.findOperationSlot(flightId);
  var currentFuel;
  if (flight === null) return { ok: false, message: "That flight is not in the current queue." };
  if (flight.operation !== "LAND") return { ok: false, message: "Only a landing flight can divert." };
  if (slot !== null && slot.startSec <= simTimeSec) return { ok: false, message: "Only a waiting landing can divert in this demo." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the diversion." };
  currentFuel = RunwayIQ.getFuelAtSimTime(flight, simTimeSec);
  if (!RunwayIQ.canDivert(flight, currentFuel)) return { ok: false, message: "Diversion is not reachable with reserve from current fuel." };
  RunwayIQ.removeOperationFlight(flightId);
  RunwayIQ.replanOperations(simTimeSec);
  return { ok: true, action: "divert", targetId: flightId, reason: reason, message: flightId + " diverted with reserve reachable." };
};

RunwayIQ.confirmTakeNext = function confirmTakeNext(flightId, reason, simTimeSec) {
  var flight = RunwayIQ.findOperationFlight(flightId);
  var slot = RunwayIQ.findOperationSlot(flightId);
  var projectedFuel;
  var replanned;
  if (flight === null || slot === null) return { ok: false, message: "That flight is not in the current sequence." };
  if (flight.operation !== "LAND" || slot.startSec <= simTimeSec) return { ok: false, message: "Take next applies only to a waiting landing." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason to take the next slot." };
  projectedFuel = RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, slot.startSec);
  if (RunwayIQ.getFuelStatus(flight, projectedFuel) !== "MAYDAY FUEL") {
    return { ok: false, message: "Take next applies to a landing projected below reserve." };
  }
  replanned = RunwayIQ.replanOperations(simTimeSec, flightId);
  if (!replanned.ok) return replanned;
  return { ok: true, action: "confirm take next", targetId: flightId, reason: reason, message: flightId + " holds the next slot under engine priority." };
};

RunwayIQ.cancelOperationDeparture = function cancelOperationDeparture(flightId, reason, simTimeSec) {
  var flight = RunwayIQ.findOperationFlight(flightId);
  var slot = RunwayIQ.findOperationSlot(flightId);
  if (flight === null) return { ok: false, message: "That flight is not in the current queue." };
  if (flight.operation !== "TAKEOFF") return { ok: false, message: "Only a waiting departure can be cancelled." };
  if (slot !== null && slot.startSec <= simTimeSec) return { ok: false, message: "Active or completed departures cannot be cancelled." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason to cancel the departure." };
  RunwayIQ.removeOperationFlight(flightId);
  RunwayIQ.replanOperations(simTimeSec);
  return { ok: true, action: "cancel departure", targetId: flightId, reason: reason, message: flightId + " departure cancelled and removed from queue." };
};

RunwayIQ.removeOverridePair = function removeOverridePair(overrides, firstId, secondId) {
  var kept = [];
  var i;
  var rule;
  for (i = 0; i < overrides.length; i++) {
    rule = overrides[i];
    if ((rule.earlierId === firstId && rule.laterId === secondId) ||
        (rule.earlierId === secondId && rule.laterId === firstId)) {
      continue;
    }
    kept.push(rule);
  }
  return kept;
};

RunwayIQ.moveOperationOverride = function moveOperationOverride(flightId, direction, reason, simTimeSec) {
  var queued = RunwayIQ.getQueuedFlightIds();
  var index = queued.indexOf(flightId);
  var neighborIndex;
  var neighborId;
  var earlierId;
  var laterId;
  var flight;
  var neighbor;
  if (index < 0) return { ok: false, message: "Select a queued flight to override." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the sequence override." };
  neighborIndex = direction === "UP" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= queued.length) {
    return {
      ok: false,
      message: direction === "UP" ? flightId + " is already first in the pending queue." : flightId + " is already last in the pending queue."
    };
  }
  neighborId = queued[neighborIndex];
  flight = RunwayIQ.findOperationFlight(flightId);
  neighbor = RunwayIQ.findOperationFlight(neighborId);
  if (direction === "UP" && neighbor && (neighbor.emergencyType === "MAYDAY" || neighbor.emergencyType === "MEDICAL")) {
    return { ok: false, message: neighborId + " holds a declared emergency and cannot be moved back." };
  }
  if (direction === "DOWN" && flight && (flight.emergencyType === "MAYDAY" || flight.emergencyType === "MEDICAL")) {
    return { ok: false, message: flightId + " holds a declared emergency and keeps priority." };
  }
  earlierId = direction === "UP" ? flightId : neighborId;
  laterId = direction === "UP" ? neighborId : flightId;
  RunwayIQ.OP_STATE.overrides = RunwayIQ.removeOverridePair(RunwayIQ.OP_STATE.overrides, earlierId, laterId);
  RunwayIQ.OP_STATE.overrides.push({
    earlierId: earlierId,
    laterId: laterId,
    overrideFlightId: flightId,
    reason: reason
  });
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: direction === "UP" ? "override earlier" : "override later",
    targetId: flightId,
    reason: reason,
    message: flightId + " moved " + (direction === "UP" ? "ahead of " : "behind ") + neighborId + "."
  };
};

RunwayIQ.getActiveOrUpcomingClosures = function getActiveOrUpcomingClosures(simTimeSec) {
  var closures = RunwayIQ.OP_STATE ? RunwayIQ.OP_STATE.closures : [];
  var list = [];
  var i;
  var c;
  var endLimit;
  for (i = 0; i < closures.length; i++) {
    c = closures[i];
    endLimit = typeof c.endSec === "number" ? c.endSec : Infinity;
    if (endLimit > simTimeSec) list.push(c);
  }
  return list;
};

RunwayIQ.addPlannedClosure = function addPlannedClosure(startOffsetMinText, durationMinText, reason, simTimeSec) {
  var offsetMin = RunwayIQ.parseOperationInteger(String(startOffsetMinText), 0);
  var durationMin = RunwayIQ.parseOperationInteger(String(durationMinText), 1);
  var startSec;
  var endSec;
  var closure;
  if (offsetMin === null) return { ok: false, message: "Closure start offset must be 0 or more minutes." };
  if (durationMin === null) return { ok: false, message: "Closure duration must be at least 1 minute." };
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the planned closure." };
  startSec = RunwayIQ.ceilToMinute(simTimeSec) + offsetMin * 60;
  endSec = startSec + durationMin * 60;
  closure = {
    id: "CL-" + RunwayIQ.OP_STATE.nextClosureId,
    kind: "PLANNED",
    startSec: startSec,
    endSec: endSec,
    reason: reason
  };
  RunwayIQ.OP_STATE.nextClosureId += 1;
  RunwayIQ.OP_STATE.closures.push(closure);
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: "planned closure",
    targetId: RunwayIQ.formatSlotClock(startSec) + "–" + RunwayIQ.formatSlotClock(endSec),
    reason: reason,
    message: "Planned closure scheduled from " + RunwayIQ.formatSlotClock(startSec) + " to " + RunwayIQ.formatSlotClock(endSec) + "."
  };
};

RunwayIQ.emergencyCloseRunway = function emergencyCloseRunway(reason, simTimeSec) {
  var closures = RunwayIQ.OP_STATE.closures;
  var i;
  var c;
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for emergency closure." };
  for (i = 0; i < closures.length; i++) {
    c = closures[i];
    if (c.kind === "EMERGENCY" && c.endSec === null) {
      return { ok: false, message: "An emergency runway closure is already active." };
    }
  }
  closures.push({
    id: "CL-" + RunwayIQ.OP_STATE.nextClosureId,
    kind: "EMERGENCY",
    startSec: simTimeSec,
    endSec: null,
    reason: reason
  });
  RunwayIQ.OP_STATE.nextClosureId += 1;
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: "emergency close",
    targetId: "Runway " + (RunwayIQ.BOARD_RUNWAY_DIRECTION || "09"),
    reason: reason,
    message: "Emergency runway closure active from " + RunwayIQ.formatSlotClock(simTimeSec) + "."
  };
};

RunwayIQ.reopenRunway = function reopenRunway(reason, simTimeSec) {
  var closures = RunwayIQ.OP_STATE.closures;
  var updated = [];
  var changed = false;
  var i;
  var c;
  var endLimit;
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason to reopen the runway." };
  for (i = 0; i < closures.length; i++) {
    c = closures[i];
    endLimit = typeof c.endSec === "number" ? c.endSec : Infinity;
    if (endLimit <= simTimeSec) {
      updated.push(c);
      continue;
    }
    if (c.startSec <= simTimeSec) {
      c.endSec = simTimeSec;
      updated.push(c);
      changed = true;
    } else {
      changed = true;
    }
  }
  if (!changed) return { ok: false, message: "No active or upcoming closure to reopen." };
  RunwayIQ.OP_STATE.closures = updated;
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: "reopen runway",
    targetId: "Runway " + (RunwayIQ.BOARD_RUNWAY_DIRECTION || "09"),
    reason: reason,
    message: "Runway reopened at " + RunwayIQ.formatSlotClock(simTimeSec) + " and schedule restored."
  };
};

RunwayIQ.toggleRunwayDirection = function toggleRunwayDirection(reason, simTimeSec) {
  var current = RunwayIQ.BOARD_RUNWAY_DIRECTION || RunwayIQ.CONFIG.DEFAULT_RUNWAY_DIRECTION || "09";
  var nextDir = current === "09" ? "27" : "09";
  var changeoverMin = RunwayIQ.CONFIG.RUNWAY_CHANGEOVER_MIN || 3;
  var queue = RunwayIQ.getOperationQueue(simTimeSec);
  var startSec = simTimeSec;
  var i;
  var endSec;
  if (!RunwayIQ.hasOperationReason(reason)) return { ok: false, message: "Enter a reason for the direction change." };
  for (i = 0; i < queue.lockedSlots.length; i++) {
    if (queue.lockedSlots[i].endSec > startSec) startSec = queue.lockedSlots[i].endSec;
  }
  startSec = RunwayIQ.ceilToMinute(startSec);
  endSec = startSec + changeoverMin * 60;
  RunwayIQ.BOARD_RUNWAY_DIRECTION = nextDir;
  RunwayIQ.OP_STATE.closures.push({
    id: "CL-" + RunwayIQ.OP_STATE.nextClosureId,
    kind: "DIRECTION_CHANGE",
    startSec: startSec,
    endSec: endSec,
    reason: "Runway change " + current + " to " + nextDir + ": " + reason
  });
  RunwayIQ.OP_STATE.nextClosureId += 1;
  RunwayIQ.replanOperations(simTimeSec);
  return {
    ok: true,
    action: "set runway direction",
    targetId: current + " → " + nextDir,
    reason: reason,
    message: "Runway switched to " + nextDir + " with a " + changeoverMin + "-minute changeover (" +
      RunwayIQ.formatSlotClock(startSec) + "–" + RunwayIQ.formatSlotClock(endSec) + ")."
  };
};

RunwayIQ.acknowledgeOperationAlert = function acknowledgeOperationAlert(alertId, simTimeSec) {
  var alert;
  RunwayIQ.refreshOperationAlerts(simTimeSec);
  alert = RunwayIQ.findOperationAlert(alertId);
  if (!alert || !alert.active || alert.acknowledged) {
    return { ok: false, message: "This alert is no longer awaiting acknowledgement." };
  }
  alert.acknowledged = true;
  return {
    ok: true,
    action: "acknowledge alert",
    targetId: alert.flightId,
    reason: RunwayIQ.ALERT_SEVERITY[alert.type].label,
    message: "Alert acknowledged for " + alert.flightId + "."
  };
};

RunwayIQ.OPERATION_ACTIONS = {
  MAYDAY: { permission: "declareEmergency", apply: RunwayIQ.declareOperationEmergency },
  MEDICAL: { permission: "declareEmergency", apply: RunwayIQ.declareOperationEmergency },
  GO_AROUND: { permission: "goAround", apply: RunwayIQ.goAroundOperationFlight },
  TAKE_NEXT: { permission: "prioritizeMayday", apply: RunwayIQ.confirmTakeNext },
  DIVERT: { permission: "divert", apply: RunwayIQ.divertOperationFlight },
  CANCEL: { permission: "cancel", apply: RunwayIQ.cancelOperationDeparture }
};

RunwayIQ.showOperationToast = function showOperationToast(message, isError) {
  var toast = document.querySelector("#ops-toast");
  if (message && !toast.contains(document.activeElement)) {
    RunwayIQ.operationToastOrigin = document.activeElement;
  }
  document.querySelector("#ops-toast-message").textContent = message;
  toast.classList.toggle("is-error", !!isError);
  RunwayIQ.setBoardSectionVisible("#ops-toast", message !== "");
  RunwayIQ.setBoardValue("#ops-announcement", message);
};

RunwayIQ.finishOperation = function finishOperation(session, result, inlineFeedback) {
  var message = result.message || "";
  var diversions = RunwayIQ.OP_STATE.pendingDiversions;
  var i;
  if (result.ok && result.action) {
    if (result.action === "SIM step") {
      RunwayIQ.recordDemoSimStep(session.userId, session.role, result.startSec, RunwayIQ.BOARD_SIM_TIME);
    } else {
      RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME,
        result.action, result.targetId, result.reason);
    }
    for (i = 0; i < diversions.length; i++) {
      RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME,
        "scheduler diversion", diversions[i].flightId, diversions[i].message);
    }
    if (diversions.length === 1 && diversions[0].flightId !== result.targetId) {
      message += " " + diversions[0].message + ".";
    } else if (diversions.length > 1) {
      message += " Scheduler diverted " + diversions.length + " flights.";
    }
    diversions.length = 0;
    RunwayIQ.renderCurrentBoard();
    if (RunwayIQ.canRole(session.role, "audit")) RunwayIQ.renderAuditPanel();
    if (RunwayIQ.canRole(session.role, "viewOwnFlight", session.flightId, session.userId)) {
      RunwayIQ.renderPilotSummary(session);
    }
  }
  if (inlineFeedback) {
    inlineFeedback.textContent = message;
    inlineFeedback.classList.toggle("is-error", !result.ok);
  } else {
    RunwayIQ.showOperationToast(message.trim(), !result.ok);
  }
  return result.ok;
};

RunwayIQ.ALERT_SEVERITY = {
  MAYDAY: { rank: 0, icon: "◆", label: "MAYDAY" },
  MEDICAL: { rank: 0, icon: "◆", label: "MEDICAL" },
  "MAYDAY FUEL": { rank: 0, icon: "◆", label: "MAYDAY FUEL" },
  "MIN FUEL": { rank: 1, icon: "▲", label: "MIN FUEL" },
  UNSCHEDULED: { rank: 1, icon: "▲", label: "Unscheduled" },
  WATCH: { rank: 2, icon: "●", label: "WATCH" },
  OVERWAIT_TAKEOFF: { rank: 3, icon: "◷", label: "Overdue takeoff" }
};

RunwayIQ.renderAlertList = function renderAlertList(selector, alerts, canAcknowledge) {
  var list = document.querySelector(selector);
  var focusedId = list.contains(document.activeElement) ? document.activeElement.getAttribute("data-alert-id") : null;
  var severity;
  var alert;
  var item;
  var details;
  var control;
  var label;
  var icon;
  var displayed = 0;
  var i;
  list.textContent = "";
  for (i = 0; i < alerts.length; i++) {
    alert = alerts[i];
    if (alert.acknowledged && !canAcknowledge) continue;
    severity = RunwayIQ.ALERT_SEVERITY[alert.type];
    item = document.createElement("li");
    item.className = "alert-item " + (severity.rank === 0 ? "alert-critical" : "alert-warning");
    if (alert.acknowledged) item.classList.add("is-acknowledged");
    details = document.createElement("div");
    label = RunwayIQ.makeBoardLabel("alert-severity", severity.label);
    icon = RunwayIQ.makeBoardLabel("alert-icon", severity.icon);
    icon.setAttribute("aria-hidden", "true");
    label.prepend(icon);
    details.appendChild(label);
    details.appendChild(RunwayIQ.makeBoardParagraph("alert-message", alert.message));
    item.appendChild(details);
    if (canAcknowledge) {
      if (alert.acknowledged) {
        control = RunwayIQ.makeBoardLabel("alert-acknowledged", "Acknowledged");
        control.setAttribute("tabindex", "-1");
      } else {
        control = document.createElement("button");
        control.type = "button";
        control.className = "form-submit";
        control.textContent = "Acknowledge";
        control.setAttribute("aria-label", "Acknowledge " + severity.label + " for " + alert.flightId);
      }
      control.setAttribute("data-alert-id", alert.alertId);
      item.appendChild(control);
    }
    list.appendChild(item);
    if (canAcknowledge && alert.alertId === focusedId) control.focus();
    displayed += 1;
  }
  if (displayed === 0) {
    item = document.createElement("li");
    item.classList.add("empty-state");
    item.textContent = "No active alerts.";
    list.appendChild(item);
  }
};

RunwayIQ.getQueuedFlightIds = function getQueuedFlightIds() {
  var schedule = RunwayIQ.BOARD_SCHEDULE.schedule;
  var ids = [];
  var i;
  for (i = 0; i < schedule.length; i++) {
    if (typeof schedule[i].requestTimeSec === "number" && schedule[i].startSec > RunwayIQ.BOARD_SIM_TIME) {
      ids.push(schedule[i].id);
    }
  }
  return ids;
};

RunwayIQ.getQueuedTakeoffIds = function getQueuedTakeoffIds() {
  var schedule = RunwayIQ.BOARD_SCHEDULE.schedule;
  var ids = [];
  var i;
  for (i = 0; i < schedule.length; i++) {
    if (typeof schedule[i].requestTimeSec === "number" &&
        schedule[i].startSec > RunwayIQ.BOARD_SIM_TIME &&
        schedule[i].operation === "TAKEOFF") {
      ids.push(schedule[i].id);
    }
  }
  return ids;
};

RunwayIQ.setOperationFlightOptions = function setOperationFlightOptions(select, ids, placeholder) {
  var selectedId = select.value;
  var option = document.createElement("option");
  var i;
  select.textContent = "";
  option.value = "";
  option.textContent = placeholder;
  option.setAttribute("disabled", "");
  select.appendChild(option);
  for (i = 0; i < ids.length; i++) {
    option = document.createElement("option");
    option.value = ids[i];
    option.textContent = ids[i];
    select.appendChild(option);
  }
  select.value = ids.indexOf(selectedId) < 0 ? "" : selectedId;
};

RunwayIQ.renderFlightActionOptions = function renderFlightActionOptions() {
  var action = document.querySelector("#flight-action-type").value;
  var select = document.querySelector("#flight-action-id");
  var ids = RunwayIQ.getQueuedFlightIds();
  var schedule = RunwayIQ.BOARD_SCHEDULE.schedule;
  var now = RunwayIQ.BOARD_SIM_TIME;
  var placeholder = "Select a queued flight";
  var i;
  if (action === "CANCEL") {
    ids = RunwayIQ.getQueuedTakeoffIds();
    placeholder = "Select a queued departure";
  } else if (action === "MAYDAY" || action === "MEDICAL") {
    for (i = 0; i < schedule.length; i++) {
      if (schedule[i].startSec <= now && now < schedule[i].endSec && RunwayIQ.findOperationFlight(schedule[i].id)) {
        ids.unshift(schedule[i].id);
        placeholder = "Select an active or queued flight";
        break;
      }
    }
  }
  RunwayIQ.setOperationFlightOptions(select, ids, placeholder);
};

RunwayIQ.PRIORITY_TIER_LABELS = {
  MAYDAY: "Declared Mayday",
  MEDICAL: "Medical emergency",
  MAYDAY_FUEL: "Fuel emergency",
  OVERWAIT_TAKEOFF: "Departure wait priority",
  NORMAL: "Routine traffic"
};

RunwayIQ.formatScorePoints = function formatScorePoints(points) {
  var magnitude = points < 0 ? -points : points;
  var scaled = RunwayIQ.floorNumber(magnitude * 100 + 0.5);
  return (points < 0 ? "−" : points > 0 ? "+" : "") +
    RunwayIQ.floorNumber(scaled / 100) + "." + RunwayIQ.pad2(scaled % 100);
};

RunwayIQ.getSlotScoreComponents = function getSlotScoreComponents(breakdown) {
  return [
    ["Waiting time", breakdown.waitScore, "it has waited " + RunwayIQ.formatBoardDuration(breakdown.waitingAgeMin)],
    ["Fuel urgency", breakdown.fuelScore, "it has less fuel margin at its earliest slot"],
    ["Landing preference", breakdown.landingBonus, "it is a landing"],
    ["Holding cost", breakdown.holdingScore, "it burns fuel faster while holding"],
    ["Slot duration", -breakdown.durationPenalty, "it needs a shorter slot"],
    ["Wake separation", -breakdown.wakePenalty, "it adds less wake-separation delay"]
  ];
};

RunwayIQ.explainAdjacentSlotChoice = function explainAdjacentSlotChoice(slot) {
  var queued = RunwayIQ.getQueuedFlightIds();
  var index = queued.indexOf(slot.id);
  var selectedFirst = index < queued.length - 1;
  var earlier = selectedFirst ? slot : RunwayIQ.findOperationSlot(queued[index - 1]);
  var laterId = selectedFirst ? queued[index + 1] : slot.id;
  var choice = earlier && earlier.details && earlier.details.nextChoice;
  var prefix;
  var winner;
  var other;
  var protectedCount;
  var winningComponents;
  var otherComponents;
  var advantage;
  var reason;
  var difference;
  var i;

  if (slot.details && slot.details.override) {
    return "Placed here by Admin override: " + slot.details.override.reason + ".";
  }
  if (!choice || choice.id !== laterId) return slot.id + " takes the available slot in its priority tier.";

  prefix = selectedFirst ? "Ahead of " + laterId + " because " : earlier.id + " is ahead because ";
  winner = earlier.details.priorityBreakdown;
  other = choice.candidate;
  if (!other) return prefix + laterId + " becomes eligible later.";
  if (winner.safetyRank !== other.tierRank) {
    return prefix + RunwayIQ.PRIORITY_TIER_LABELS[winner.safetyTier].toLowerCase() +
      " has priority over " + RunwayIQ.PRIORITY_TIER_LABELS[other.breakdown.safetyTier].toLowerCase() + ".";
  }
  if (earlier.details.reserveLossCount < other.reserveLossCount) {
    protectedCount = other.reserveLossCount - earlier.details.reserveLossCount;
    return prefix + "booking " + earlier.id + " first keeps " + protectedCount +
      " more " + (protectedCount === 1 ? "landing" : "landings") + " eligible to start at or above reserve in the next slot.";
  }
  if (winner.totalScore === other.breakdown.totalScore) {
    return prefix + (earlier.requestTimeSec < other.requestTimeSec
      ? earlier.id + " requested a slot earlier."
      : "flight ID breaks the tie.");
  }

  winningComponents = RunwayIQ.getSlotScoreComponents(winner);
  otherComponents = RunwayIQ.getSlotScoreComponents(other.breakdown);
  advantage = 0;
  reason = "its combined score is higher";
  for (i = 0; i < winningComponents.length; i++) {
    difference = winningComponents[i][1] - otherComponents[i][1];
    if (difference > advantage) {
      advantage = difference;
      reason = winningComponents[i][2];
      if (i === 0) reason = "it has waited " +
        RunwayIQ.formatBoardDuration(winner.waitingAgeMin - other.breakdown.waitingAgeMin) + " longer";
      if (i === 1 && other.breakdown.fuelMarginAtStartMin === null) reason = "its fuel margin adds landing urgency";
    }
  }
  return prefix + reason + ".";
};

RunwayIQ.renderWhyThisSlot = function renderWhyThisSlot() {
  var select = document.querySelector("#why-flight");
  var details = document.querySelector("#why-details");
  var slot = RunwayIQ.findOperationSlot(select.value);
  var summary = document.createElement("p");
  var tier;
  var timing;
  var overrideNote;
  var caption;
  var reason;
  var list;
  var components;
  var magnitude;
  var label;
  var value;
  var points;
  var track;
  var fill;
  var share;
  var i;

  details.textContent = "";
  details.appendChild(summary);
  if (slot === null || !slot.details || !slot.details.priorityBreakdown) {
    summary.textContent = "Select a queued flight to see what put it in this slot.";
    return;
  }

  tier = document.createElement("strong");
  timing = document.createElement("p");
  caption = document.createElement("p");
  reason = document.createElement("p");
  list = document.createElement("dl");
  components = RunwayIQ.getSlotScoreComponents(slot.details.priorityBreakdown);
  magnitude = 0;

  summary.className = "why-tier";
  tier.textContent = RunwayIQ.PRIORITY_TIER_LABELS[slot.details.tier];
  summary.appendChild(tier);
  summary.appendChild(RunwayIQ.makeBoardLabel("why-tier-note", " · Priority tiers come first"));
  timing.className = "why-timing";
  timing.textContent = slot.id + " · " + RunwayIQ.formatSlotClock(slot.startSec) + "–" + RunwayIQ.formatSlotClock(slot.endSec);
  details.appendChild(timing);

  if (slot.details.override) {
    overrideNote = document.createElement("p");
    overrideNote.className = "why-override";
    overrideNote.textContent = "Placed here by Admin override: " + slot.details.override.reason;
    details.appendChild(overrideNote);
  }

  caption.className = "why-caption";
  caption.textContent = "Each bar shows its share of all score points added or deducted.";
  details.appendChild(caption);
  list.className = "why-score";
  for (i = 0; i < components.length; i++) {
    magnitude += components[i][1] < 0 ? -components[i][1] : components[i][1];
  }
  for (i = 0; i < components.length; i++) {
    label = document.createElement("dt");
    value = document.createElement("dd");
    points = document.createElement("span");
    track = document.createElement("span");
    fill = document.createElement("span");
    share = components[i][1] < 0 ? -components[i][1] : components[i][1];
    if (magnitude > 0) share = share / magnitude * 100;
    label.textContent = components[i][0];
    points.className = "why-points";
    points.textContent = RunwayIQ.formatScorePoints(components[i][1]);
    track.className = components[i][1] < 0 ? "why-track why-deduction" : "why-track";
    track.setAttribute("aria-hidden", "true");
    fill.style.width = share + "%";
    track.appendChild(fill);
    value.appendChild(track);
    value.appendChild(points);
    value.appendChild(RunwayIQ.makeBoardLabel("visually-hidden",
      " points, " + RunwayIQ.floorNumber(share + 0.5) + " percent of the total contribution"));
    list.appendChild(label);
    list.appendChild(value);
  }
  details.appendChild(list);
  reason.className = "why-reason";
  reason.textContent = RunwayIQ.explainAdjacentSlotChoice(slot);
  details.appendChild(reason);
};

RunwayIQ.openWhyForFlight = function openWhyForFlight(flightId) {
  var session = RunwayIQ.getDemoSession();
  var select = document.querySelector("#why-flight");
  if (!session || !RunwayIQ.canRole(session.role, "viewOperations") ||
      RunwayIQ.getQueuedFlightIds().indexOf(flightId) < 0) return false;
  select.value = flightId;
  RunwayIQ.renderWhyThisSlot();
  if (RunwayIQ.showOpsTab) RunwayIQ.showOpsTab("why");
  return true;
};

RunwayIQ.selectOperationPanel = function selectOperationPanel(tab) {
  var tabs = document.querySelectorAll("#ops-tabs .ops-tab-button");
  var i;
  var panelId;
  var panel;
  var selected;
  if (!tab || tab.classList.contains("is-hidden")) return false;
  for (i = 0; i < tabs.length; i++) {
    selected = tabs[i] === tab;
    if (selected) tabs[i].classList.add("is-active");
    else tabs[i].classList.remove("is-active");
    tabs[i].setAttribute("aria-pressed", selected ? "true" : "false");
    panelId = tabs[i].getAttribute("data-panel");
    panel = document.getElementById(panelId);
    if (panel !== null) {
      if (selected) panel.classList.remove("is-hidden");
      else panel.classList.add("is-hidden");
    }
  }
  return true;
};

RunwayIQ.showOpsTab = function showOpsTab(name) {
  var tab = document.getElementById("ops-tab-" + name);
  var panelId;
  var panel;
  var target;
  if (RunwayIQ.selectOperationPanel(tab)) {
    panelId = tab.getAttribute("data-panel");
    panel = document.getElementById(panelId);
    target = panel.querySelector("input, select, button") || panel;
    target.focus();
  }
};

RunwayIQ.STRATEGY_LABELS = { FCFS: "FIFO", LANDINGS_FIRST: "Landings first", RUNWAYIQ: "RunwayIQ" };

RunwayIQ.STRATEGY_METRICS = [
  { key: "scheduled", label: "scheduled flights", unit: "", decimals: 0, higher: true },
  { key: "avgWaitMin", label: "average projected wait", unit: " min", decimals: 1 },
  { key: "maxWaitMin", label: "maximum projected wait", unit: " min", decimals: 1 },
  { key: "fuelRiskCount", label: "fuel-risk cases", unit: "", decimals: 0 },
  { key: "diverted", label: "diversions", unit: "", decimals: 0 },
  { key: "minimumFuelMarginMin", label: "minimum reserve margin", unit: " min", decimals: 1, higher: true },
  { key: "belowReserveCount", label: "landings below reserve", unit: "", decimals: 0 },
  { key: "avgPriorityWaitMin", label: "average priority wait", unit: " min", decimals: 1 },
  { key: "makespanMin", label: "runway clearance time", unit: " min", decimals: 1 }
];

RunwayIQ.strategyMetricValue = function strategyMetricValue(row, metric) {
  if (metric.key === "avgPriorityWaitMin" && row.scheduledPriorityCount < row.priorityFlightCount) return null;
  if ((metric.key === "avgWaitMin" || metric.key === "maxWaitMin" || metric.key === "makespanMin") &&
      row.scheduled === 0) return null;
  return row[metric.key] === null ? null : Number(row[metric.key].toFixed(metric.decimals));
};

RunwayIQ.allRowsMatch = function allRowsMatch(rows, testFn) {
  var i;
  for (i = 0; i < rows.length; i++) {
    if (!testFn(rows[i])) return false;
  }
  return true;
};

RunwayIQ.anyRowMatches = function anyRowMatches(rows, testFn) {
  var i;
  for (i = 0; i < rows.length; i++) {
    if (testFn(rows[i])) return true;
  }
  return false;
};

RunwayIQ.getStrategyVerdict = function getStrategyVerdict(rows) {
  var rankedMetrics = [6, 4, 0, 5, 7, 1, 8, 3, 2];
  var runwayIQ;
  var win = "";
  var loss = "";
  var metric;
  var value;
  var other;
  var diff;
  var clause;
  var i;
  var j;
  var margin;
  var fuel = "";
  var allShareShortfall;
  var allAboveReserve;

  for (i = 0; i < rows.length; i++) {
    if (rows[i].strategy === "RUNWAYIQ") runwayIQ = rows[i];
  }
  for (i = 0; i < rankedMetrics.length && (!win || !loss); i++) {
    metric = RunwayIQ.STRATEGY_METRICS[rankedMetrics[i]];
    value = RunwayIQ.strategyMetricValue(runwayIQ, metric);
    if (value === null) continue;
    for (j = 0; j < rows.length; j++) {
      if (rows[j] === runwayIQ) continue;
      other = RunwayIQ.strategyMetricValue(rows[j], metric);
      if (other === null || other === value) continue;
      diff = metric.higher ? other - value : value - other;
      if (metric.unit) {
        clause = "a " + (value < other ? "lower " : "higher ") + metric.label;
      } else if (metric.higher) {
        clause = (value > other ? "more " : "fewer ") + metric.label;
      } else {
        clause = (value < other ? "fewer " : "more ") + metric.label;
      }
      clause += " than " + RunwayIQ.STRATEGY_LABELS[rows[j].strategy] + " (" +
        value.toFixed(metric.decimals) + " vs " + other.toFixed(metric.decimals) + metric.unit + ")";
      if (diff < 0 && !win) win = clause;
      if (diff > 0 && !loss) loss = clause;
    }
  }

  margin = runwayIQ.minimumFuelMarginMin;
  if (margin !== null && margin < 0) {
    allShareShortfall = RunwayIQ.allRowsMatch(rows, function (row) {
      return row.minimumFuelFlightId === runwayIQ.minimumFuelFlightId && row.minimumFuelMarginMin === margin;
    });
    fuel = runwayIQ.minimumFuelFlightId + " is projected " + (-margin).toFixed(1) +
      " min below reserve with " + (allShareShortfall ? "every strategy" : "RunwayIQ");
  } else if (margin !== null) {
    allAboveReserve = RunwayIQ.allRowsMatch(rows, function (row) {
      return row.belowReserveCount === 0 && row.landings > 0;
    });
    if (allAboveReserve) fuel = "All three keep scheduled landings at or above reserve";
  }
  if (win && loss) return (margin !== null && margin < 0 ? fuel + ". " : "") + "RunwayIQ has " + win + " and " + loss + ".";
  if (win || loss) return (fuel ? fuel + ". " : "") + "RunwayIQ has " + (win || loss) + ".";
  if (fuel) return fuel + ", and the strategies tie on comparable metrics.";
  return RunwayIQ.anyRowMatches(rows, function (row) { return row.scheduled || row.diverted; })
    ? "The strategies tie on comparable metrics." : "There are no pending flights to compare.";
};

RunwayIQ.getComparisonRows = function getComparisonRows() {
  var queue = RunwayIQ.getOperationQueue(RunwayIQ.BOARD_SIM_TIME);
  return RunwayIQ.compareStrategies(queue.flights, {
    simTimeSec: RunwayIQ.BOARD_SIM_TIME,
    existingSlots: queue.lockedSlots,
    closures: RunwayIQ.OP_STATE ? RunwayIQ.OP_STATE.closures : [],
    excludeIds: queue.lockedIds
  });
};

RunwayIQ.renderStrategyComparison = function renderStrategyComparison() {
  var rows = RunwayIQ.getComparisonRows();
  var metrics = RunwayIQ.STRATEGY_METRICS;
  var tbody = document.querySelector("#strategy-results");
  var best = [];
  var row;
  var heading;
  var cell;
  var value;
  var comparableValue;
  var badge;
  var allTied;
  var i;
  var j;
  for (j = 0; j < metrics.length; j++) {
    best[j] = null;
    allTied = true;
    for (i = 0; i < rows.length; i++) {
      value = RunwayIQ.strategyMetricValue(rows[i], metrics[j]);
      if (i > 0 && value !== RunwayIQ.strategyMetricValue(rows[0], metrics[j])) allTied = false;
      if (value !== null && (best[j] === null || (metrics[j].higher ? value > best[j] : value < best[j]))) {
        best[j] = value;
      }
    }
    // A badge on every row tells the reader nothing, so skip columns where all strategies tie.
    if (allTied) best[j] = null;
  }
  document.querySelector("#strategy-verdict").textContent = RunwayIQ.getStrategyVerdict(rows);
  tbody.textContent = "";
  for (i = 0; i < rows.length; i++) {
    row = document.createElement("tr");
    heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = RunwayIQ.STRATEGY_LABELS[rows[i].strategy];
    row.appendChild(heading);
    for (j = 0; j < metrics.length; j++) {
      cell = document.createElement("td");
      value = rows[i][metrics[j].key];
      comparableValue = RunwayIQ.strategyMetricValue(rows[i], metrics[j]);
      if (comparableValue === null && metrics[j].key !== "avgPriorityWaitMin") value = null;
      cell.textContent = value === null ? "—" : value.toFixed(metrics[j].decimals);
      if (metrics[j].key === "avgPriorityWaitMin" && rows[i].scheduledPriorityCount < rows[i].priorityFlightCount) {
        cell.textContent += " (" + rows[i].scheduledPriorityCount + "/" + rows[i].priorityFlightCount + ")";
      }
      if (best[j] !== null && comparableValue === best[j]) {
        badge = document.createElement("span");
        badge.className = "strategy-best";
        badge.textContent = "Best";
        cell.appendChild(badge);
      }
      row.appendChild(cell);
    }
    tbody.appendChild(row);
  }
};

RunwayIQ.renderRunwayControlPanel = function renderRunwayControlPanel() {
  var dir = RunwayIQ.BOARD_RUNWAY_DIRECTION || "09";
  var nextDir = dir === "09" ? "27" : "09";
  var closures = RunwayIQ.getActiveOrUpcomingClosures(RunwayIQ.BOARD_SIM_TIME);
  var list = document.querySelector("#active-closures-list");
  var reopenBtn = document.querySelector("#reopen-runway-btn");
  var toggleBtn = document.querySelector("#runway-direction-toggle");
  var dirNode = document.querySelector("#runway-direction-current");
  var i;
  var c;
  var item;
  if (dirNode) dirNode.textContent = dir;
  if (toggleBtn) toggleBtn.textContent = "Switch to Runway " + nextDir;
  if (reopenBtn) {
    if (closures.length > 0) reopenBtn.removeAttribute("disabled");
    else reopenBtn.setAttribute("disabled", "");
  }
  if (!list) return;
  list.textContent = "";
  if (closures.length === 0) {
    item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = "No active or upcoming closures.";
    list.appendChild(item);
    return;
  }
  for (i = 0; i < closures.length; i++) {
    c = closures[i];
    item = document.createElement("li");
    if (c.kind === "EMERGENCY") item.className = "is-emergency";
    item.textContent = (c.kind === "EMERGENCY" ? "EMERGENCY" : c.kind === "DIRECTION_CHANGE" ? "DIRECTION CHANGE" : "PLANNED") +
      " · " + RunwayIQ.formatSlotClock(c.startSec) + "–" +
      (typeof c.endSec === "number" ? RunwayIQ.formatSlotClock(c.endSec) : "Open-ended") +
      (c.reason ? " · " + c.reason : "");
    list.appendChild(item);
  }
};

RunwayIQ.buildSessionReportText = function buildSessionReportText() {
  var lines = [];
  var schedule = RunwayIQ.BOARD_SCHEDULE.schedule;
  var closures = RunwayIQ.getActiveOrUpcomingClosures(RunwayIQ.BOARD_SIM_TIME);
  var rows = RunwayIQ.getComparisonRows();
  var audit = RunwayIQ.getDemoAuditLog();
  var i;
  var slot;
  var row;
  var entry;
  var timeLabel;

  lines.push("RunwayIQ Session Report");
  lines.push("=======================");
  lines.push("SIM Time: " + RunwayIQ.secondsToClock(RunwayIQ.BOARD_SIM_TIME));
  lines.push("Runway Direction: " + (RunwayIQ.BOARD_RUNWAY_DIRECTION || "09"));
  lines.push("Active/Upcoming Closures: " + closures.length);
  for (i = 0; i < closures.length; i++) {
    lines.push("  - [" + closures[i].kind + "] " + RunwayIQ.formatSlotClock(closures[i].startSec) + " to " +
      (typeof closures[i].endSec === "number" ? RunwayIQ.formatSlotClock(closures[i].endSec) : "Open-ended") +
      " | " + closures[i].reason);
  }
  lines.push("");
  lines.push("Current Schedule");
  lines.push("----------------");
  for (i = 0; i < schedule.length; i++) {
    slot = schedule[i];
    lines.push("  " + slot.id + " | " + slot.operation + " | " + slot.wake + " | " +
      RunwayIQ.formatSlotClock(slot.startSec) + "-" + RunwayIQ.formatSlotClock(slot.endSec) +
      (slot.details ? " | Tier: " + slot.details.tier : " | Active/Fixed") +
      (slot.details && slot.details.override ? " | Override: " + slot.details.override.reason : ""));
  }
  lines.push("");
  lines.push("Strategy Comparison (Pending Queue)");
  lines.push("-----------------------------------");
  for (i = 0; i < rows.length; i++) {
    row = rows[i];
    lines.push("  " + RunwayIQ.STRATEGY_LABELS[row.strategy] +
      ": scheduled=" + row.scheduled +
      ", avgWait=" + row.avgWaitMin.toFixed(1) + "m" +
      ", maxWait=" + row.maxWaitMin.toFixed(1) + "m" +
      ", fuelRisk=" + row.fuelRiskCount +
      ", diverted=" + row.diverted +
      ", belowReserve=" + row.belowReserveCount +
      ", clearance=" + row.makespanMin.toFixed(1) + "m");
  }
  lines.push("");
  lines.push("Session Audit Log");
  lines.push("-----------------");
  if (audit.length === 0) {
    lines.push("  No actions recorded.");
  } else {
    for (i = 0; i < audit.length; i++) {
      entry = audit[i];
      timeLabel = entry.action === "SIM step"
        ? RunwayIQ.secondsToClock(entry.startSec) + "->" + RunwayIQ.secondsToClock(entry.simTimeSec)
        : RunwayIQ.secondsToClock(entry.simTimeSec);
      lines.push("  [" + timeLabel + "] " + entry.userId + " | " + entry.action +
        (entry.targetId ? " | " + entry.targetId : "") +
        (entry.reason ? " | " + entry.reason : ""));
    }
  }
  return lines.join("\n");
};

RunwayIQ.downloadSessionReport = function downloadSessionReport() {
  var session = RunwayIQ.getDemoSession();
  var report;
  var link;
  if (!session || !RunwayIQ.canRole(session.role, "export")) {
    RunwayIQ.showOperationToast("Only Admin can download the session report.", true);
    return;
  }
  RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME,
    "export report", "session-report.txt", "Admin download");
  RunwayIQ.renderAuditPanel();
  report = RunwayIQ.buildSessionReportText();
  link = document.createElement("a");
  link.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(report));
  link.setAttribute("download", "runwayiq-session-report.txt");
  link.className = "is-hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  RunwayIQ.showOperationToast("Session report downloaded.", false);
};

RunwayIQ.renderClockControls = function renderClockControls() {
  var state = RunwayIQ.OP_STATE;
  var speeds = [1, 5, 20];
  var button;
  var active;
  var i;
  for (i = 0; i < speeds.length; i++) {
    button = document.querySelector("#sim-speed-" + speeds[i]);
    active = state.speed === speeds[i];
    button.setAttribute("aria-pressed", active ? "true" : "false");
    if (active) button.classList.add("is-active");
    else button.classList.remove("is-active");
  }
  document.querySelector("#sim-step-label").textContent = "Step +" + state.speed + (state.speed === 1 ? " second" : " seconds");
};

RunwayIQ.renderOperationsPanels = function renderOperationsPanels(board) {
  var session = RunwayIQ.getDemoSession();
  var role = session ? session.role : "Observer";
  var canOperate = RunwayIQ.canRole(role, "viewOperations");
  var canCompare = RunwayIQ.canRole(role, "compareStrategies");
  var canAdvance = RunwayIQ.canRole(role, "advanceSimulation");
  var canRunwayControl = RunwayIQ.canRole(role, "plannedClose");
  var canOverride = RunwayIQ.canRole(role, "override");
  var canExport = RunwayIQ.canRole(role, "export");
  var canViewAlerts = RunwayIQ.canRole(role, "viewBoard") && !canOperate;
  var alerts = RunwayIQ.getOperationAlerts(RunwayIQ.BOARD_SIM_TIME, board && board.alerts);
  var visibleCount = 0;
  var actionSelect;
  var options;
  var action;
  var activeTab;
  var queuedIds;
  var i;

  RunwayIQ.setBoardSectionVisible("#ops-panel", canOperate);
  RunwayIQ.setBoardSectionVisible("#observer-alerts", canViewAlerts);
  RunwayIQ.setBoardSectionVisible("#ops-tab-runway", canRunwayControl);
  RunwayIQ.setBoardSectionVisible("#ops-tab-scenarios", RunwayIQ.canRole(role, "scenario"));
  RunwayIQ.setBoardSectionVisible("#ops-tab-compare", canCompare);
  RunwayIQ.setBoardSectionVisible("#override-panel", canOverride);
  RunwayIQ.setBoardSectionVisible("#export-report-btn", canExport);
  activeTab = document.querySelector("#ops-tabs .ops-tab-button.is-active");
  if (!activeTab || activeTab.classList.contains("is-hidden")) {
    RunwayIQ.selectOperationPanel(document.querySelector("#ops-tab-add"));
  }
  RunwayIQ.setBoardSectionVisible("#clock-controls", canAdvance);
  RunwayIQ.setBoardSectionVisible("#pilot-emergency-panel", session &&
    RunwayIQ.canRole(role, "declareEmergencyForOwnFlight", session.flightId, session.userId));
  for (i = 0; i < alerts.length; i++) {
    if (!alerts[i].acknowledged) visibleCount += 1;
  }
  document.querySelector("#kpi-alerts").textContent = visibleCount;
  if (canViewAlerts) RunwayIQ.renderAlertList("#observer-alert-list", alerts, false);
  if (canOperate) {
    actionSelect = document.querySelector("#flight-action-type");
    options = document.querySelectorAll("#flight-action-type option");
    for (i = 1; i < options.length; i++) {
      action = RunwayIQ.OPERATION_ACTIONS[options[i].value];
      if (RunwayIQ.canRole(role, action.permission)) options[i].removeAttribute("disabled");
      else {
        options[i].setAttribute("disabled", "");
        if (actionSelect.value === options[i].value) actionSelect.value = "";
      }
    }
    RunwayIQ.renderAlertList("#alert-list", alerts, RunwayIQ.canRole(role, "acknowledgeAlert"));
    RunwayIQ.renderFlightActionOptions();
    queuedIds = RunwayIQ.getQueuedFlightIds();
    RunwayIQ.setOperationFlightOptions(document.querySelector("#why-flight"), queuedIds,
      "Select a queued flight");
    if (canOverride) {
      RunwayIQ.setOperationFlightOptions(document.querySelector("#override-flight"), queuedIds,
        "Select a queued flight");
    }
    RunwayIQ.renderWhyThisSlot();
  }
  if (canRunwayControl) RunwayIQ.renderRunwayControlPanel();
  if (canAdvance) RunwayIQ.renderClockControls();
  if (canCompare) RunwayIQ.renderStrategyComparison();
};

RunwayIQ.loadOperationScenario = function loadOperationScenario(scenario) {
  var baseline = RunwayIQ.BASELINE;
  var flights = RunwayIQ.cloneFlights(baseline.flights);
  var clock = RunwayIQ.OP_STATE;
  var labels = { baseline: "Reset baseline", fuel: "Fuel emergency (BA118)", rush: "Rush hour" };
  if (scenario === "fuel") {
    flights.push({
      id: "BA118",
      operation: "LAND",
      wake: "MEDIUM",
      requestTimeSec: baseline.simTimeSec,
      initialFuelMin: 30,
      alternateMin: 15,
      emergencyType: "NONE"
    });
  } else if (scenario === "rush") {
    flights = flights.concat(RunwayIQ.generateTraffic({ seed: 42, count: 10, startSec: baseline.simTimeSec }));
  }
  RunwayIQ.initializeOperations(flights, baseline.simTimeSec, baseline.existingSlots);
  RunwayIQ.OP_STATE.speed = clock.speed;
  RunwayIQ.BOARD_SIM_TIME = baseline.simTimeSec;
  if (typeof RunwayIQ.resetSimEvents === "function") RunwayIQ.resetSimEvents(labels[scenario] + " loaded");
  return { ok: true, action: "scenario", targetId: labels[scenario], message: labels[scenario] + " loaded at 14:00 SIM." };
};

/*
 * Baseline flights plus count random flights from seed, restarted at 14:00 SIM
 * like the other scenarios. Each new flight gets a pilot.<ID> login.
 */
RunwayIQ.loadRandomTraffic = function loadRandomTraffic(count, seed) {
  var baseline = RunwayIQ.BASELINE;
  var flights = RunwayIQ.cloneFlights(baseline.flights);
  var clock = RunwayIQ.OP_STATE;
  var usedIds = [];
  var generated;
  var logins = [];
  var i;
  for (i = 0; i < flights.length; i++) usedIds.push(flights[i].id);
  for (i = 0; i < baseline.existingSlots.length; i++) usedIds.push(baseline.existingSlots[i].flightId);
  generated = RunwayIQ.generateNamedTraffic({ seed: seed, count: count, startSec: baseline.simTimeSec, usedIds: usedIds });
  for (i = 0; i < generated.length; i++) logins.push(RunwayIQ.PILOT_PREFIX + generated[i].id);
  RunwayIQ.initializeOperations(flights.concat(generated), baseline.simTimeSec, baseline.existingSlots);
  RunwayIQ.OP_STATE.speed = clock.speed;
  RunwayIQ.BOARD_SIM_TIME = baseline.simTimeSec;
  if (typeof RunwayIQ.resetSimEvents === "function") {
    RunwayIQ.resetSimEvents("Random traffic loaded: baseline + " + count + " flights, seed " + seed);
  }
  return {
    ok: true,
    action: "random traffic",
    targetId: "seed " + seed,
    reason: count + " flights",
    message: "Random traffic loaded at 14:00 SIM: " + count + " extra flights, seed " + seed +
      ". New pilot logins (password pilot): " + logins.join(", ") + "."
  };
};

/*
 * Add count random flights to the CURRENT board at the CURRENT SIM time.
 * Unlike loadRandomTraffic, the clock and the flights already on the board
 * are kept. New flights get airline-style IDs that were never used before,
 * then the queue is replanned the same way as the Add flight form.
 */
RunwayIQ.addRandomTraffic = function addRandomTraffic(count, seed) {
  var state = RunwayIQ.OP_STATE;
  var now = RunwayIQ.BOARD_SIM_TIME;
  var generated;
  var ids = [];
  var logins = [];
  var diverted = [];
  var message;
  var i;
  if (state === null) return { ok: false, message: "Operations are not initialized." };
  if (!RunwayIQ.isWholeNumber(count) || count < 1 || count > 10) {
    return { ok: false, message: "Flights must be a whole number from 1 to 10." };
  }
  if (!RunwayIQ.isWholeNumber(seed) || seed < 1 || seed > 999999) {
    return { ok: false, message: "Seed must be a whole number from 1 to 999999." };
  }
  generated = RunwayIQ.generateNamedTraffic({ seed: seed, count: count, startSec: now, usedIds: state.usedFlightIds });
  for (i = 0; i < generated.length; i++) {
    state.flights.push(generated[i]);
    state.usedFlightIds.push(generated[i].id);
    ids.push(generated[i].id);
    logins.push(RunwayIQ.PILOT_PREFIX + generated[i].id);
  }
  RunwayIQ.replanOperations(now);
  for (i = 0; i < ids.length; i++) {
    if (RunwayIQ.findOperationFlight(ids[i]) === null) diverted.push(ids[i]);
  }
  message = "Added " + count + (count === 1 ? " random flight" : " random flights") + " at " +
    RunwayIQ.secondsToClock(now) + " SIM (seed " + seed + "): " + ids.join(", ") +
    ". Pilot logins (password pilot): " + logins.join(", ") + ".";
  if (diverted.length > 0) message += " Diverted by the scheduler: " + diverted.join(", ") + ".";
  return {
    ok: true,
    action: "add random flights",
    targetId: "seed " + seed,
    reason: count + " flights",
    flightIds: ids,
    message: message
  };
};

RunwayIQ.initializeStage4Controls = function initializeStage4Controls() {
  var addForm = document.querySelector("#add-plane-form");
  var actionForm = document.querySelector("#flight-action-form");
  var pilotForm = document.querySelector("#pilot-emergency-form");
  var flightIdField = document.querySelector("#add-plane-id");
  var operationField = document.querySelector("#add-plane-op");
  var sizeField = document.querySelector("#add-plane-size");
  var fuelField = document.querySelector("#add-plane-fuel");
  var alternateField = document.querySelector("#add-plane-alternate");
  var passengersField = document.querySelector("#add-plane-passengers");
  var actionTypeField = document.querySelector("#flight-action-type");
  var actionFlightField = document.querySelector("#flight-action-id");
  var actionReasonField = document.querySelector("#flight-action-reason");
  var pilotTypeField = document.querySelector("#pilot-emergency-type");
  var pilotReasonField = document.querySelector("#pilot-emergency-reason");
  var speedButtons = document.querySelectorAll("#clock-controls [data-step-seconds]");
  var tabButtons = document.querySelectorAll("#ops-tabs .ops-tab-button");
  var pilotFeedback = document.querySelector("#pilot-emergency-message");
  var validatedFields = [flightIdField, fuelField, alternateField, passengersField];
  var plannedClosureForm = document.querySelector("#planned-closure-form");
  var closureOffsetField = document.querySelector("#closure-start-offset");
  var closureDurationField = document.querySelector("#closure-duration");
  var closureReasonField = document.querySelector("#closure-reason");
  var runwayActionReasonField = document.querySelector("#runway-action-reason");
  var emergencyCloseBtn = document.querySelector("#emergency-close-btn");
  var reopenBtn = document.querySelector("#reopen-runway-btn");
  var directionToggleBtn = document.querySelector("#runway-direction-toggle");
  var overrideFlightField = document.querySelector("#override-flight");
  var overrideReasonField = document.querySelector("#override-reason");
  var overrideUpBtn = document.querySelector("#override-up");
  var overrideDownBtn = document.querySelector("#override-down");
  var exportBtn = document.querySelector("#export-report-btn");
  var i;

  function setFieldError(field, message) {
    document.getElementById(field.getAttribute("aria-describedby")).textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function updateLandingFields() {
    var landing = operationField.value === "LAND";
    [fuelField, alternateField].forEach(function (field) {
      field.required = landing;
      field.disabled = !landing;
      if (landing) field.parentElement.classList.remove("is-hidden");
      else field.parentElement.classList.add("is-hidden");
      if (!landing) setFieldError(field, "");
    });
  }

  function validateField(field) {
    if (field.disabled) return "";
    if (field === flightIdField) {
      if (field.validity.valueMissing) return "Enter a flight ID.";
      if (!RunwayIQ.isAlphanumericUpper(field.value)) return "Use letters and numbers with no spaces.";
      if (!RunwayIQ.isUniqueOperationFlightId(field.value)) return "This flight ID has already been used.";
    } else {
      if (field.validity.valueMissing) {
        return field === fuelField ? "Enter the fuel remaining for this landing." : "Enter the time to alternate.";
      }
      if (!field.validity.valid || (field.value !== "" && !RunwayIQ.isWholeNumber(field.valueAsNumber))) {
        return field === passengersField ? "Enter a whole number of zero or more." :
          "Enter a whole number of at least 1 minute.";
      }
    }
    return "";
  }

  flightIdField.addEventListener("blur", function () {
    flightIdField.value = flightIdField.value.trim().toUpperCase();
  });
  addForm.addEventListener("input", function (event) {
    if (validatedFields.indexOf(event.target) >= 0) setFieldError(event.target, "");
  });
  operationField.addEventListener("change", updateLandingFields);
  updateLandingFields();
  document.querySelector("#add-plane-random").addEventListener("click", function () {
    var input = RunwayIQ.makeRandomFlightInput(Math.random, RunwayIQ.OP_STATE.usedFlightIds);
    flightIdField.value = input.id;
    operationField.value = input.operation;
    sizeField.value = input.wake;
    fuelField.value = input.fuel;
    alternateField.value = input.alternateMin;
    passengersField.value = input.passengers;
    updateLandingFields();
    validatedFields.forEach(function (field) { setFieldError(field, ""); });
  });
  addForm.addEventListener("submit", function (event) {
    var session = RunwayIQ.getDemoSession();
    var result;
    var firstInvalid;
    event.preventDefault();
    if (!session || !RunwayIQ.canRole(session.role, "addFlight")) {
      RunwayIQ.showOperationToast("Only ATCO and Admin can add a flight.", true);
      return;
    }
    flightIdField.value = flightIdField.value.trim().toUpperCase();
    validatedFields.forEach(function (field) {
      var error = validateField(field);
      setFieldError(field, error);
      if (error && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    try {
      result = RunwayIQ.addOperationFlight({
        id: flightIdField.value,
        operation: operationField.value,
        wake: sizeField.value,
        fuel: fuelField.value,
        alternateMin: alternateField.value,
        passengers: passengersField.value
      }, RunwayIQ.BOARD_SIM_TIME);
    } catch (error) {
      result = { ok: false, message: "Could not schedule the flight: " + (error.message || error) };
    }
    if (RunwayIQ.finishOperation(session, result)) {
      flightIdField.value = "";
      fuelField.value = "";
      alternateField.value = "";
      passengersField.value = "";
    }
  });

  actionTypeField.addEventListener("change", RunwayIQ.renderFlightActionOptions);

  document.querySelector("#ops-toast-close").addEventListener("click", function () {
    var origin = RunwayIQ.operationToastOrigin;
    RunwayIQ.showOperationToast("");
    if (origin && document.body.contains(origin) && !origin.classList.contains("is-hidden")) origin.focus();
    else document.querySelector("#logout-button").focus();
  });

  document.querySelector("#alert-list").addEventListener("click", function (event) {
    var session = RunwayIQ.getDemoSession();
    var alertId = event.target.getAttribute("data-alert-id");
    if (!alertId || event.target.tagName !== "BUTTON" || !session || !RunwayIQ.canRole(session.role, "acknowledgeAlert")) return;
    RunwayIQ.finishOperation(session, RunwayIQ.acknowledgeOperationAlert(alertId, RunwayIQ.BOARD_SIM_TIME));
  });

  actionForm.addEventListener("submit", function (event) {
    var session = RunwayIQ.getDemoSession();
    var type = actionTypeField.value;
    var action = RunwayIQ.OPERATION_ACTIONS[type];
    var flightId = actionFlightField.value;
    var reason = actionReasonField.value.trim();
    var result;
    event.preventDefault();
    if (!session || !action || !RunwayIQ.canRole(session.role, action.permission)) {
      RunwayIQ.showOperationToast("This role cannot perform that flight action.", true);
      return;
    }
    try {
      if (type === "MAYDAY" || type === "MEDICAL") {
        result = action.apply(flightId, type, reason, RunwayIQ.BOARD_SIM_TIME);
      } else {
        result = action.apply(flightId, reason, RunwayIQ.BOARD_SIM_TIME);
      }
    } catch (error) {
      result = { ok: false, message: "Could not update the flight: " + (error.message || error) };
    }
    if (RunwayIQ.finishOperation(session, result)) actionReasonField.value = "";
  });

  function handleOverrideMove(direction) {
    var session = RunwayIQ.getDemoSession();
    var flightId = overrideFlightField.value;
    var reason = overrideReasonField.value.trim();
    var result;
    if (!session || !RunwayIQ.canRole(session.role, "override")) {
      RunwayIQ.showOperationToast("Only Admin can override the sequence.", true);
      return;
    }
    result = RunwayIQ.moveOperationOverride(flightId, direction, reason, RunwayIQ.BOARD_SIM_TIME);
    if (RunwayIQ.finishOperation(session, result)) {
      overrideReasonField.value = "";
      overrideFlightField.value = flightId;
    }
  }
  if (overrideUpBtn) overrideUpBtn.addEventListener("click", function () { handleOverrideMove("UP"); });
  if (overrideDownBtn) overrideDownBtn.addEventListener("click", function () { handleOverrideMove("DOWN"); });

  if (plannedClosureForm) {
    plannedClosureForm.addEventListener("submit", function (event) {
      var session = RunwayIQ.getDemoSession();
      var result;
      event.preventDefault();
      if (!session || !RunwayIQ.canRole(session.role, "plannedClose")) {
        RunwayIQ.showOperationToast("Only Admin can schedule runway closures.", true);
        return;
      }
      result = RunwayIQ.addPlannedClosure(
        closureOffsetField.value,
        closureDurationField.value,
        closureReasonField.value.trim(),
        RunwayIQ.BOARD_SIM_TIME
      );
      if (RunwayIQ.finishOperation(session, result)) closureReasonField.value = "";
    });
  }

  if (emergencyCloseBtn) {
    emergencyCloseBtn.addEventListener("click", function () {
      var session = RunwayIQ.getDemoSession();
      var result;
      if (!session || !RunwayIQ.canRole(session.role, "emergencyClose")) {
        RunwayIQ.showOperationToast("Only Admin can trigger an emergency closure.", true);
        return;
      }
      result = RunwayIQ.emergencyCloseRunway(runwayActionReasonField.value.trim(), RunwayIQ.BOARD_SIM_TIME);
      if (RunwayIQ.finishOperation(session, result)) runwayActionReasonField.value = "";
    });
  }

  if (reopenBtn) {
    reopenBtn.addEventListener("click", function () {
      var session = RunwayIQ.getDemoSession();
      var result;
      if (!session || !RunwayIQ.canRole(session.role, "reopen")) {
        RunwayIQ.showOperationToast("Only Admin can reopen the runway.", true);
        return;
      }
      result = RunwayIQ.reopenRunway(runwayActionReasonField.value.trim(), RunwayIQ.BOARD_SIM_TIME);
      if (RunwayIQ.finishOperation(session, result)) runwayActionReasonField.value = "";
    });
  }

  if (directionToggleBtn) {
    directionToggleBtn.addEventListener("click", function () {
      var session = RunwayIQ.getDemoSession();
      var result;
      if (!session || !RunwayIQ.canRole(session.role, "setRunwayDirection")) {
        RunwayIQ.showOperationToast("Only Admin can change runway direction.", true);
        return;
      }
      result = RunwayIQ.toggleRunwayDirection(runwayActionReasonField.value.trim(), RunwayIQ.BOARD_SIM_TIME);
      if (RunwayIQ.finishOperation(session, result)) runwayActionReasonField.value = "";
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", RunwayIQ.downloadSessionReport);
  }

  pilotForm.addEventListener("submit", function (event) {
    var session = RunwayIQ.getDemoSession();
    var result;
    event.preventDefault();
    if (!session || !RunwayIQ.canRole(session.role, "declareEmergencyForOwnFlight", session.flightId, session.userId)) {
      RunwayIQ.showOperationToast("Only a pilot can declare an emergency for their assigned flight.", true);
      return;
    }
    try {
      result = RunwayIQ.declareOperationEmergency(session.flightId,
        pilotTypeField.value, pilotReasonField.value.trim(), RunwayIQ.BOARD_SIM_TIME);
    } catch (error) {
      result = { ok: false, message: "Could not submit the declaration: " + (error.message || error) };
    }
    if (RunwayIQ.finishOperation(session, result, pilotFeedback)) pilotReasonField.value = "";
  });

  document.querySelector("#why-flight").addEventListener("change", RunwayIQ.renderWhyThisSlot);
  function bindSpeedButton(button) {
    var seconds = Number(button.getAttribute("data-step-seconds"));
    button.addEventListener("click", function () {
      var session = RunwayIQ.getDemoSession();
      if (!session || !RunwayIQ.canRole(session.role, "advanceSimulation") || RunwayIQ.OP_STATE.speed === seconds) return;
      RunwayIQ.OP_STATE.speed = seconds;
      RunwayIQ.finishOperation(session, {
        ok: true,
        action: "set SIM step size",
        reason: seconds + " sim seconds",
        message: "Manual step set to " + seconds + " sim second" + (seconds === 1 ? "." : "s.")
      });
    });
  }
  for (i = 0; i < speedButtons.length; i++) bindSpeedButton(speedButtons[i]);

  function bindTabButton(button) {
    button.addEventListener("click", function () {
      RunwayIQ.selectOperationPanel(button);
    });
  }
  for (i = 0; i < tabButtons.length; i++) bindTabButton(tabButtons[i]);

  document.querySelector("#random-traffic-form").addEventListener("submit", function (event) {
    var session = RunwayIQ.getDemoSession();
    var countField = document.querySelector("#random-traffic-count");
    var seedField = document.querySelector("#random-traffic-seed");
    var feedback = document.querySelector("#random-traffic-message");
    var count = Number(countField.value);
    var seed = seedField.value === "" ? RunwayIQ.floorNumber(Math.random() * 999999) + 1 : Number(seedField.value);
    event.preventDefault();
    if (!session || !RunwayIQ.canRole(session.role, "scenario")) return;
    if (!RunwayIQ.isWholeNumber(count) || count < 1 || count > 20) {
      RunwayIQ.finishOperation(session, { ok: false, message: "Choose 1 to 20 extra flights." }, feedback);
      countField.focus();
      return;
    }
    if (!RunwayIQ.isWholeNumber(seed) || seed < 1 || seed > 999999) {
      RunwayIQ.finishOperation(session, { ok: false, message: "Seed must be a whole number from 1 to 999999." }, feedback);
      seedField.focus();
      return;
    }
    RunwayIQ.finishOperation(session, RunwayIQ.loadRandomTraffic(count, seed), feedback);
  });

  document.querySelector("#scenario-panel").addEventListener("click", function (event) {
    var session = RunwayIQ.getDemoSession();
    var scenario = event.target.getAttribute("data-scenario");
    if (!session || !RunwayIQ.canRole(session.role, "scenario") || !scenario) return;
    RunwayIQ.finishOperation(session, RunwayIQ.loadOperationScenario(scenario));
  });
};
