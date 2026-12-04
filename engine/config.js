/*
 * RunwayIQ Stage 1 - central configuration.
 * Course scope: variables, objects, numbers, strings (Lessons 01-03, 06).
 * No modules: this file defines RunwayIQ.CONFIG when loaded before other engine files.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.CONFIG = {
  SIM_START_SEC: 14 * 3600,
  CURRENT_SLOT: {
    flightId: "LH760",
    wake: "HEAVY",
    operation: "LAND",
    startSec: 13 * 3600 + 52 * 60 + 48,
    endSec: 14 * 3600 + 48
  },
  DURATIONS_MIN: {
    LAND: {
      LIGHT: 5,
      MEDIUM: 7,
      HEAVY: 8,
      SUPER: 10
    },
    TAKEOFF: {
      LIGHT: 5,
      MEDIUM: 6,
      HEAVY: 8,
      SUPER: 10
    }
  },
  WAKE_GAP_MIN: {
    "HEAVY->LIGHT": 2,
    "HEAVY->MEDIUM": 2,
    "SUPER->LIGHT": 3,
    "SUPER->MEDIUM": 3,
    "SUPER->HEAVY": 3,
    "SUPER->SUPER": 3
  },
  FUEL_RESERVE_MIN: {
    LIGHT: 45,
    MEDIUM: 30,
    HEAVY: 30,
    SUPER: 30
  },
  FUEL_THRESHOLDS: {
    OK_MIN: 60,
    WATCH_MIN: 45
  },
  HOLDING_KG_PER_MIN: {
    LIGHT: 10,
    MEDIUM: 40,
    HEAVY: 100,
    SUPER: 180
  },
  CO2_MULTIPLIER: 3.16,
  OVERWAIT_TAKEOFF_MIN: 20,
  FUEL_URGENCY_MARGIN_MIN: 30,
  DEFAULT_RUNWAY_DIRECTION: "09",
  RUNWAY_CHANGEOVER_MIN: 3,
  PRIORITY_WEIGHTS: {
    fuel: 100,
    wait: 200,
    landing: 50,
    holding: 0.01,
    // Spend one minute of waiting credit for each minute added to the runway timeline.
    slotSize: 200,
    wakeGap: 200
  },
  PRIORITY_TIERS: {
    MAYDAY: 500,
    MEDICAL: 400,
    MAYDAY_FUEL: 300,
    OVERWAIT_TAKEOFF: 200,
    NORMAL: 100
  },
  TRAFFIC: {
    normalArrivalMin: 60,
    normalArrivalMax: 120,
    rareArrivalMin: 30,
    rareArrivalMax: 50,
    rareChancePercent: 15
  }
};
