/*
 * Stage 1 terminal demo.
 * Run with:
 *   cat engine/config.js engine/utils.js engine/fuel.js engine/priority.js engine/scheduler.js engine/comparator.js engine/traffic.js engine/baseline.js tests/stage1-demo.js | node
 */

function printSchedule(result) {
  var i;
  var entry;
  console.log("Strategy: " + result.strategy);
  console.log("ID\tOP\tWAKE\tSTART\t\tEND\t\tTIER\t\tWAIT(min)\tFUEL@START\tSTATUS");
  for (i = 0; i < result.schedule.length; i++) {
    entry = result.schedule[i];
    var wait = typeof entry.requestTimeSec === "number" ? RunwayIQ.secondsToMinutesCeil(entry.startSec - entry.requestTimeSec) : "-";
    var tier = entry.details ? entry.details.tier : "CURRENT";
    var fuelAtStart = entry.details ? entry.details.projectedFuelAtStart : "-";
    var fuelStatus = entry.details ? entry.details.projectedFuelStatus : "-";
    console.log(
      entry.id + "\t" +
      entry.operation + "\t" +
      entry.wake + "\t" +
      RunwayIQ.secondsToHM(entry.startSec) + "\t" +
      RunwayIQ.secondsToHM(entry.endSec) + "\t" +
      tier + "\t" +
      wait + "\t\t" +
      fuelAtStart + "\t\t" +
      fuelStatus
    );
  }
  if (result.diverted.length > 0) {
    console.log("Diverted:", result.diverted);
  }
  if (result.alerts.length > 0) {
    console.log("Alerts:", result.alerts);
  }
  console.log("");
}

var baseline = RunwayIQ.scheduleFlights(RunwayIQ.BASELINE.flights, {
  simTimeSec: RunwayIQ.BASELINE.simTimeSec,
  existingSlots: RunwayIQ.BASELINE.existingSlots,
  strategy: "RUNWAYIQ"
});
console.log("=== BASELINE SCENARIO ===");
printSchedule(baseline);

console.log("=== 14:00 FUEL SNAPSHOT ===");
var ai203 = RunwayIQ.evaluateFlightAtTime(RunwayIQ.BASELINE.flights[0], 14 * 3600);
var e6442 = RunwayIQ.evaluateFlightAtTime(RunwayIQ.BASELINE.flights[1], 14 * 3600);
console.log(ai203);
console.log(e6442);
console.log("");

console.log("=== STRATEGY COMPARISON (ORDINARY BASELINE) ===");
var cmp = RunwayIQ.compareStrategies(RunwayIQ.BASELINE.flights, {
  simTimeSec: RunwayIQ.BASELINE.simTimeSec,
  existingSlots: RunwayIQ.BASELINE.existingSlots,
  excludeIds: ["LH760"]
});
console.log(cmp);

console.log("=== BA118 MAYDAY FUEL CASE ===");
var ba118 = {
  id: "BA118",
  operation: "LAND",
  wake: "MEDIUM",
  requestTimeSec: 14 * 3600,
  initialFuelMin: 30,
  alternateMin: 15,
  emergencyType: "NONE"
};
var ba118Result = RunwayIQ.scheduleFlights([ba118], {
  simTimeSec: 14 * 3600,
  existingSlots: RunwayIQ.BASELINE.existingSlots,
  strategy: "RUNWAYIQ"
});
printSchedule(ba118Result);
console.log("BA118 diversion possible at 14:00:", RunwayIQ.canDivert(ba118, 30));
