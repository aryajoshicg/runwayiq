/*
 * RunwayIQ Stage 1 - utility helpers.
 * Course scope: functions, conditionals, loops, math, strings (Lessons 02-05).
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.cloneFlight = function cloneFlight(flight) {
  var copy = {};
  var key;
  for (key in flight) {
    copy[key] = flight[key];
  }
  return copy;
};

RunwayIQ.cloneFlights = function cloneFlights(flights) {
  var result = [];
  var i;
  for (i = 0; i < flights.length; i++) {
    result.push(RunwayIQ.cloneFlight(flights[i]));
  }
  return result;
};

RunwayIQ.cloneSlots = function cloneSlots(slots) {
  var result = [];
  var i;
  var slot;
  var copy;
  var key;
  for (i = 0; i < slots.length; i++) {
    slot = slots[i];
    copy = {};
    for (key in slot) {
      copy[key] = slot[key];
    }
    result.push(copy);
  }
  return result;
};

RunwayIQ.timeToSeconds = function timeToSeconds(timeText) {
  var parts = timeText.split(":");
  var hours = parseInt(parts[0], 10);
  var minutes = parseInt(parts[1], 10);
  var seconds = 0;
  if (parts.length > 2) {
    seconds = parseInt(parts[2], 10);
  }
  return hours * 3600 + minutes * 60 + seconds;
};

RunwayIQ.secondsToClock = function secondsToClock(totalSeconds) {
  var sec = totalSeconds;
  var hours;
  var minutes;
  var seconds;
  if (sec < 0) {
    sec = 0;
  }
  hours = RunwayIQ.floorNumber(sec / 3600);
  minutes = RunwayIQ.floorNumber((sec % 3600) / 60);
  seconds = sec % 60;
  return RunwayIQ.pad2(hours) + ":" + RunwayIQ.pad2(minutes) + ":" + RunwayIQ.pad2(seconds);
};

RunwayIQ.secondsToHM = function secondsToHM(totalSeconds) {
  var sec = totalSeconds;
  var hours;
  var minutes;
  if (sec < 0) {
    sec = 0;
  }
  hours = RunwayIQ.floorNumber(sec / 3600);
  minutes = RunwayIQ.floorNumber((sec % 3600) / 60);
  return RunwayIQ.pad2(hours) + ":" + RunwayIQ.pad2(minutes);
};

RunwayIQ.pad2 = function pad2(num) {
  if (num < 10) {
    return "0" + num;
  }
  return "" + num;
};

RunwayIQ.minutesToSeconds = function minutesToSeconds(minutes) {
  return minutes * 60;
};

RunwayIQ.secondsToMinutesCeil = function secondsToMinutesCeil(seconds) {
  var minutes;
  if (seconds <= 0) return 0;
  minutes = RunwayIQ.floorNumber(seconds / 60);
  if (minutes * 60 < seconds) minutes += 1;
  return minutes;
};

RunwayIQ.floorNumber = function floorNumber(number) {
  var whole = number - (number % 1);
  if (number < 0 && number !== whole) whole -= 1;
  return whole;
};

RunwayIQ.ceilToMinute = function ceilToMinute(seconds) {
  return RunwayIQ.secondsToMinutesCeil(seconds) * 60;
};

RunwayIQ.getWakeGapMinutes = function getWakeGapMinutes(prevWake, nextWake) {
  var key = prevWake + "->" + nextWake;
  var gap = RunwayIQ.CONFIG.WAKE_GAP_MIN[key];
  if (gap) {
    return gap;
  }
  return 0;
};

RunwayIQ.getOperationDurationMinutes = function getOperationDurationMinutes(operation, wake) {
  var op = RunwayIQ.CONFIG.DURATIONS_MIN[operation];
  if (op && op[wake]) {
    return op[wake];
  }
  throw "Unknown duration for operation " + operation + " wake " + wake;
};

RunwayIQ.getReserveMinutes = function getReserveMinutes(wake) {
  var reserve = RunwayIQ.CONFIG.FUEL_RESERVE_MIN[wake];
  if (typeof reserve === "number") {
    return reserve;
  }
  throw "Unknown fuel reserve for wake " + wake;
};

RunwayIQ.sortById = function sortById(flights) {
  var arr = RunwayIQ.cloneFlights(flights);
  var i;
  var j;
  var temp;
  for (i = 0; i < arr.length; i++) {
    for (j = i + 1; j < arr.length; j++) {
      if (arr[j].id < arr[i].id) {
        temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
      }
    }
  }
  return arr;
};
