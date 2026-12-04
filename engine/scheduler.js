/*
 * RunwayIQ Stage 1 - runway scheduler, slot selection, strategies, and alerts.
 * Course scope: functions, loops, conditionals, arrays, objects, errors (Lessons 03-07).
 * No mutation of caller flight inputs: flights are cloned before scheduling.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.createAlert = function createAlert(alerts, type, flightId, message, timeSec, details) {
  alerts.push({
    type: type,
    flightId: flightId,
    message: message,
    timeSec: timeSec,
    details: details || null
  });
};

RunwayIQ.findLastSlot = function findLastSlot(slots) {
  if (slots.length === 0) {
    return null;
  }
  return slots[slots.length - 1];
};

RunwayIQ.getClosureEndSec = function getClosureEndSec(closure) {
  if (closure && typeof closure.endSec === "number") {
    return closure.endSec;
  }
  return Infinity;
};

RunwayIQ.findOverlappingClosure = function findOverlappingClosure(startSec, endSec, closures) {
  var i;
  var closure;
  if (!closures || closures.length === 0) return null;
  for (i = 0; i < closures.length; i++) {
    closure = closures[i];
    if (RunwayIQ.isOverlapping(startSec, endSec, closure.startSec, RunwayIQ.getClosureEndSec(closure))) {
      return closure;
    }
  }
  return null;
};

RunwayIQ.advancePastClosures = function advancePastClosures(candidateStartSec, durationMin, existingSlots, closures) {
  var start = candidateStartSec;
  var durationSec = RunwayIQ.minutesToSeconds(durationMin);
  var retry = 0;
  var closure;
  var endLimit;
  while (retry < 1000) {
    retry += 1;
    closure = RunwayIQ.findOverlappingClosure(start, start + durationSec, closures);
    if (closure !== null) {
      endLimit = RunwayIQ.getClosureEndSec(closure);
      if (endLimit === Infinity) {
        return null;
      }
      start = RunwayIQ.ceilToMinute(endLimit);
      if (start < endLimit) start += 60;
      continue;
    }
    if (existingSlots && RunwayIQ.hasOverlapAgainstSlots(start, start + durationSec, existingSlots)) {
      start += 60;
      continue;
    }
    return start;
  }
  throw "Closure resolution exceeded retry limit";
};

RunwayIQ.getEarliestStartForCandidate = function getEarliestStartForCandidate(flight, lastSlot, simTimeSec) {
  var earliest = simTimeSec;
  var gapMin = 0;
  var gapSec = 0;
  var candidateStart;
  if (flight.requestTimeSec > earliest) {
    earliest = flight.requestTimeSec;
  }
  if (typeof flight.readyAfterSec === "number" && flight.readyAfterSec > earliest) {
    earliest = flight.readyAfterSec;
  }
  if (lastSlot) {
    gapMin = RunwayIQ.getWakeGapMinutes(lastSlot.wake, flight.wake);
    gapSec = RunwayIQ.minutesToSeconds(gapMin);
    candidateStart = lastSlot.endSec + gapSec;
    if (candidateStart > earliest) {
      earliest = candidateStart;
    }
  }
  return RunwayIQ.ceilToMinute(earliest);
};

RunwayIQ.getEarliestStartWithClosures = function getEarliestStartWithClosures(flight, lastSlot, simTimeSec, closures, existingSlots) {
  var baseStart = RunwayIQ.getEarliestStartForCandidate(flight, lastSlot, simTimeSec);
  var durationMin;
  if ((!closures || closures.length === 0) && (!existingSlots || existingSlots.length === 0)) {
    return baseStart;
  }
  durationMin = RunwayIQ.getOperationDurationMinutes(flight.operation, flight.wake);
  return RunwayIQ.advancePastClosures(baseStart, durationMin, existingSlots || [], closures || []);
};

RunwayIQ.buildScheduleEntry = function buildScheduleEntry(flight, startSec) {
  var durationMin = RunwayIQ.getOperationDurationMinutes(flight.operation, flight.wake);
  var endSec = startSec + RunwayIQ.minutesToSeconds(durationMin);
  return {
    id: flight.id,
    operation: flight.operation,
    wake: flight.wake,
    startSec: startSec,
    endSec: endSec,
    durationMin: durationMin,
    requestTimeSec: flight.requestTimeSec,
    emergencyType: flight.emergencyType || "NONE"
  };
};

RunwayIQ.isOverlapping = function isOverlapping(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
};

RunwayIQ.hasOverlapAgainstSlots = function hasOverlapAgainstSlots(startSec, endSec, slots) {
  var i;
  var slot;
  for (i = 0; i < slots.length; i++) {
    slot = slots[i];
    if (RunwayIQ.isOverlapping(startSec, endSec, slot.startSec, slot.endSec)) {
      return true;
    }
  }
  return false;
};

RunwayIQ.countReserveLosses = function countReserveLosses(slot, landings, simTimeSec, closures, existingSlots) {
  var losses = 0;
  var i;
  var landing;
  var start;
  for (i = 0; i < landings.length; i++) {
    landing = landings[i];
    if (landing.id === slot.id) continue;
    start = RunwayIQ.getEarliestStartWithClosures(landing, slot, simTimeSec, closures, existingSlots);
    if (start === null || RunwayIQ.getProjectedFuelAtStart(landing, simTimeSec, start) < RunwayIQ.getReserveMinutes(landing.wake)) {
      losses += 1;
    }
  }
  return losses;
};

RunwayIQ.getFollowingWakeDelay = function getFollowingWakeDelay(slot, candidates, closures, existingSlots) {
  var earliest = Infinity;
  var noWake = Infinity;
  var i;
  var flight;
  var withGapStart;
  var openStart;
  for (i = 0; i < candidates.length; i++) {
    flight = candidates[i];
    if (flight.id === slot.id) continue;
    withGapStart = RunwayIQ.getEarliestStartWithClosures(flight, slot, slot.endSec, closures, existingSlots);
    openStart = RunwayIQ.getEarliestStartWithClosures(flight, null, slot.endSec, closures, existingSlots);
    if (withGapStart !== null && withGapStart < earliest) earliest = withGapStart;
    if (openStart !== null && openStart < noWake) noWake = openStart;
  }
  return earliest === Infinity || noWake === Infinity ? 0 : (earliest - noWake) / 60;
};

RunwayIQ.isBlockedByOverride = function isBlockedByOverride(flight, remaining, overrides) {
  var i;
  var j;
  var rule;
  if (!overrides || overrides.length === 0) return false;
  if (flight.emergencyType === "MAYDAY" || flight.emergencyType === "MEDICAL") return false;
  for (i = 0; i < overrides.length; i++) {
    rule = overrides[i];
    if (rule.laterId === flight.id) {
      for (j = 0; j < remaining.length; j++) {
        if (remaining[j].id === rule.earlierId) return true;
      }
    }
  }
  return false;
};

RunwayIQ.findOverrideForFlight = function findOverrideForFlight(flightId, overrides) {
  var i;
  if (!overrides || overrides.length === 0) return null;
  for (i = overrides.length - 1; i >= 0; i--) {
    if (overrides[i].overrideFlightId === flightId) {
      return {
        flightId: overrides[i].overrideFlightId,
        reason: overrides[i].reason
      };
    }
  }
  return null;
};

RunwayIQ.selectNextFlight = function selectNextFlight(candidates, strategy, simTimeSec, lastSlot, feasibleLandings, closures, existingSlots) {
  var i;
  var flight;
  var earliestStart;
  var noWakeStart;
  var wakeDelay;
  var slot;
  var openSec = lastSlot && lastSlot.endSec > simTimeSec ? lastSlot.endSec : simTimeSec;
  var breakdown;
  var info;
  var best = null;
  var bestInfo = null;
  var choices = [];

  for (i = 0; i < candidates.length; i++) {
    flight = candidates[i];
    earliestStart = RunwayIQ.getEarliestStartWithClosures(flight, lastSlot, simTimeSec, closures, existingSlots);
    noWakeStart = RunwayIQ.getEarliestStartWithClosures(flight, null, openSec, closures, existingSlots);
    wakeDelay = (earliestStart !== null && noWakeStart !== null) ? (earliestStart - noWakeStart) / 60 : 0;
    if (strategy === "RUNWAYIQ") {
      slot = RunwayIQ.buildScheduleEntry(flight, earliestStart);
      // Count the separation that would delay the earliest next opening.
      wakeDelay += RunwayIQ.getFollowingWakeDelay(slot, candidates, closures, existingSlots);
    }
    breakdown = RunwayIQ.getOrdinaryScoreBreakdown(flight, simTimeSec, earliestStart, wakeDelay);

    info = {
      flight: flight,
      earliestStart: earliestStart,
      tierName: breakdown.safetyTier,
      tierRank: breakdown.safetyRank,
      reserveLossCount: 0,
      score: breakdown.totalScore,
      breakdown: breakdown,
      requestTimeSec: flight.requestTimeSec,
      id: flight.id
    };

    if (strategy === "FCFS") {
      // FCFS: safety/eligibility is handled outside; among eligible, earliest request wins.
      if (best === null || RunwayIQ.compareFcfs(info, bestInfo) < 0) {
        best = flight;
        bestInfo = info;
      }
    } else if (strategy === "LANDINGS_FIRST") {
      if (best === null || RunwayIQ.compareLandingsFirst(info, bestInfo) < 0) {
        best = flight;
        bestInfo = info;
      }
    } else if (strategy === "RUNWAYIQ") {
      // Compare only landings that can still reach reserve if booked now.
      info.reserveLossCount = RunwayIQ.countReserveLosses(slot, feasibleLandings || [], simTimeSec, closures, existingSlots);
      choices.push({
        id: info.id,
        tierRank: info.tierRank,
        reserveLossCount: info.reserveLossCount,
        breakdown: info.breakdown,
        requestTimeSec: info.requestTimeSec
      });
      if (best === null || RunwayIQ.compareCandidates(info, bestInfo) < 0) {
        best = flight;
        bestInfo = info;
      }
    } else {
      throw "Unknown strategy: " + strategy;
    }
  }

  return {
    flight: best,
    info: bestInfo,
    choices: choices
  };
};

RunwayIQ.compareFcfs = function compareFcfs(a, b) {
  // Safety precedence applies: emergency/fuel tiers cannot be ignored by FCFS.
  if (a.tierRank !== b.tierRank) {
    return b.tierRank - a.tierRank;
  }
  if (a.requestTimeSec !== b.requestTimeSec) {
    return a.requestTimeSec - b.requestTimeSec;
  }
  if (a.id < b.id) {
    return -1;
  }
  if (a.id > b.id) {
    return 1;
  }
  return 0;
};

RunwayIQ.compareLandingsFirst = function compareLandingsFirst(a, b) {
  var aLanding = a.flight.operation === "LAND" ? 1 : 0;
  var bLanding = b.flight.operation === "LAND" ? 1 : 0;
  // Safety precedence applies first.
  if (a.tierRank !== b.tierRank) {
    return b.tierRank - a.tierRank;
  }
  // Forced/emergency tiers preserve safety precedence; landing preference applies to ordinary queue.
  if (a.tierRank === RunwayIQ.CONFIG.PRIORITY_TIERS.NORMAL && aLanding !== bLanding) {
    return bLanding - aLanding;
  }
  if (a.requestTimeSec !== b.requestTimeSec) {
    return a.requestTimeSec - b.requestTimeSec;
  }
  if (a.id < b.id) {
    return -1;
  }
  if (a.id > b.id) {
    return 1;
  }
  return 0;
};

RunwayIQ.scheduleFlights = function scheduleFlights(inputFlights, options) {
  var opts = options || {};
  var simTimeSec = opts.simTimeSec;
  var strategy = opts.strategy || "RUNWAYIQ";
  var automaticDiversion = opts.requireDiversionApproval !== true;
  var closures = opts.closures || [];
  var overrides = opts.overrides || [];
  var flights = RunwayIQ.cloneFlights(inputFlights);
  var slots = RunwayIQ.cloneSlots(opts.existingSlots || []);
  var alerts = [];
  var remaining = [];
  var diverted = [];
  var schedule = [];
  var i;
  var flight;
  var evalAtSim;
  var safetyPass;
  var candidates;
  var readyCandidates;
  var selectableCandidates;
  var feasibleLandings;
  var readyAt;
  var runwayOpen;
  var minActualStart;
  var usable;
  var selection;
  var selected;
  var info;
  var entry;
  var actualStart;
  var lastSlot;
  var waitMin;
  var retry;
  var idx;
  var details;
  var projectedFuel;
  var previousEntry = null;
  var previousChoices = [];
  var unscheduledReason;

  if (typeof simTimeSec !== "number") {
    throw "scheduleFlights requires options.simTimeSec";
  }

  // Current slot immutable: copy as-is, never assign into it.
  for (i = 0; i < slots.length; i++) {
    if (!slots[i].id && slots[i].flightId) slots[i].id = slots[i].flightId;
    schedule.push(slots[i]);
  }

  // Initial eligibility/diversion pass at sim time.
  for (i = 0; i < flights.length; i++) {
    flight = flights[i];
    evalAtSim = RunwayIQ.evaluateFlightAtTime(flight, simTimeSec);
    if (evalAtSim.fuelStatus === "MAYDAY FUEL") {
      RunwayIQ.createAlert(alerts, "MAYDAY_FUEL", flight.id,
        flight.id + " is MAYDAY FUEL at " + RunwayIQ.secondsToHM(simTimeSec),
        simTimeSec,
        { fuelAtSim: evalAtSim.fuelAtSim, reserveMin: evalAtSim.reserveMin, divertPossible: evalAtSim.divertPossible });
    }
    if (automaticDiversion && flight.operation === "LAND" &&
        evalAtSim.fuelAtSim < evalAtSim.reserveMin && evalAtSim.divertPossible) {
      diverted.push({
        id: flight.id,
        reason: "DIVERTED",
        fuelAtSim: evalAtSim.fuelAtSim,
        reserveMin: evalAtSim.reserveMin,
        alternateMin: flight.alternateMin
      });
      RunwayIQ.createAlert(alerts, "DIVERTED", flight.id,
        flight.id + " diverted: projected below reserve but alternate reachable",
        simTimeSec,
        { fuelAtSim: evalAtSim.fuelAtSim, reserveMin: evalAtSim.reserveMin, alternateMin: flight.alternateMin });
    } else {
      remaining.push(flight);
    }
  }

  // Book slots until no eligible candidates remain.
  safetyPass = 0;
  while (remaining.length > 0) {
    safetyPass += 1;
    if (safetyPass > 10000) {
      throw "Scheduler exceeded safety pass limit";
    }

    lastSlot = RunwayIQ.findLastSlot(schedule);
    // Projected requests become ready as the runway timeline advances.
    runwayOpen = RunwayIQ.ceilToMinute(lastSlot && lastSlot.endSec > simTimeSec ? lastSlot.endSec : simTimeSec);
    candidates = [];
    readyCandidates = [];
    feasibleLandings = [];
    minActualStart = Infinity;

    for (i = 0; i < remaining.length; i++) {
      flight = remaining[i];
      actualStart = RunwayIQ.getEarliestStartWithClosures(flight, lastSlot, simTimeSec, closures, schedule);
      if (actualStart === null) continue;
      usable = RunwayIQ.isUsableAtStart(flight, simTimeSec, actualStart);
      if (flight.operation === "LAND" && usable.usable) feasibleLandings.push(flight);
      if (usable.usable || (flight.operation === "LAND" && (!automaticDiversion || !usable.divertPossible))) {
        candidates.push(flight);
        if (actualStart < minActualStart) minActualStart = actualStart;
      }
    }

    if (minActualStart !== Infinity && minActualStart > runwayOpen) {
      runwayOpen = minActualStart;
    }
    for (i = 0; i < candidates.length; i++) {
      readyAt = RunwayIQ.getEarliestStartForCandidate(candidates[i], null, simTimeSec);
      if (readyAt <= runwayOpen) readyCandidates.push(candidates[i]);
    }

    if (readyCandidates.length > 0) {
      candidates = readyCandidates;
    }

    if (candidates.length === 0) {
      // No flight can be scheduled at its earliest possible start; divert remaining landings if possible.
      for (i = 0; i < remaining.length; i++) {
        flight = remaining[i];
        actualStart = RunwayIQ.getEarliestStartWithClosures(flight, lastSlot, simTimeSec, closures, schedule);
        evalAtSim = RunwayIQ.evaluateFlightAtTime(flight, simTimeSec);
        projectedFuel = actualStart === null ? evalAtSim.fuelAtSim : RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, actualStart);
        if (automaticDiversion && flight.operation === "LAND" &&
            projectedFuel < evalAtSim.reserveMin && evalAtSim.divertPossible) {
          diverted.push({
            id: flight.id,
            reason: "DIVERTED_LATE",
            fuelAtSim: projectedFuel,
            reserveMin: evalAtSim.reserveMin,
            alternateMin: flight.alternateMin
          });
          RunwayIQ.createAlert(alerts, "DIVERTED", flight.id,
            flight.id + " diverted during scheduling: no usable runway slot before reserve",
            simTimeSec,
            { fuelAtSim: projectedFuel, reserveMin: evalAtSim.reserveMin });
        } else {
          unscheduledReason = actualStart === null ? " · runway closed" : "";
          RunwayIQ.createAlert(alerts, "UNSCHEDULED", flight.id,
            flight.id + " could not be scheduled" + unscheduledReason,
            simTimeSec,
            { operation: flight.operation, fuelAtSim: projectedFuel, reserveMin: evalAtSim.reserveMin });
        }
      }
      remaining = [];
      break;
    }

    if (strategy === "RUNWAYIQ" && overrides.length > 0) {
      selectableCandidates = [];
      for (i = 0; i < candidates.length; i++) {
        if (!RunwayIQ.isBlockedByOverride(candidates[i], remaining, overrides)) {
          selectableCandidates.push(candidates[i]);
        }
      }
      if (selectableCandidates.length > 0) {
        candidates = selectableCandidates;
      }
    }

    selection = RunwayIQ.selectNextFlight(candidates, strategy, simTimeSec, lastSlot, feasibleLandings, closures, schedule);
    selected = selection.flight;
    info = selection.info;
    actualStart = info.earliestStart;

    // Verify no overlap (defensive). If overlap, move to next free boundary and past closures.
    entry = RunwayIQ.buildScheduleEntry(selected, actualStart);
    retry = 0;
    while (RunwayIQ.hasOverlapAgainstSlots(entry.startSec, entry.endSec, schedule) ||
        RunwayIQ.findOverlappingClosure(entry.startSec, entry.endSec, closures) !== null) {
      retry += 1;
      if (retry > 1000) {
        throw "Overlap resolution exceeded retry limit for " + selected.id;
      }
      entry.startSec += 60;
      entry.endSec += 60;
    }

    waitMin = (entry.startSec - selected.requestTimeSec) / 60;
    if (waitMin < 0) {
      waitMin = 0;
    }

    details = {
      tier: info.tierName,
      score: info.score,
      waitMin: waitMin,
      projectedFuelAtStart: RunwayIQ.getProjectedFuelAtStart(selected, simTimeSec, entry.startSec)
    };
    details.projectedFuelStatus = RunwayIQ.getFuelStatus(selected, details.projectedFuelAtStart);
    details.priorityBreakdown = info.breakdown;
    details.reserveLossCount = info.reserveLossCount;
    if (strategy === "RUNWAYIQ") {
      details.override = RunwayIQ.findOverrideForFlight(selected.id, overrides);
    }
    entry.details = details;
    entry.alerts = [];

    if (details.tier === "MAYDAY_FUEL") {
      RunwayIQ.createAlert(entry.alerts, "MAYDAY_FUEL", selected.id,
        selected.id + " booked as MAYDAY FUEL", entry.startSec, details);
    }
    if (selected.emergencyType && selected.emergencyType !== "NONE") {
      RunwayIQ.createAlert(entry.alerts, selected.emergencyType, selected.id,
        selected.id + " booked with emergency " + selected.emergencyType, entry.startSec, details);
    }
    if (details.tier === "OVERWAIT_TAKEOFF") {
      RunwayIQ.createAlert(entry.alerts, "OVERWAIT_TAKEOFF", selected.id,
        selected.id + " takeoff over-wait preemption", entry.startSec, details);
    }

    if (previousEntry && strategy === "RUNWAYIQ") {
      previousEntry.details.nextChoice = { id: entry.id, candidate: null };
      for (i = 0; i < previousChoices.length; i++) {
        if (previousChoices[i].id === entry.id) {
          previousEntry.details.nextChoice.candidate = previousChoices[i];
          break;
        }
      }
    }
    previousEntry = entry;
    previousChoices = selection.choices;
    schedule.push(entry);

    // remove selected from remaining
    idx = -1;
    for (i = 0; i < remaining.length; i++) {
      if (remaining[i].id === selected.id) {
        idx = i;
      }
    }
    if (idx > -1) {
      for (i = idx; i < remaining.length - 1; i++) remaining[i] = remaining[i + 1];
      remaining.length = remaining.length - 1;
    }
  }

  return {
    strategy: strategy,
    simTimeSec: simTimeSec,
    schedule: schedule,
    diverted: diverted,
    alerts: alerts
  };
};
