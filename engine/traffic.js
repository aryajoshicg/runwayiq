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

RunwayIQ.AIRLINE_CODES = ["AI", "6E", "UK", "SG", "QP", "IX", "BA", "LH", "EK", "QR", "SQ", "AF"];

/*
 * Random traffic for the Scenarios tab. The same seed always gives the same
 * flights. Flight IDs look like airline codes (AI512) and never repeat an ID
 * in usedIds or in the generated list.
 */
RunwayIQ.generateNamedTraffic = function generateNamedTraffic(options) {
  var opts = options || {};
  var seed = opts.seed || 1;
  var used = (opts.usedIds || []).slice();
  var flights = RunwayIQ.generateTraffic({ seed: seed, count: opts.count, startSec: opts.startSec });
  var rand = RunwayIQ.createSeededRandom(seed + 7919);
  var id;
  var i;
  for (i = 0; i < flights.length; i++) {
    id = RunwayIQ.pickOne(rand, RunwayIQ.AIRLINE_CODES) + RunwayIQ.randomInt(rand, 100, 999);
    while (used.indexOf(id) >= 0) {
      id = RunwayIQ.pickOne(rand, RunwayIQ.AIRLINE_CODES) + RunwayIQ.randomInt(rand, 100, 999);
    }
    used.push(id);
    flights[i].id = id;
  }
  return flights;
};

/*
 * Realistic random values for the Add flight form. rand returns 0 <= x < 1
 * (Math.random on the page, a seeded function in tests). usedIds are the
 * flight IDs already taken, so the new ID is always unique.
 */
RunwayIQ.PASSENGER_RANGES = {
  LIGHT: [4, 19],
  MEDIUM: [90, 190],
  HEAVY: [220, 350],
  SUPER: [400, 550]
};

RunwayIQ.makeRandomFlightInput = function makeRandomFlightInput(rand, usedIds) {
  var sizes = ["LIGHT", "MEDIUM", "MEDIUM", "MEDIUM", "HEAVY", "HEAVY", "SUPER"];
  var wake = RunwayIQ.pickOne(rand, sizes);
  var range = RunwayIQ.PASSENGER_RANGES[wake];
  var operation = rand() < 0.55 ? "LAND" : "TAKEOFF";
  var alternate = RunwayIQ.randomInt(rand, 15, 45);
  var id = RunwayIQ.pickOne(rand, RunwayIQ.AIRLINE_CODES) + RunwayIQ.randomInt(rand, 100, 999);
  while (usedIds.indexOf(id) >= 0) {
    id = RunwayIQ.pickOne(rand, RunwayIQ.AIRLINE_CODES) + RunwayIQ.randomInt(rand, 100, 999);
  }
  return {
    id: id,
    operation: operation,
    wake: wake,
    fuel: operation === "LAND" ? "" + (alternate + RunwayIQ.randomInt(rand, 20, 90)) : "",
    alternateMin: operation === "LAND" ? "" + alternate : "",
    passengers: "" + RunwayIQ.randomInt(rand, range[0], range[1])
  };
};
