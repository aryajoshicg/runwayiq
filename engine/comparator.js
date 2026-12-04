/*
 * RunwayIQ Stage 1 - strategy comparison for the pending queue.
 * Safety precedence remains active in all strategies; comparison highlights policy differences.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.compareStrategies = function compareStrategies(flights, options) {
  var opts = options || {};
  var strategies = opts.strategies || ["FCFS", "LANDINGS_FIRST", "RUNWAYIQ"];
  var existingSlots = opts.existingSlots || [];
  var lastSlot = RunwayIQ.findLastSlot(existingSlots);
  var excludedIds = opts.excludeIds || [];
  var priorityIds = [];
  var results = [];
  var i;
  var strategy;
  var result;
  var schedule;
  var j;
  var entry;
  var waitMin;
  var totalWait;
  var count;
  var landings;
  var takeoffs;
  var maxWait;
  var fuelRiskCount;
  var margin;
  var minimumMargin;
  var minimumMarginId;
  var belowReserveCount;
  var totalPriorityWait;
  var scheduledPriorityCount;
  var finishSec;
  var flight;
  var earliestStart;

  // Freeze the priority cohort at the first available slot so every row measures the same flights.
  for (i = 0; i < flights.length; i++) {
    flight = flights[i];
    if (RunwayIQ.arrayIncludes(excludedIds, flight.id)) continue;
    earliestStart = RunwayIQ.getEarliestStartWithClosures(flight, lastSlot, opts.simTimeSec, opts.closures || [], existingSlots);
    if (earliestStart === null) earliestStart = opts.simTimeSec;
    if (RunwayIQ.getPriorityTier(flight, opts.simTimeSec, earliestStart).name !== "NORMAL") {
      priorityIds.push(flight.id);
    }
  }

  for (i = 0; i < strategies.length; i++) {
    strategy = strategies[i];
    result = RunwayIQ.scheduleFlights(flights, {
      simTimeSec: opts.simTimeSec,
      existingSlots: existingSlots,
      closures: opts.closures || [],
      strategy: strategy
    });
    schedule = result.schedule;
    totalWait = 0;
    count = 0;
    landings = 0;
    takeoffs = 0;
    maxWait = 0;
    fuelRiskCount = result.diverted.length;
    minimumMargin = null;
    minimumMarginId = null;
    belowReserveCount = 0;
    totalPriorityWait = 0;
    scheduledPriorityCount = 0;
    finishSec = opts.simTimeSec;
    for (j = existingSlots.length; j < schedule.length; j++) {
      entry = schedule[j];
      if (RunwayIQ.arrayIncludes(excludedIds, entry.id)) continue;
      if (entry.endSec > finishSec) finishSec = entry.endSec;
      if (typeof entry.requestTimeSec === "number") {
        waitMin = (entry.startSec - entry.requestTimeSec) / 60;
        if (waitMin < 0) {
          waitMin = 0;
        }
        totalWait += waitMin;
        count += 1;
        if (RunwayIQ.arrayIncludes(priorityIds, entry.id)) {
          totalPriorityWait += waitMin;
          scheduledPriorityCount += 1;
        }
        if (waitMin > maxWait) {
          maxWait = waitMin;
        }
      }
      if (entry.operation === "LAND") {
        landings += 1;
        if (entry.details.projectedFuelStatus !== "OK") fuelRiskCount += 1;
        margin = entry.details.projectedFuelAtStart - RunwayIQ.getReserveMinutes(entry.wake);
        if (minimumMargin === null || margin < minimumMargin ||
            (margin === minimumMargin && entry.id < minimumMarginId)) {
          minimumMargin = margin;
          minimumMarginId = entry.id;
        }
        if (margin < 0) belowReserveCount += 1;
      } else if (entry.operation === "TAKEOFF") {
        takeoffs += 1;
      }
    }
    results.push({
      strategy: strategy,
      scheduled: count,
      landings: landings,
      takeoffs: takeoffs,
      avgWaitMin: count === 0 ? 0 : totalWait / count,
      maxWaitMin: maxWait,
      fuelRiskCount: fuelRiskCount,
      minimumFuelMarginMin: minimumMargin,
      minimumFuelFlightId: minimumMarginId,
      belowReserveCount: belowReserveCount,
      avgPriorityWaitMin: scheduledPriorityCount === 0 ? null : totalPriorityWait / scheduledPriorityCount,
      priorityFlightCount: priorityIds.length,
      scheduledPriorityCount: scheduledPriorityCount,
      makespanMin: (finishSec - opts.simTimeSec) / 60,
      diverted: result.diverted.length,
      alerts: result.alerts.length
    });
  }
  return results;
};

RunwayIQ.arrayIncludes = function arrayIncludes(arr, value) {
  var i;
  for (i = 0; i < arr.length; i++) {
    if (arr[i] === value) {
      return true;
    }
  }
  return false;
};
