/*
 * Board projection and comparison checks. See README for the Node command.
 */
test("board preserves second-level slot boundaries and runway countdown", function () {
  var baseline = RunwayIQ.BASELINE;
  var schedule = RunwayIQ.scheduleFlights(baseline.flights, {
    simTimeSec: baseline.simTimeSec,
    existingSlots: baseline.existingSlots
  });
  var board = RunwayIQ.createBoardState(baseline.simTimeSec, baseline.flights, baseline.existingSlots, schedule);
  assertEqual(board.activeSlot.startText, "13:52:48", "active start");
  assertEqual(board.activeSlot.endText, "14:00:48", "active end");
  assertEqual(board.runwayCountdownSec, 48, "LH760 still occupies the runway");
  assertEqual(board.nextSlot.startText, "14:01", "round-minute next start");
  assertEqual(board.arrivals[0].endText, "14:09", "round-minute queued end");
  assertEqual(schedule.schedule[0].startText, undefined, "engine slot was not modified");
  board = RunwayIQ.createBoardState(baseline.simTimeSec + 48, baseline.flights, baseline.existingSlots, schedule);
  assertEqual(board.activeSlot, null, "runway clears exactly at the slot end");
  assertEqual(board.runwayCountdownSec, 12, "seconds until the next slot");
});

test("queued landing badge and alert reflect worse projected fuel", function () {
  var board = RunwayIQ.createBoardState(RunwayIQ.BASELINE.simTimeSec);
  var landing = RunwayIQ.findFlightById(board.arrivals, "6E442");
  assertEqual(landing.statusText, "OK", "current fuel remains available");
  assertEqual(landing.fuelStatusAtStart, "WATCH", "projected fuel");
  assertEqual(landing.badgeText, "WATCH", "badge uses the higher risk");
  assertEqual(board.alertCount, board.alerts.length, "alert count follows the alert list");
  assertEqual(board.alerts.filter(function (alert) { return alert.flightId === "6E442"; })[0].message,
    "6E442 · WATCH at slot", "projected alert identifies the flight and timing");
});

test("BA118 gets MAYDAY FUEL at the slot and after one SIM second", function () {
  var baseline = RunwayIQ.BASELINE;
  var flights = RunwayIQ.cloneFlights(baseline.flights);
  flights.push({
    id: "BA118", operation: "LAND", wake: "MEDIUM", requestTimeSec: baseline.simTimeSec,
    initialFuelMin: 30, alternateMin: 15, emergencyType: "NONE"
  });
  var schedule = RunwayIQ.scheduleFlights(flights, {
    simTimeSec: baseline.simTimeSec,
    existingSlots: baseline.existingSlots
  });
  var initial = RunwayIQ.createBoardState(baseline.simTimeSec, flights, baseline.existingSlots, schedule);
  var later = RunwayIQ.createBoardState(baseline.simTimeSec + 1, flights, baseline.existingSlots, schedule);
  assertEqual(initial.arrivals[0].fuelStatus, "MIN FUEL", "starts on reserve");
  assertEqual(initial.arrivals[0].badgeText, "MAYDAY FUEL", "shows projected emergency");
  assertEqual(later.arrivals[0].fuelStatus, "MAYDAY FUEL", "falls below reserve after stepping");
  assertEqual(schedule.diverted.length, 0, "BA118 cannot divert");
  assertEqual(later.queueCount, flights.length, "routine traffic remains queued");
});

test("strategy fuel risk counts a projected landing and a diversion", function () {
  var flights = [
    { id: "WATCH1", operation: "LAND", wake: "MEDIUM", requestTimeSec: 0, initialFuelMin: 55, alternateMin: 15 },
    { id: "DIV1", operation: "LAND", wake: "MEDIUM", requestTimeSec: 0, initialFuelMin: 47, alternateMin: 5 }
  ];
  var comparison = RunwayIQ.compareStrategies(flights, {
    simTimeSec: 0,
    existingSlots: [{ id: "ACTIVE", operation: "LAND", wake: "MEDIUM", requestTimeSec: -60, startSec: 0, endSec: 20 * 60 }]
  });
  assertEqual(comparison.length, 3, "all strategies compared");
  comparison.forEach(function (row) {
    assertEqual(row.fuelRiskCount, 2, row.strategy + " counts both risks");
    assertEqual(row.diverted, 1, row.strategy + " diverts one landing");
    assertEqual(row.scheduled, 1, "fixed slot excluded from pending metrics");
    assertEqual(row.minimumFuelMarginMin, 5, "minimum margin covers scheduled landings");
    assertEqual(row.minimumFuelFlightId, "WATCH1", "identified lowest-margin landing");
    assertEqual(row.belowReserveCount, 0, "diversion does not count as a landing below reserve");
    assertEqual(row.priorityFlightCount, 1, "diverted fuel-priority flight is tracked in the cohort");
    assertEqual(row.scheduledPriorityCount, 0, "diverted priority flight has no wait");
    assertEqual(row.avgPriorityWaitMin, null, "no scheduled priority wait");
    assertEqual(row.makespanMin, 27, "elapsed SIM time includes unavailable runway time");
  });
});

test("strategy metrics distinguish at reserve, below reserve and priority wait", function () {
  var baseline = RunwayIQ.BASELINE;
  var upcoming = [
    { id: "BA118", operation: "LAND", wake: "MEDIUM", requestTimeSec: baseline.simTimeSec, initialFuelMin: 30, alternateMin: 15 },
    { id: "BOUNDARY", operation: "LAND", wake: "LIGHT", requestTimeSec: baseline.simTimeSec, initialFuelMin: 55, alternateMin: 15 }
  ];
  RunwayIQ.compareStrategies(upcoming, {
    simTimeSec: baseline.simTimeSec, existingSlots: baseline.existingSlots
  }).forEach(function (row) {
    assertEqual(row.minimumFuelMarginMin, -3, "BA118 is three minutes below reserve");
    assertEqual(row.minimumFuelFlightId, "BA118", "worst landing is identified");
    assertEqual(row.belowReserveCount, 1, "exactly at reserve is permitted");
    assertEqual(row.avgPriorityWaitMin, 3, "BA118 is the priority cohort at the first opening");
    assertEqual(row.makespanMin, 15, "last landing clears 15 minutes from now");
  });
  var empty = RunwayIQ.compareStrategies([], { simTimeSec: baseline.simTimeSec, existingSlots: baseline.existingSlots })[0];
  assertEqual(empty.minimumFuelMarginMin, null, "no landing margin on an empty pending queue");
  assertEqual(empty.avgPriorityWaitMin, null, "no priority wait on an empty pending queue");
  assertEqual(empty.makespanMin, 0, "no pending runway clearance time");
});

test("overdue takeoff yields when it would push a landing below reserve", function () {
  var tiers = RunwayIQ.CONFIG.PRIORITY_TIERS;
  var takeoff = { id: "UK811", tierRank: tiers.OVERWAIT_TAKEOFF, reserveLossCount: 1, score: 9000, requestTimeSec: 0 };
  var landing = { id: "AI203", tierRank: tiers.NORMAL, reserveLossCount: 0, score: 10, requestTimeSec: 60 };
  var fuelEmergency = { id: "BA118", tierRank: tiers.MAYDAY_FUEL, reserveLossCount: 2, score: 0, requestTimeSec: 120 };
  var safeTakeoff = { id: "EK501", tierRank: tiers.OVERWAIT_TAKEOFF, reserveLossCount: 0, score: 0, requestTimeSec: 0 };
  assert(RunwayIQ.compareCandidates(landing, takeoff) < 0, "landing at reserve goes before the overdue takeoff");
  assert(RunwayIQ.compareCandidates(fuelEmergency, landing) < 0, "MAYDAY FUEL still beats routine traffic");
  assert(RunwayIQ.compareCandidates(safeTakeoff, landing) < 0, "an overdue takeoff that harms no landing keeps its priority");
});

reportTests();
