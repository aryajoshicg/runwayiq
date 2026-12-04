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

RunwayIQ.getOrdinaryScoreBreakdown = function getOrdinaryScoreBreakdown(flight, simTimeSec, startSec, wakeDelayMin) {
  var weights = RunwayIQ.CONFIG.PRIORITY_WEIGHTS;
  var fuelAtStart = RunwayIQ.getProjectedFuelAtStart(flight, simTimeSec, startSec);
  var waitMin = RunwayIQ.getWaitMinutes(flight, simTimeSec);
  var tier = RunwayIQ.getPriorityTier(flight, simTimeSec, startSec);
  var landingBonus = 0;
  var holdingRate = RunwayIQ.CONFIG.HOLDING_KG_PER_MIN[flight.wake];
  var slotSize = RunwayIQ.getOperationDurationMinutes(flight.operation, flight.wake);
  var fuelUrgency = 0;
  var fuelMargin = null;
  var fuelScore;
  var waitScore;
  var holdingScore;
  var durationPenalty;
  var wakePenalty;
  var totalScore;
  var currentFuel;
  var currentFuelStatus;
  var projectedFuelStatus;
  var divertPossible = false;

  wakeDelayMin = wakeDelayMin || 0;
  if (flight.operation === "LAND") {
    landingBonus = weights.landing;
    fuelMargin = fuelAtStart - RunwayIQ.getReserveMinutes(flight.wake);
    fuelUrgency = RunwayIQ.CONFIG.FUEL_URGENCY_MARGIN_MIN - fuelMargin;
    if (fuelUrgency < 0) fuelUrgency = 0;
    currentFuel = RunwayIQ.getFuelAtSimTime(flight, simTimeSec);
    currentFuelStatus = RunwayIQ.getFuelStatus(flight, currentFuel);
    projectedFuelStatus = RunwayIQ.getFuelStatus(flight, fuelAtStart);
    divertPossible = RunwayIQ.canDivert(flight, currentFuel);
  } else {
    currentFuel = null;
    currentFuelStatus = "N/A";
    projectedFuelStatus = "N/A";
  }

  fuelScore = weights.fuel * fuelUrgency;
  waitScore = weights.wait * waitMin;
  holdingScore = weights.holding * holdingRate;
  durationPenalty = weights.slotSize * slotSize;
  wakePenalty = weights.wakeGap * wakeDelayMin;
  totalScore = fuelScore + waitScore + landingBonus + holdingScore - durationPenalty - wakePenalty;
  return {
    safetyTier: tier.name,
    safetyRank: tier.rank,
    projectedFuelAtStart: fuelAtStart,
    fuelMarginAtStartMin: fuelMargin,
    currentFuelAtSim: currentFuel,
    currentFuelStatus: currentFuelStatus,
    projectedFuelStatus: projectedFuelStatus,
    divertPossible: divertPossible,
    fuelUrgencyMin: fuelUrgency,
    fuelScore: fuelScore,
    waitingAgeMin: waitMin,
    waitScore: waitScore,
    landingBonus: landingBonus,
    holdingRateKgPerMin: holdingRate,
    holdingScore: holdingScore,
    durationMin: slotSize,
    durationPenalty: durationPenalty,
    wakeDelayMin: wakeDelayMin,
    wakePenalty: wakePenalty,
    totalScore: totalScore
  };
};

RunwayIQ.getOrdinaryScore = function getOrdinaryScore(flight, simTimeSec, startSec) {
  return RunwayIQ.getOrdinaryScoreBreakdown(flight, simTimeSec, startSec).totalScore;
};

RunwayIQ.compareCandidates = function compareCandidates(a, b) {
  var tiers = RunwayIQ.CONFIG.PRIORITY_TIERS;
  var reserveLossDifference = (a.reserveLossCount || 0) - (b.reserveLossCount || 0);
  // An overdue takeoff is a fairness rule, not a safety rule. It must not take
  // a slot that would push a landing below reserve.
  if (a.tierRank <= tiers.OVERWAIT_TAKEOFF && b.tierRank <= tiers.OVERWAIT_TAKEOFF &&
      reserveLossDifference !== 0) {
    return reserveLossDifference;
  }
  if (a.tierRank !== b.tierRank) {
    return b.tierRank - a.tierRank;
  }
  if (reserveLossDifference !== 0) {
    return reserveLossDifference;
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
  var breakdown = RunwayIQ.getOrdinaryScoreBreakdown(flight, simTimeSec, startSec);
  return {
    id: flight.id,
    tierName: breakdown.safetyTier,
    tierRank: breakdown.safetyRank,
    score: breakdown.totalScore,
    breakdown: breakdown,
    requestTimeSec: flight.requestTimeSec
  };
};
