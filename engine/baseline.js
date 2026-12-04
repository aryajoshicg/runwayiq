/*
 * RunwayIQ Stage 1 - approved baseline fixture.
 * Synthetic inputs not specified in prompt are explicitly documented here:
 * - request times are chosen so all flights are pending/eligible at sim time 14:00:00.
 * - endurance/initialFuelMin values are scenario inputs (not fuel burn rates) that keep
 *   ordinary flights above reserve through the planned schedule; they are not the prompt's
 *   60-120 min normal arrival generation range.
 * - alternateMin is provided for every flight for interface consistency; takeoffs do not divert.
 * - emergencyType defaults to NONE.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.BASELINE = {
  simTimeSec: 14 * 3600,
  existingSlots: [
    {
      flightId: "LH760",
      operation: "LAND",
      wake: "HEAVY",
      startSec: 13 * 3600 + 52 * 60 + 48,
      endSec: 14 * 3600 + 48
    }
  ],
  flights: [
    {
      id: "AI203",
      operation: "LAND",
      wake: "HEAVY",
      requestTimeSec: 13 * 3600 + 40 * 60,
      initialFuelMin: 60,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "6E442",
      operation: "LAND",
      wake: "MEDIUM",
      requestTimeSec: 13 * 3600 + 41 * 60,
      initialFuelMin: 84,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "UK811",
      operation: "TAKEOFF",
      wake: "MEDIUM",
      requestTimeSec: 13 * 3600 + 42 * 60,
      initialFuelMin: 120,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "SG120",
      operation: "LAND",
      wake: "LIGHT",
      requestTimeSec: 13 * 3600 + 50 * 60,
      initialFuelMin: 95,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "EK501",
      operation: "TAKEOFF",
      wake: "SUPER",
      requestTimeSec: 13 * 3600 + 52 * 60,
      initialFuelMin: 140,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "QR556",
      operation: "LAND",
      wake: "HEAVY",
      requestTimeSec: 14 * 3600,
      initialFuelMin: 105,
      alternateMin: 15,
      emergencyType: "NONE"
    },
    {
      id: "AI877",
      operation: "TAKEOFF",
      wake: "LIGHT",
      requestTimeSec: 14 * 3600,
      initialFuelMin: 120,
      alternateMin: 15,
      emergencyType: "NONE"
    }
  ]
};

RunwayIQ.BASELINE_EXPECTED_ORDER = [
  "AI203",
  "6E442",
  "UK811",
  "SG120",
  "EK501",
  "AI877",
  "QR556"
];
