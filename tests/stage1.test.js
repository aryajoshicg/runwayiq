/*
 * RunwayIQ Stage 1 runnable tests.
 * Run with:
 *   cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/assert.js tests/stage1.test.js | node
 * This avoids JS modules while keeping engine files shareable.
 */

test("exact worked baseline schedule", function () {
  var result = RunwayIQ.scheduleFlights(RunwayIQ.BASELINE.flights, {
    simTimeSec: RunwayIQ.BASELINE.simTimeSec,
    existingSlots: RunwayIQ.BASELINE.existingSlots,
    strategy: "RUNWAYIQ"
  });
  var schedule = result.schedule;
  var i;
  var entry;
  var actualIds = [];
  for (i = 1; i < schedule.length; i++) {
    actualIds.push(schedule[i].id);
  }
  assertEqual(actualIds.length, 7, "baseline scheduled count");
  for (i = 0; i < RunwayIQ.BASELINE_EXPECTED_ORDER.length; i++) {
    assertEqual(actualIds[i], RunwayIQ.BASELINE_EXPECTED_ORDER[i], "baseline order at " + i);
  }

  assertEqual(RunwayIQ.secondsToHM(schedule[1].startSec), "14:01", "AI203 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[1].endSec), "14:09", "AI203 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[2].startSec), "14:11", "6E442 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[2].endSec), "14:18", "6E442 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[3].startSec), "14:18", "UK811 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[3].endSec), "14:24", "UK811 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[4].startSec), "14:24", "SG120 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[4].endSec), "14:29", "SG120 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[5].startSec), "14:29", "EK501 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[5].endSec), "14:39", "EK501 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[6].startSec), "14:42", "AI877 start");
  assertEqual(RunwayIQ.secondsToHM(schedule[6].endSec), "14:47", "AI877 end");
  assertEqual(RunwayIQ.secondsToHM(schedule[7].startSec), "14:47", "QR556 start without an extra wake gap");
  assertEqual(RunwayIQ.secondsToHM(schedule[7].endSec), "14:55", "QR556 end");
});

test("no overlap across mixed operations and strategies", function () {
  var strategies = ["FCFS", "LANDINGS_FIRST", "RUNWAYIQ"];
  var s;
  var result;
  var schedule;
  var i;
  var j;
  var a;
  var b;
  var gapMin;
  for (s = 0; s < strategies.length; s++) {
    result = RunwayIQ.scheduleFlights(RunwayIQ.BASELINE.flights, {
      simTimeSec: RunwayIQ.BASELINE.simTimeSec,
      existingSlots: RunwayIQ.BASELINE.existingSlots,
      strategy: strategies[s]
    });
    schedule = result.schedule;
    for (i = 0; i < schedule.length; i++) {
      for (j = i + 1; j < schedule.length; j++) {
        a = schedule[i];
        b = schedule[j];
        assert(!RunwayIQ.isOverlapping(a.startSec, a.endSec, b.startSec, b.endSec),
          strategies[s] + " overlap " + a.id + "/" + b.id);
      }
    }
    for (i = 1; i < schedule.length; i++) {
      a = schedule[i - 1];
      b = schedule[i];
      gapMin = RunwayIQ.getWakeGapMinutes(a.wake, b.wake);
      assert(b.startSec >= a.endSec + gapMin * 60,
        strategies[s] + " wake gap violated " + a.id + "->" + b.id);
    }
  }
});

test("gap matrix and whole-minute ceiling", function () {
  assertEqual(RunwayIQ.getWakeGapMinutes("HEAVY", "LIGHT"), 2, "H->L");
  assertEqual(RunwayIQ.getWakeGapMinutes("HEAVY", "MEDIUM"), 2, "H->M");
  assertEqual(RunwayIQ.getWakeGapMinutes("SUPER", "LIGHT"), 3, "S->L");
  assertEqual(RunwayIQ.getWakeGapMinutes("SUPER", "MEDIUM"), 3, "S->M");
  assertEqual(RunwayIQ.getWakeGapMinutes("SUPER", "HEAVY"), 3, "S->H");
  assertEqual(RunwayIQ.getWakeGapMinutes("SUPER", "SUPER"), 3, "S->S");
  assertEqual(RunwayIQ.getWakeGapMinutes("LIGHT", "HEAVY"), 0, "L->H");
  assertEqual(RunwayIQ.secondsToMinutesCeil(48), 1, "48s ceil");
  assertEqual(RunwayIQ.secondsToMinutesCeil(60), 1, "60s ceil");
  assertEqual(RunwayIQ.secondsToMinutesCeil(61), 2, "61s ceil");
});

test("fuel threshold edge cases and boundary behavior", function () {
  var light = { operation: "LAND", wake: "LIGHT", initialFuelMin: 65, requestTimeSec: 0, alternateMin: 10, emergencyType: "NONE" };
  var med = { operation: "LAND", wake: "MEDIUM", initialFuelMin: 80, requestTimeSec: 0, alternateMin: 10, emergencyType: "NONE" };
  var lightAt45 = RunwayIQ.getFuelStatus(light, 45);
  var lightAt44 = RunwayIQ.getFuelStatus(light, 44);
  var medAt30 = RunwayIQ.getFuelStatus(med, 30);
  var medAt29 = RunwayIQ.getFuelStatus(med, 29);
  assertEqual(RunwayIQ.getFuelStatus(med, 60), "OK", "OK boundary");
  assertEqual(RunwayIQ.getFuelStatus(med, 59), "WATCH", "WATCH upper");
  assertEqual(RunwayIQ.getFuelStatus(med, 45), "WATCH", "WATCH lower");
  assertEqual(RunwayIQ.getFuelStatus(med, 44), "MIN FUEL", "MIN FUEL below watch");
  assertEqual(lightAt45, "MIN FUEL", "Light exactly 45 conservative MIN FUEL");
  assertEqual(lightAt44, "MAYDAY FUEL", "Light below reserve MAYDAY");
  assertEqual(medAt30, "MIN FUEL", "Medium at reserve MIN FUEL");
  assertEqual(medAt29, "MAYDAY FUEL", "Medium below reserve MAYDAY");
});

test("diversion equality and insufficiency", function () {
  var equal = { operation: "LAND", wake: "MEDIUM", initialFuelMin: 45, requestTimeSec: 0, alternateMin: 15, emergencyType: "NONE" };
  var insufficient = { operation: "LAND", wake: "MEDIUM", initialFuelMin: 44, requestTimeSec: 0, alternateMin: 15, emergencyType: "NONE" };
  assertEqual(RunwayIQ.canDivert(equal, 45), true, "equality can divert");
  assertEqual(RunwayIQ.canDivert(insufficient, 44), false, "insufficient cannot divert");
});

test("MAYDAY FUEL preempts and cannot divert", function () {
  var flights = RunwayIQ.cloneFlights(RunwayIQ.BASELINE.flights);
  flights.push({
    id: "BA118",
    operation: "LAND",
    wake: "MEDIUM",
    requestTimeSec: 13 * 3600 + 59 * 60,
    initialFuelMin: 30,
    alternateMin: 15,
    emergencyType: "NONE"
  });
  var result = RunwayIQ.scheduleFlights(flights, {
    simTimeSec: 14 * 3600,
    existingSlots: RunwayIQ.BASELINE.existingSlots,
    strategy: "RUNWAYIQ"
  });
  var schedule = result.schedule;
  var ids = [];
  var i;
  var ba118Entry = null;
  for (i = 1; i < schedule.length; i++) {
    ids.push(schedule[i].id);
    if (schedule[i].id === "BA118") {
      ba118Entry = schedule[i];
    }
  }
  assert(ids.indexOf("BA118") !== -1, "BA118 scheduled");
  assert(ids.indexOf("BA118") < ids.indexOf("6E442"), "BA118 preempts ordinary queue");
  assert(ba118Entry !== null, "BA118 entry exists");
  assertEqual(ba118Entry.details.tier, "MAYDAY_FUEL", "BA118 tier");
  var ba118Eval = RunwayIQ.evaluateFlightAtTime(flights[flights.length - 1], 14 * 3600);
  assertEqual(ba118Eval.fuelStatus, "MAYDAY FUEL", "BA118 status");
  assertEqual(ba118Eval.divertPossible, false, "BA118 cannot divert");
});

test("aged departures are prioritized by RUNWAYIQ", function () {
  var sim = 15 * 3600;
  var flights = [
    { id: "DEP1", operation: "TAKEOFF", wake: "MEDIUM", requestTimeSec: sim - 25 * 60, initialFuelMin: 120, alternateMin: 15, emergencyType: "NONE" },
    { id: "ARR1", operation: "LAND", wake: "MEDIUM", requestTimeSec: sim - 5 * 60, initialFuelMin: 90, alternateMin: 15, emergencyType: "NONE" }
  ];
  var result = RunwayIQ.scheduleFlights(flights, {
    simTimeSec: sim,
    existingSlots: [],
    strategy: "RUNWAYIQ"
  });
  assertEqual(result.schedule[0].id, "DEP1", "over-wait takeoff first");
  assertEqual(result.schedule[0].details.tier, "OVERWAIT_TAKEOFF", "over-wait tier");
});

test("seeded traffic deterministic and data constraints", function () {
  var a = RunwayIQ.generateTraffic({ seed: 42, count: 12, startSec: 14 * 3600 });
  var b = RunwayIQ.generateTraffic({ seed: 42, count: 12, startSec: 14 * 3600 });
  var i;
  var hasLand = false;
  var hasTakeoff = false;
  var hasLightOrMedium = false;
  var hasHeavyOrSuper = false;
  assertEqual(a.length, 12, "traffic count");
  for (i = 0; i < a.length; i++) {
    assertEqual(a[i].id, b[i].id, "deterministic id " + i);
    assertEqual(a[i].operation, b[i].operation, "deterministic op " + i);
    assertEqual(a[i].wake, b[i].wake, "deterministic wake " + i);
    assertEqual(a[i].initialFuelMin, b[i].initialFuelMin, "deterministic fuel " + i);
    if (a[i].operation === "LAND") hasLand = true;
    if (a[i].operation === "TAKEOFF") hasTakeoff = true;
    if (a[i].wake === "LIGHT" || a[i].wake === "MEDIUM") hasLightOrMedium = true;
    if (a[i].wake === "HEAVY" || a[i].wake === "SUPER") hasHeavyOrSuper = true;
    var rare = a[i].initialFuelMin >= 30 && a[i].initialFuelMin <= 50;
    var normal = a[i].initialFuelMin >= 60 && a[i].initialFuelMin <= 120;
    assert(rare || normal, "traffic endurance in allowed ranges for " + a[i].id);
  }
  assert(hasLand && hasTakeoff, "mixed ops");
  assert(hasLightOrMedium && hasHeavyOrSuper, "mixed sizes");
});

test("baseline fuel/wait states at 14:00", function () {
  var ai203 = RunwayIQ.BASELINE.flights[0];
  var e6442 = RunwayIQ.BASELINE.flights[1];
  var ai203Eval = RunwayIQ.evaluateFlightAtTime(ai203, 14 * 3600);
  var e6442Eval = RunwayIQ.evaluateFlightAtTime(e6442, 14 * 3600);
  assertNear(ai203Eval.fuelAtSim, 40, 0.0001, "AI203 fuel at 14:00");
  assertEqual(ai203Eval.fuelStatus, "MIN FUEL", "AI203 status");
  assertNear(e6442Eval.fuelAtSim, 65, 0.0001, "6E442 fuel at 14:00");
  assertEqual(e6442Eval.fuelStatus, "OK", "6E442 current fuel status");
});

test("reserve lookahead protects a feasible landing against a higher ordinary score", function () {
  var flights = [
    { id: "OLD", operation: "LAND", wake: "MEDIUM", requestTimeSec: 0, initialFuelMin: 150, alternateMin: 15 },
    { id: "LOW", operation: "LAND", wake: "LIGHT", requestTimeSec: 19 * 60, initialFuelMin: 47, alternateMin: 15 }
  ];
  var opts = { simTimeSec: 20 * 60 };
  var slots = RunwayIQ.scheduleFlights(flights, opts).schedule;
  assertEqual(slots[0].id, "LOW", "protects a reachable reserve");
  assertEqual(slots[0].details.tier, "NORMAL", "landing is still routine");
  assertEqual(slots[0].details.reserveLossCount, 0, "winner keeps the next landing feasible");
  assertEqual(slots[0].details.nextChoice.candidate.reserveLossCount, 1, "competing order crosses reserve");
  assert(slots[0].details.score < slots[0].details.nextChoice.candidate.breakdown.totalScore,
    "ordinary score alone would pick the other flight");
  assertEqual(slots[0].details.projectedFuelAtStart, 46, "light landing has one minute above reserve");
  opts.strategy = "FCFS";
  assertEqual(RunwayIQ.scheduleFlights(flights, opts).schedule[1].details.tier, "MAYDAY_FUEL",
    "FIFO waits until the warning has become a fuel emergency");
  flights[0].emergencyType = "MAYDAY";
  opts.strategy = "RUNWAYIQ";
  assertEqual(RunwayIQ.scheduleFlights(flights, opts).schedule[0].id, "OLD", "declared Mayday still takes precedence");
});

test("wake separation and duration influence the same-tier score", function () {
  var flights = [
    { id: "A-HEAVY", operation: "TAKEOFF", wake: "HEAVY", requestTimeSec: 0 },
    { id: "B-LIGHT", operation: "TAKEOFF", wake: "LIGHT", requestTimeSec: 0 }
  ];
  var slots = RunwayIQ.scheduleFlights(flights, { simTimeSec: 0 }).schedule;
  var competing = slots[0].details.nextChoice.candidate.breakdown;
  assertEqual(slots[0].id, "B-LIGHT", "shorter slot first");
  assertEqual(competing.wakeDelayMin, 2, "heavy-first adds two minutes of separation");
  assertEqual(competing.wakePenalty, 400, "separation counts in the score");
  assertEqual(competing.durationPenalty, 1600, "slot duration counts in the score");
  assertEqual(slots[1].endSec, 13 * 60, "both use the runway with no idle wake gap");
});

test("readiness follows the projected timeline and respects go-around delays", function () {
  var flights = [
    { id: "A", operation: "TAKEOFF", wake: "MEDIUM", requestTimeSec: 0 },
    { id: "B", operation: "TAKEOFF", wake: "MEDIUM", requestTimeSec: 0 },
    { id: "C", operation: "TAKEOFF", wake: "LIGHT", requestTimeSec: 3 * 60, emergencyType: "MAYDAY" },
    { id: "D", operation: "TAKEOFF", wake: "LIGHT", requestTimeSec: 0, readyAfterSec: 8 * 60, emergencyType: "MAYDAY" }
  ];
  ["FCFS", "LANDINGS_FIRST", "RUNWAYIQ"].forEach(function (strategy) {
    var slots = RunwayIQ.scheduleFlights(flights, {simTimeSec: 0, strategy: strategy}).schedule;
    assertEqual(slots[0].id, "A", strategy + " can use the first opening immediately");
    assertEqual(slots[1].id, "C", strategy + " considers the latest eligible arrival");
    assertEqual(slots[1].startSec, 6 * 60, strategy + " fits the new request after the first slot");
    assertEqual(slots[2].id, "D", strategy + " considers the released go-around");
  });
});

reportTests();
