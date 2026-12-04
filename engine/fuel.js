/*
 * RunwayIQ Stage 1 - fuel, reserve, diversion, and holding cost calculations.
 * Course scope: functions, conditionals, arithmetic, objects (Lessons 02-06).
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.getFuelAtSimTime = function getFuelAtSimTime(flight, simTimeSec) {
  var elapsedSec = simTimeSec - flight.requestTimeSec;
  var elapsedMin;
  var fuel;
  if (elapsedSec < 0) {
    elapsedSec = 0;
  }
  elapsedMin = elapsedSec / 60;
  fuel = flight.initialFuelMin - elapsedMin;
  if (fuel < 0) {
    fuel = 0;
  }
  return fuel;
};

RunwayIQ.getFuelStatus = function getFuelStatus(flight, fuelMin) {
  var reserve = RunwayIQ.getReserveMinutes(flight.wake);
  var thresholds = RunwayIQ.CONFIG.FUEL_THRESHOLDS;
  if (fuelMin < reserve) {
    return "MAYDAY FUEL";
  }
  if (fuelMin === reserve) {
    return "MIN FUEL";
  }
  if (fuelMin >= thresholds.OK_MIN) {
    return "OK";
  }
  if (fuelMin >= thresholds.WATCH_MIN) {
    return "WATCH";
  }
  // Light boundary: exactly 45 is at reserve; MIN FUEL is a conservative choice.
  return "MIN FUEL";
};

RunwayIQ.canDivert = function canDivert(flight, currentFuelMin) {
  var reserve = RunwayIQ.getReserveMinutes(flight.wake);
  var afterAlternate = currentFuelMin - flight.alternateMin;
  return afterAlternate >= reserve;
};

RunwayIQ.evaluateFlightAtTime = function evaluateFlightAtTime(flight, simTimeSec) {
  var fuelAtSim = RunwayIQ.getFuelAtSimTime(flight, simTimeSec);
  var status = RunwayIQ.getFuelStatus(flight, fuelAtSim);
  var reserve = RunwayIQ.getReserveMinutes(flight.wake);
  var divertPossible = false;
  if (flight.operation === "LAND") {
    divertPossible = RunwayIQ.canDivert(flight, fuelAtSim);
  }
  return {
    id: flight.id,
    fuelAtSim: fuelAtSim,
    fuelStatus: status,
    reserveMin: reserve,
    divertPossible: divertPossible
  };
};

RunwayIQ.getProjectedFuelAtStart = function getProjectedFuelAtStart(flight, simTimeSec, startSec) {
  return RunwayIQ.getFuelAtSimTime(flight, startSec);
};

RunwayIQ.isUsableAtStart = function isUsableAtStart(flight, simTimeSec, startSec) {
  var projected = RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, startSec);
  var reserve = RunwayIQ.getReserveMinutes(flight.wake);
  var divertPossible;
  if (flight.operation !== "LAND") {
    return {
      usable: true,
      projectedFuel: projected,
      reason: "TAKEOFF"
    };
  }
  if (projected >= reserve) {
    return {
      usable: true,
      projectedFuel: projected,
      reason: "AT_OR_ABOVE_RESERVE"
    };
  }
  divertPossible = RunwayIQ.canDivert(flight, RunwayIQ.getFuelAtSimTime(flight, simTimeSec));
  return {
    usable: false,
    projectedFuel: projected,
    reason: "BELOW_RESERVE",
    divertPossible: divertPossible
  };
};

RunwayIQ.calculateHoldingCost = function calculateHoldingCost(flights, simTimeSec) {
  var i;
  var flight;
  var waitSec;
  var waitMin;
  var rate;
  var fuelKg;
  var co2Kg;
  var totalFuelKg = 0;
  var totalCo2Kg = 0;
  var details = [];
  for (i = 0; i < flights.length; i++) {
    flight = flights[i];
    waitSec = simTimeSec - flight.requestTimeSec;
    if (waitSec < 0) {
      waitSec = 0;
    }
    waitMin = waitSec / 60;
    rate = RunwayIQ.CONFIG.HOLDING_KG_PER_MIN[flight.wake];
    fuelKg = waitMin * rate;
    co2Kg = fuelKg * RunwayIQ.CONFIG.CO2_MULTIPLIER;
    totalFuelKg += fuelKg;
    totalCo2Kg += co2Kg;
    details.push({
      id: flight.id,
      waitMin: waitMin,
      fuelKg: fuelKg,
      co2Kg: co2Kg
    });
  }
  return {
    totalFuelKg: totalFuelKg,
    totalCo2Kg: totalCo2Kg,
    details: details
  };
};
