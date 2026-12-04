/*
 * RunwayIQ Stage 1 - deterministic seeded traffic generation.
 * Uses a simple LCG so tests are reproducible with no external deps.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.createSeededRandom = function createSeededRandom(seed) {
  var state = seed % 2147483647;
  if (state <= 0) {
    state += 2147483646;
  }
  return function next() {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

RunwayIQ.randomInt = function randomInt(rand, min, max) {
  return RunwayIQ.floorNumber(rand() * (max - min + 1)) + min;
};

RunwayIQ.pickOne = function pickOne(rand, arr) {
  var idx = RunwayIQ.floorNumber(rand() * arr.length);
  return arr[idx];
};

RunwayIQ.generateTraffic = function generateTraffic(options) {
  var opts = options || {};
  var seed = opts.seed || 1;
  var count = opts.count || 8;
  var startSec = opts.startSec || RunwayIQ.CONFIG.SIM_START_SEC;
  var rand = RunwayIQ.createSeededRandom(seed);
  var flights = [];
  var i;
  var op;
  var wake;
  var arrivalMin;
  var rareRoll;
  var requestSec;
  var initialFuel;
  var alternateMin;
  var emergencyType;
  var wakes = ["LIGHT", "MEDIUM", "HEAVY", "SUPER"];
  var ops = ["LAND", "TAKEOFF"];
  var emergencies = ["NONE", "NONE", "NONE", "NONE", "NONE", "MEDICAL", "MAYDAY"];
  var id;

  for (i = 0; i < count; i++) {
    op = RunwayIQ.pickOne(rand, ops);
    wake = RunwayIQ.pickOne(rand, wakes);
    rareRoll = RunwayIQ.floorNumber(rand() * 100);
    if (rareRoll < RunwayIQ.CONFIG.TRAFFIC.rareChancePercent) {
      arrivalMin = RunwayIQ.randomInt(rand, RunwayIQ.CONFIG.TRAFFIC.rareArrivalMin, RunwayIQ.CONFIG.TRAFFIC.rareArrivalMax);
    } else {
      arrivalMin = RunwayIQ.randomInt(rand, RunwayIQ.CONFIG.TRAFFIC.normalArrivalMin, RunwayIQ.CONFIG.TRAFFIC.normalArrivalMax);
    }
    requestSec = startSec + i * 60;
    initialFuel = arrivalMin;
    alternateMin = RunwayIQ.randomInt(rand, 10, 25);
    emergencyType = RunwayIQ.pickOne(rand, emergencies);
    id = "T" + (i + 1);
    flights.push({
      id: id,
      operation: op,
      wake: wake,
      requestTimeSec: requestSec,
      initialFuelMin: initialFuel,
      alternateMin: alternateMin,
      emergencyType: emergencyType
    });
  }
  return flights;
};
