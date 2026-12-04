/*
 * RunwayIQ Stage 1 - independent scheduler edge checks.
 *
 * Focus:
 * 1. Re-scheduling at later SIM clock times keeps the existing/active slot fixed.
 * 2. No strategy mutates the caller's flights array, flight objects, or active slot.
 * 3. The first newly booked slot starts at the whole-minute boundary after the
 *    active slot plus its wake gap (future-availability / race boundary).
 *
 * Scheduler contract (actual Stage 1 entrypoint):
 *   RunwayIQ.scheduleFlights(flights, options)
 *   options = { simTimeSec, strategy, existingSlots }
 *   returns { schedule, ... }
 *
 * This file uses only course-level JavaScript: var, functions, loops,
 * conditionals, arrays, objects, errors, and console.
 *
 * Run:
 *   cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js \
 *       engine/scheduler.js tests/edge-cases.js | node
 */

var RunwayIQ = RunwayIQ || {};

RunwayIQ.EDGE_STRATEGIES = ["FCFS", "LANDINGS_FIRST", "RUNWAYIQ"];

RunwayIQ.edgeAssert = function edgeAssert(condition, message) {
  if (!condition) {
    throw new Error("Edge check failed: " + message);
  }
};

RunwayIQ.edgeCopyObject = function edgeCopyObject(obj) {
  var copy = {};
  var key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      copy[key] = obj[key];
    }
  }
  return copy;
};

RunwayIQ.edgeCopyArrayOfObjects = function edgeCopyArrayOfObjects(arr) {
  var copy = [];
  var i;
  for (i = 0; i < arr.length; i++) {
    copy.push(RunwayIQ.edgeCopyObject(arr[i]));
  }
  return copy;
};

RunwayIQ.edgeAssertObjectUnchanged = function edgeAssertObjectUnchanged(obj, snapshot, label) {
  var keyCount = 0;
  var snapshotCount = 0;
  var key;

  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      keyCount += 1;
      RunwayIQ.edgeAssert(snapshot.hasOwnProperty(key), label + " gained property " + key);
      RunwayIQ.edgeAssert(obj[key] === snapshot[key],
        label + " changed " + key + " from " + snapshot[key] + " to " + obj[key]);
    }
  }
  for (key in snapshot) {
    if (snapshot.hasOwnProperty(key)) {
      snapshotCount += 1;
    }
  }
  RunwayIQ.edgeAssert(keyCount === snapshotCount, label + " lost or added a property");
};

RunwayIQ.edgeAssertArrayUnchanged = function edgeAssertArrayUnchanged(arr, snapshots, refs, label) {
  var i;
  RunwayIQ.edgeAssert(arr.length === snapshots.length, label + " array length changed");
  for (i = 0; i < arr.length; i++) {
    RunwayIQ.edgeAssert(arr[i] === refs[i], label + " item " + i + " was replaced");
    RunwayIQ.edgeAssertObjectUnchanged(arr[i], snapshots[i], label + " item " + i);
  }
};

RunwayIQ.edgeMakeActiveSlot = function edgeMakeActiveSlot() {
  return {
    flightId: "LH760",
    operation: "LAND",
    wake: "HEAVY",
    startSec: 13 * 3600 + 52 * 60 + 48,
    endSec: 14 * 3600 + 48,
    durationMin: 8,
    requestTimeSec: 13 * 3600 + 52 * 60 + 48,
    emergencyType: "NONE"
  };
};

RunwayIQ.edgeMakeFlights = function edgeMakeFlights() {
  return [
    {
      id: "AI203",
      operation: "LAND",
      wake: "HEAVY",
      requestTimeSec: 14 * 3600,
      initialFuelMin: 40,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "6E442",
      operation: "LAND",
      wake: "MEDIUM",
      requestTimeSec: 14 * 3600,
      initialFuelMin: 65,
      alternateMin: 20,
      emergencyType: "NONE"
    },
    {
      id: "UK811",
      operation: "TAKEOFF",
      wake: "MEDIUM",
      requestTimeSec: 14 * 3600 + 10,
      initialFuelMin: 90,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "SG120",
      operation: "LAND",
      wake: "LIGHT",
      requestTimeSec: 14 * 3600 + 20,
      initialFuelMin: 80,
      alternateMin: 20,
      emergencyType: "NONE"
    },
    {
      id: "EK501",
      operation: "TAKEOFF",
      wake: "SUPER",
      requestTimeSec: 14 * 3600 + 30,
      initialFuelMin: 120,
      alternateMin: 20,
      emergencyType: "NONE"
    },
    {
      id: "QR556",
      operation: "LAND",
      wake: "HEAVY",
      requestTimeSec: 14 * 3600 + 40,
      initialFuelMin: 100,
      alternateMin: 20,
      emergencyType: "NONE"
    }
  ];
};

RunwayIQ.edgeGetSchedule = function edgeGetSchedule(result) {
  if (result && result.schedule && typeof result.schedule.length === "number") {
    return result.schedule;
  }
  if (result && result.slots && typeof result.slots.length === "number") {
    return result.slots;
  }
  if (result && typeof result.length === "number") {
    return result;
  }
  throw new Error("Edge check failed: scheduler did not return a schedule array");
};

RunwayIQ.edgeSlotId = function edgeSlotId(slot) {
  if (slot.id) {
    return slot.id;
  }
  if (slot.flightId) {
    return slot.flightId;
  }
  return slot.planeId;
};

RunwayIQ.edgeSlotStart = function edgeSlotStart(slot) {
  if (typeof slot.startSec === "number") {
    return slot.startSec;
  }
  return slot.start;
};

RunwayIQ.edgeSlotEnd = function edgeSlotEnd(slot) {
  if (typeof slot.endSec === "number") {
    return slot.endSec;
  }
  return slot.end;
};

RunwayIQ.edgeFindActive = function edgeFindActive(schedule, activeSlot) {
  var matches = [];
  var i;
  var slot;
  for (i = 0; i < schedule.length; i++) {
    slot = schedule[i];
    if (RunwayIQ.edgeSlotId(slot) === activeSlot.flightId) {
      matches.push(slot);
    }
  }
  RunwayIQ.edgeAssert(matches.length === 1,
    "active slot " + activeSlot.flightId + " appeared " + matches.length + " times");
  return matches[0];
};

RunwayIQ.edgeAssertNoOverlap = function edgeAssertNoOverlap(schedule) {
  var i;
  var j;
  var a;
  var b;
  for (i = 0; i < schedule.length; i++) {
    for (j = i + 1; j < schedule.length; j++) {
      a = schedule[i];
      b = schedule[j];
      RunwayIQ.edgeAssert(
        RunwayIQ.edgeSlotEnd(a) <= RunwayIQ.edgeSlotStart(b) ||
          RunwayIQ.edgeSlotEnd(b) <= RunwayIQ.edgeSlotStart(a),
        "slots " + RunwayIQ.edgeSlotId(a) + " and " + RunwayIQ.edgeSlotId(b) + " overlap"
      );
    }
  }
};

RunwayIQ.edgeCeilMinute = function edgeCeilMinute(seconds) {
  return Math.ceil(seconds / 60) * 60;
};

RunwayIQ.edgeCheckActiveSlotStableAcrossClock = function edgeCheckActiveSlotStableAcrossClock(scheduleFn) {
  var times = [
    14 * 3600,
    14 * 3600 + 24,
    14 * 3600 + 47
  ];
  var baselineStart = null;
  var baselineEnd = null;
  var i;
  var active;
  var flights;
  var result;
  var schedule;
  var booked;
  var start;
  var end;

  for (i = 0; i < times.length; i++) {
    active = RunwayIQ.edgeMakeActiveSlot();
    flights = RunwayIQ.edgeMakeFlights();
    result = scheduleFn(flights, {
      simTimeSec: times[i],
      strategy: "RUNWAYIQ",
      existingSlots: [active]
    });
    schedule = RunwayIQ.edgeGetSchedule(result);
    booked = RunwayIQ.edgeFindActive(schedule, active);
    start = RunwayIQ.edgeSlotStart(booked);
    end = RunwayIQ.edgeSlotEnd(booked);

    RunwayIQ.edgeAssert(start === active.startSec,
      "active slot start moved from " + active.startSec + " to " + start + " at SIM " + times[i]);
    RunwayIQ.edgeAssert(end === active.endSec,
      "active slot end moved from " + active.endSec + " to " + end + " at SIM " + times[i]);

    if (baselineStart === null) {
      baselineStart = start;
      baselineEnd = end;
    } else {
      RunwayIQ.edgeAssert(start === baselineStart && end === baselineEnd,
        "active slot differs between repeated schedule calls");
    }

    RunwayIQ.edgeAssertNoOverlap(schedule);
  }
};

RunwayIQ.edgeCheckInputsNotMutated = function edgeCheckInputsNotMutated(scheduleFn) {
  var strategyIndex;
  var strategy;
  var active;
  var activeSnapshot;
  var existingSlots;
  var flights;
  var flightSnapshots;
  var flightRefs;
  var result;

  for (strategyIndex = 0; strategyIndex < RunwayIQ.EDGE_STRATEGIES.length; strategyIndex++) {
    strategy = RunwayIQ.EDGE_STRATEGIES[strategyIndex];
    active = RunwayIQ.edgeMakeActiveSlot();
    activeSnapshot = RunwayIQ.edgeCopyObject(active);
    existingSlots = [active];
    flights = RunwayIQ.edgeMakeFlights();
    flightSnapshots = RunwayIQ.edgeCopyArrayOfObjects(flights);
    flightRefs = [];
    var i;
    for (i = 0; i < flights.length; i++) {
      flightRefs.push(flights[i]);
    }

    result = scheduleFn(flights, {
      simTimeSec: 14 * 3600,
      strategy: strategy,
      existingSlots: existingSlots
    });
    RunwayIQ.edgeGetSchedule(result);

    RunwayIQ.edgeAssert(existingSlots.length === 1,
      strategy + " changed the existingSlots array length");
    RunwayIQ.edgeAssert(existingSlots[0] === active,
      strategy + " replaced the active slot in the caller's array");
    RunwayIQ.edgeAssertObjectUnchanged(active, activeSnapshot, strategy + " active slot");
    RunwayIQ.edgeAssertArrayUnchanged(flights, flightSnapshots, flightRefs, strategy + " flights");
  }
};

RunwayIQ.edgeCheckFutureAvailabilityBoundary = function edgeCheckFutureAvailabilityBoundary(scheduleFn) {
  var strategyIndex;
  var strategy;
  var active;
  var flights;
  var result;
  var schedule;
  var booked;
  var liveSlot;
  var gapMin;
  var gapSec;
  var expectedStart;
  var earliest = null;
  var i;
  var slot;
  var start;

  for (strategyIndex = 0; strategyIndex < RunwayIQ.EDGE_STRATEGIES.length; strategyIndex++) {
    strategy = RunwayIQ.EDGE_STRATEGIES[strategyIndex];
    active = RunwayIQ.edgeMakeActiveSlot();
    flights = RunwayIQ.edgeMakeFlights();
    result = scheduleFn(flights, {
      simTimeSec: 14 * 3600,
      strategy: strategy,
      existingSlots: [active]
    });
    schedule = RunwayIQ.edgeGetSchedule(result);

    for (i = 0; i < schedule.length; i++) {
      slot = schedule[i];
      if (RunwayIQ.edgeSlotId(slot) !== active.flightId) {
        start = RunwayIQ.edgeSlotStart(slot);
        if (earliest === null || start < earliest.startSec) {
          earliest = { startSec: start, slot: slot };
        }
      }
    }

    RunwayIQ.edgeAssert(earliest !== null,
      strategy + " scheduled no flight after the active slot");

    gapMin = RunwayIQ.getWakeGapMinutes(active.wake, earliest.slot.wake);
    gapSec = gapMin * 60;
    expectedStart = RunwayIQ.edgeCeilMinute(active.endSec + gapSec);

    RunwayIQ.edgeAssert(earliest.startSec === expectedStart,
      strategy + " first new slot starts at " + earliest.startSec +
        " but the whole-minute availability boundary is " + expectedStart);
  }
};

RunwayIQ.runSchedulerEdgeTests = function runSchedulerEdgeTests(scheduleFn) {
  var scheduler = scheduleFn || RunwayIQ.scheduleFlights;
  if (typeof scheduler !== "function") {
    throw new Error("Edge checks need a scheduler function, e.g. RunwayIQ.scheduleFlights");
  }

  RunwayIQ.edgeCheckActiveSlotStableAcrossClock(scheduler);
  RunwayIQ.edgeCheckInputsNotMutated(scheduler);
  RunwayIQ.edgeCheckFutureAvailabilityBoundary(scheduler);

  console.log("PASS: scheduler edge checks (active slot, input immutability, availability boundary)");
  return true;
};

// Auto-run when the engine files were loaded first, as in the command above.
if (typeof RunwayIQ.scheduleFlights === "function") {
  RunwayIQ.runSchedulerEdgeTests(RunwayIQ.scheduleFlights);
}
