/*
 * RunwayIQ Stage 1 - priority tiers and deterministic scoring.
 * Course scope: functions, conditionals, arithmetic, objects (Lessons 02-06).
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.getWaitMinutes = function getWaitMinutes(flight, simTimeSec) {
  var waitSec = simTimeSec - flight.requestTimeSec;
  if (waitSec < 0) {
    waitSec = 0;
  }
  return waitSec / 60;
};

RunwayIQ.getPriorityTier = function getPriorityTier(flight, simTimeSec, projectedStartSec) {
  var tiers = RunwayIQ.CONFIG.PRIORITY_TIERS;
  var waitMin;
  var fuelAtSim;
  var status;
  if (flight.emergencyType === "MAYDAY") {
    return { name: "MAYDAY", rank: tiers.MAYDAY };
  }
  if (flight.emergencyType === "MEDICAL") {
    return { name: "MEDICAL", rank: tiers.MEDICAL };
  }
  if (flight.operation === "LAND") {
    if (typeof projectedStartSec === "number") {
      fuelAtSim = RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, projectedStartSec);
    } else {
      fuelAtSim = RunwayIQ.getFuelAtSimTime(flight, simTimeSec);
    }
    status = RunwayIQ.getFuelStatus(flight, fuelAtSim);
    if (status === "MAYDAY FUEL") {
      return { name: "MAYDAY_FUEL", rank: tiers.MAYDAY_FUEL };
    }
  }
  waitMin = RunwayIQ.getWaitMinutes(flight, simTimeSec);
  if (flight.operation === "TAKEOFF" && waitMin > RunwayIQ.CONFIG.OVERWAIT_TAKEOFF_MIN) {
    return { name: "OVERWAIT_TAKEOFF", rank: tiers.OVERWAIT_TAKEOFF };
  }
  return { name: "NORMAL", rank: tiers.NORMAL };
};

RunwayIQ.getOrdinaryScore = function getOrdinaryScore(flight, simTimeSec, startSec) {
  var weights = RunwayIQ.CONFIG.PRIORITY_WEIGHTS;
  var fuelAtStart = RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, startSec);
  var waitMin = RunwayIQ.getWaitMinutes(flight, simTimeSec);
  var landingBonus = 0;
  var holdingRate = RunwayIQ.CONFIG.HOLDING_KG_PER_MIN[flight.wake];
  var slotSize = RunwayIQ.getOperationDurationMinutes(flight.operation, flight.wake);
  var fuelUrgency = 0;
  var score;

  if (waitMin < 0) {
    waitMin = 0;
  }
  if (flight.operation === "LAND") {
    landingBonus = weights.landing;
    // Lower projected fuel means higher urgency. Clamp to avoid negative fuel.
    fuelUrgency = RunwayIQ.CONFIG.FUEL_THRESHOLDS.OK_MIN - fuelAtStart;
    if (fuelUrgency < 0) fuelUrgency = 0;
  }

  score = 0;
  score += weights.fuel * fuelUrgency;
  score += weights.wait * waitMin;
  score += landingBonus;
  score += weights.holding * holdingRate;
  score -= weights.slotSize * slotSize;
  return score;
};

RunwayIQ.compareCandidates = function compareCandidates(a, b) {
  if (a.tierRank !== b.tierRank) {
    return b.tierRank - a.tierRank;
  }
  if (a.score !== b.score) {
    return b.score - a.score;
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

RunwayIQ.describePriority = function describePriority(flight, simTimeSec, startSec) {
  var tier = RunwayIQ.getPriorityTier(flight, simTimeSec, startSec);
  var score = RunwayIQ.getOrdinaryScore(flight, simTimeSec, startSec);
  return {
    id: flight.id,
    tierName: tier.name,
    tierRank: tier.rank,
    score: score,
    requestTimeSec: flight.requestTimeSec
  };
};
