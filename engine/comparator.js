/*
 * RunwayIQ Stage 1 - strategy comparison for ordinary flights.
 * Safety precedence remains active in all strategies; comparison highlights policy differences.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.compareStrategies = function compareStrategies(flights, options) {
  var opts = options || {};
  var strategies = opts.strategies || ["FCFS", "LANDINGS_FIRST", "RUNWAYIQ"];
  var results = [];
  var i;
  var strategy;
  var result;
  var schedule;
  var j;
  var entry;
  var waitMin;
  var totalWait = 0;
  var count = 0;
  var landings = 0;
  var takeoffs = 0;
  var maxWait = 0;
  var summary;

  for (i = 0; i < strategies.length; i++) {
    strategy = strategies[i];
    result = RunwayIQ.scheduleFlights(flights, {
      simTimeSec: opts.simTimeSec,
      existingSlots: opts.existingSlots || [],
      strategy: strategy
    });
    schedule = result.schedule;
    totalWait = 0;
    count = 0;
    landings = 0;
    takeoffs = 0;
    maxWait = 0;
    for (j = 0; j < schedule.length; j++) {
      entry = schedule[j];
      if (opts.excludeIds && RunwayIQ.arrayIncludes(opts.excludeIds, entry.id)) {
        continue;
      }
      if (typeof entry.requestTimeSec === "number") {
        waitMin = (entry.startSec - entry.requestTimeSec) / 60;
        if (waitMin < 0) {
          waitMin = 0;
        }
        totalWait += waitMin;
        count += 1;
        if (waitMin > maxWait) {
          maxWait = waitMin;
        }
      }
      if (entry.operation === "LAND") {
        landings += 1;
      } else if (entry.operation === "TAKEOFF") {
        takeoffs += 1;
      }
    }
    summary = {
      strategy: strategy,
      scheduled: count,
      landings: landings,
      takeoffs: takeoffs,
      avgWaitMin: count === 0 ? 0 : totalWait / count,
      maxWaitMin: maxWait,
      diverted: result.diverted.length,
      alerts: result.alerts.length
    };
    results.push(summary);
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
