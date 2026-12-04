/*
 * Live simulation panel on the Queue screen. Admin runs the clock from here
 * (the same Play timer as the header controls); everyone who can see the
 * queue watches flights move up, take the runway, land or depart.
 * All state is in memory for this page only.
 * Load this classic script after views.js and before app.js.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.SIM_EVENTS = [];
RunwayIQ.SIM_EVENT_LIMIT = 50;
RunwayIQ.SIM_COUNTS = { landed: 0, departed: 0, joined: 0 };
RunwayIQ.SIM_TRACK = null;
RunwayIQ.SIM_MOVES = {};
RunwayIQ.SIM_MOVE_SHOW_MS = 2500;
RunwayIQ.SIM_AUTO = false;
RunwayIQ.SIM_AUTO_EVERY_SEC = 180;
RunwayIQ.SIM_AUTO_NEXT_SEC = null;

/* kind: "land", "takeoff", "runway", "join", "leave" or "info". */
RunwayIQ.addSimEvent = function addSimEvent(simTimeSec, text, kind) {
  RunwayIQ.SIM_EVENTS.unshift({ timeSec: simTimeSec, text: text, kind: kind || "info" });
  if (RunwayIQ.SIM_EVENTS.length > RunwayIQ.SIM_EVENT_LIMIT) RunwayIQ.SIM_EVENTS.length = RunwayIQ.SIM_EVENT_LIMIT;
};

/* Called when a scenario or random traffic restarts the board. */
RunwayIQ.resetSimEvents = function resetSimEvents(text) {
  RunwayIQ.SIM_EVENTS = [];
  RunwayIQ.SIM_COUNTS = { landed: 0, departed: 0, joined: 0 };
  RunwayIQ.SIM_TRACK = null;
  RunwayIQ.SIM_MOVES = {};
  RunwayIQ.SIM_AUTO_NEXT_SEC = null;
  if (text) RunwayIQ.addSimEvent(RunwayIQ.BASELINE.simTimeSec, text, "info");
};

RunwayIQ.getQueueOrder = function getQueueOrder(flights) {
  var sorted = flights.slice().sort(function (first, second) { return first.rank - second.rank; });
  var ids = [];
  var i;
  for (i = 0; i < sorted.length; i++) ids.push(sorted[i].id);
  return ids;
};

RunwayIQ.findScheduledSlot = function findScheduledSlot(flightId) {
  var schedule = RunwayIQ.BOARD_SCHEDULE ? RunwayIQ.BOARD_SCHEDULE.schedule : [];
  var i;
  for (i = 0; i < schedule.length; i++) {
    if (schedule[i].id === flightId) return schedule[i];
  }
  return null;
};

RunwayIQ.recordFinishedMovement = function recordFinishedMovement(flightId, operation, timeSec) {
  if (operation === "TAKEOFF") {
    RunwayIQ.SIM_COUNTS.departed += 1;
    RunwayIQ.addSimEvent(timeSec, flightId + " took off", "takeoff");
  } else {
    RunwayIQ.SIM_COUNTS.landed += 1;
    RunwayIQ.addSimEvent(timeSec, flightId + " landed", "land");
  }
};

/* Remember how far each flight moved up its queue, to show on its card. */
RunwayIQ.trackQueueMoves = function trackQueueMoves(previousIds, currentIds, firstRun) {
  var until = Date.now() + RunwayIQ.SIM_MOVE_SHOW_MS;
  var before;
  var i;
  for (i = 0; i < currentIds.length; i++) {
    before = previousIds.indexOf(currentIds[i]);
    if (before < 0 && !firstRun) RunwayIQ.SIM_MOVES[currentIds[i]] = { text: "New", kind: "new", until: until };
    else if (before > i) RunwayIQ.SIM_MOVES[currentIds[i]] = { text: "▲ " + (before - i), kind: "up", until: until };
    else if (before >= 0 && before < i) RunwayIQ.SIM_MOVES[currentIds[i]] = { text: "▼ " + (i - before), kind: "down", until: until };
  }
};

/*
 * Called by renderViews after every board update. Compares this snapshot
 * with the last one to log queue joins, runway use, landings and takeoffs.
 */
RunwayIQ.trackSimulationEvents = function trackSimulationEvents(state) {
  var previous = RunwayIQ.SIM_TRACK;
  var now = state.simTimeSec;
  var arrivals = RunwayIQ.getQueueOrder(state.arrivals);
  var departures = RunwayIQ.getQueueOrder(state.departures);
  var queued = arrivals.concat(departures);
  var active = state.activeSlot;
  var activeId = active !== null && active.id ? active.id : null;
  var activeOp = active !== null ? active.operation : null;
  var slot;
  var id;
  var i;

  RunwayIQ.SIM_TRACK = {
    simTimeSec: now,
    arrivals: arrivals,
    departures: departures,
    queued: queued,
    activeId: activeId,
    activeOp: activeOp
  };
  if (previous === null || now < previous.simTimeSec) {
    RunwayIQ.trackQueueMoves([], arrivals, true);
    return;
  }

  if (previous.activeId !== null && previous.activeId !== activeId) {
    RunwayIQ.recordFinishedMovement(previous.activeId, previous.activeOp, now);
  }
  for (i = 0; i < previous.queued.length; i++) {
    id = previous.queued[i];
    if (queued.indexOf(id) >= 0 || id === activeId) continue;
    slot = RunwayIQ.findScheduledSlot(id);
    if (slot !== null && slot.endSec <= now) {
      RunwayIQ.recordFinishedMovement(id, slot.operation, now);
    } else {
      RunwayIQ.addSimEvent(now, id + " left the queue", "leave");
    }
  }
  if (activeId !== null && activeId !== previous.activeId) {
    RunwayIQ.addSimEvent(now, activeId + (activeOp === "TAKEOFF" ? " lined up for takeoff" : " on final, landing"), "runway");
  }
  for (i = 0; i < queued.length; i++) {
    if (previous.queued.indexOf(queued[i]) < 0 && queued[i] !== previous.activeId) {
      RunwayIQ.SIM_COUNTS.joined += 1;
      RunwayIQ.addSimEvent(now, queued[i] + " joined the queue", "join");
    }
  }
  RunwayIQ.trackQueueMoves(previous.arrivals, arrivals, false);
  RunwayIQ.trackQueueMoves(previous.departures, departures, false);
};

/* Put a badge right after the flight ID, before the sequence chip. */
RunwayIQ.addQueueCardBadge = function addQueueCardBadge(card, badge) {
  var heading = card.querySelector(".flight-heading");
  heading.insertBefore(badge, heading.querySelector(".sequence-chip"));
};

/* Add move badges ("▲ 1", "New") and a "Next" tag to the queue cards. */
RunwayIQ.decorateQueueCards = function decorateQueueCards() {
  var lists = ["#arrival-queue", "#departure-queue"];
  var nowMs = Date.now();
  var cards;
  var move;
  var badge;
  var id;
  var i;
  var j;
  for (i = 0; i < lists.length; i++) {
    cards = document.querySelectorAll(lists[i] + " .flight-card");
    for (j = 0; j < cards.length; j++) {
      id = cards[j].getAttribute("data-flight-id");
      if (j === 0 && RunwayIQ.SIM_TRACK !== null && RunwayIQ.SIM_TRACK.queued.indexOf(id) >= 0 &&
          (RunwayIQ.SIM_TRACK.arrivals[0] === id || RunwayIQ.SIM_TRACK.departures[0] === id)) {
        cards[j].classList.add("is-next");
        RunwayIQ.addQueueCardBadge(cards[j], RunwayIQ.makeBoardLabel("queue-move queue-move-next", "Next"));
      }
      move = RunwayIQ.SIM_MOVES[id];
      if (!move) continue;
      if (move.until < nowMs) {
        delete RunwayIQ.SIM_MOVES[id];
        continue;
      }
      cards[j].classList.add("moved-" + move.kind);
      badge = RunwayIQ.makeBoardLabel("queue-move queue-move-" + move.kind, move.text);
      badge.title = move.kind === "new" ? "Joined the queue" : "Queue position change";
      RunwayIQ.addQueueCardBadge(cards[j], badge);
    }
  }
};

RunwayIQ.canRunSimulator = function canRunSimulator() {
  var session = RunwayIQ.getDemoSession();
  return session !== null && RunwayIQ.canRole(session.role, "advanceSimulation");
};

/* Play button, state chip and speed buttons. Also called by renderPlayState. */
RunwayIQ.renderSimulatorControls = function renderSimulatorControls() {
  var playing = RunwayIQ.isSimulationPlaying();
  var canRun = RunwayIQ.canRunSimulator();
  var play = document.querySelector("#qsim-play");
  var speeds = document.querySelectorAll("[data-qsim-speed]");
  var speed = RunwayIQ.OP_STATE ? RunwayIQ.OP_STATE.speed : 1;
  var active;
  var i;
  if (play === null) return;
  play.textContent = playing ? "❚❚ Pause" : "▶ Start";
  play.setAttribute("aria-pressed", playing ? "true" : "false");
  play.classList.toggle("is-active", playing);
  RunwayIQ.setBoardValue("#qsim-state", playing ? "Running · " + speed + "x" : "Paused",
    "status-chip " + (playing ? "status-ok" : "status-neutral"));
  for (i = 0; i < speeds.length; i++) {
    active = Number(speeds[i].getAttribute("data-qsim-speed")) === speed;
    speeds[i].classList.toggle("is-active", active);
    speeds[i].setAttribute("aria-pressed", active ? "true" : "false");
  }
  RunwayIQ.setBoardSectionVisible("#qsim-controls", canRun);
  RunwayIQ.setBoardSectionVisible("#qsim-traffic", canRun);
  RunwayIQ.setBoardSectionVisible("#qsim-viewer-note", !canRun);
  document.querySelector("#qsim-auto").checked = RunwayIQ.SIM_AUTO;
};

RunwayIQ.renderSimLog = function renderSimLog() {
  var list = document.querySelector("#qsim-log");
  var item;
  var i;
  list.textContent = "";
  if (RunwayIQ.SIM_EVENTS.length === 0) {
    item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = "Start the simulation to watch flights move.";
    list.appendChild(item);
    return;
  }
  for (i = 0; i < RunwayIQ.SIM_EVENTS.length; i++) {
    item = document.createElement("li");
    item.className = "queue-sim-event queue-sim-event-" + RunwayIQ.SIM_EVENTS[i].kind;
    item.appendChild(RunwayIQ.makeBoardLabel("flight-code queue-sim-event-time", RunwayIQ.secondsToClock(RunwayIQ.SIM_EVENTS[i].timeSec)));
    item.appendChild(RunwayIQ.makeBoardLabel("queue-sim-event-text", RunwayIQ.SIM_EVENTS[i].text));
    list.appendChild(item);
  }
};

/* Called at the end of renderQueueView, so it redraws on every Play tick. */
RunwayIQ.renderQueueSimulation = function renderQueueSimulation(state) {
  var active = state.activeSlot;
  var next = state.nextSlot;
  var fill = document.querySelector("#qsim-runway-fill");
  var percent = 0;
  var runwayText;
  if (fill === null) return;
  RunwayIQ.setBoardValue("#qsim-time", RunwayIQ.secondsToClock(state.simTimeSec));
  if (state.activeClosure !== null) {
    runwayText = "Runway closed";
  } else if (active !== null) {
    percent = 100 * (state.simTimeSec - active.startSec) / (active.endSec - active.startSec);
    runwayText = active.id + (active.operation === "TAKEOFF" ? " taking off" : " landing") + " · " +
      RunwayIQ.formatBoardCountdown(active.endSec - state.simTimeSec) + " left";
  } else {
    runwayText = "Runway clear";
  }
  fill.style.width = Math.max(0, Math.min(100, percent)) + "%";
  fill.className = active !== null && active.operation === "TAKEOFF" ? "is-takeoff" : "";
  RunwayIQ.setBoardValue("#qsim-runway-flight", runwayText);
  RunwayIQ.setBoardValue("#qsim-runway-next", next === null ? "No movement scheduled" :
    "Next: " + next.id + (next.operation === "TAKEOFF" ? " takeoff" : " landing") + " at " + next.startText +
    " · in " + RunwayIQ.formatBoardCountdown(next.startSec - state.simTimeSec));
  RunwayIQ.setBoardValue("#qsim-queued", "" + state.queueCount);
  RunwayIQ.setBoardValue("#qsim-landed", "" + RunwayIQ.SIM_COUNTS.landed);
  RunwayIQ.setBoardValue("#qsim-departed", "" + RunwayIQ.SIM_COUNTS.departed);
  RunwayIQ.setBoardValue("#qsim-joined", "" + RunwayIQ.SIM_COUNTS.joined);
  RunwayIQ.renderSimulatorControls();
  RunwayIQ.decorateQueueCards();
  RunwayIQ.renderSimLog();
};

RunwayIQ.randomSeed = function randomSeed() {
  return RunwayIQ.floorNumber(Math.random() * 999999) + 1;
};

/* Called by playSimulationTick after the clock moves. */
RunwayIQ.runAutoTraffic = function runAutoTraffic() {
  var user = RunwayIQ.PLAY_USER;
  var result;
  if (!RunwayIQ.SIM_AUTO) return;
  if (RunwayIQ.SIM_AUTO_NEXT_SEC === null) RunwayIQ.SIM_AUTO_NEXT_SEC = RunwayIQ.BOARD_SIM_TIME + RunwayIQ.SIM_AUTO_EVERY_SEC;
  if (RunwayIQ.BOARD_SIM_TIME < RunwayIQ.SIM_AUTO_NEXT_SEC) return;
  RunwayIQ.SIM_AUTO_NEXT_SEC = RunwayIQ.BOARD_SIM_TIME + RunwayIQ.SIM_AUTO_EVERY_SEC;
  result = RunwayIQ.addRandomTraffic(1, RunwayIQ.randomSeed());
  if (result.ok && user !== null) {
    RunwayIQ.recordDemoAudit(user.userId, user.role, RunwayIQ.BOARD_SIM_TIME, "auto traffic", result.flightIds.join(", "), "1 flight");
  }
};

RunwayIQ.initializeSimulator = function initializeSimulator() {
  var speeds = document.querySelectorAll("[data-qsim-speed]");
  var i;
  if (document.querySelector("#queue-sim") === null) return;

  document.querySelector("#qsim-play").addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    if (!RunwayIQ.canRunSimulator()) return;
    if (RunwayIQ.isSimulationPlaying()) RunwayIQ.stopSimulation(session);
    else RunwayIQ.startSimulation(session);
    if (RunwayIQ.canRole(session.role, "audit")) RunwayIQ.renderAuditPanel();
    RunwayIQ.renderActiveView();
  });

  function bindSpeed(button) {
    button.addEventListener("click", function () {
      var session = RunwayIQ.getDemoSession();
      var seconds = Number(button.getAttribute("data-qsim-speed"));
      if (!RunwayIQ.canRunSimulator() || RunwayIQ.OP_STATE.speed === seconds) return;
      RunwayIQ.OP_STATE.speed = seconds;
      RunwayIQ.addSimEvent(RunwayIQ.BOARD_SIM_TIME, "Speed set to " + seconds + "x", "info");
      RunwayIQ.finishOperation(session, {
        ok: true,
        action: "set SIM step size",
        reason: seconds + " sim seconds",
        message: "Simulation speed set to " + seconds + " sim second" + (seconds === 1 ? "" : "s") + " per real second."
      });
    });
  }
  for (i = 0; i < speeds.length; i++) bindSpeed(speeds[i]);

  document.querySelector("#qsim-reset").addEventListener("click", function () {
    var session = RunwayIQ.getDemoSession();
    if (!RunwayIQ.canRunSimulator()) return;
    RunwayIQ.stopSimulation(session, "reset");
    RunwayIQ.finishOperation(session, RunwayIQ.loadOperationScenario("baseline"));
  });

  document.querySelector("#qsim-traffic").addEventListener("submit", function (event) {
    var session = RunwayIQ.getDemoSession();
    var countField = document.querySelector("#qsim-random-count");
    var feedback = document.querySelector("#qsim-traffic-message");
    var count = Number(countField.value);
    event.preventDefault();
    if (!RunwayIQ.canRunSimulator()) return;
    if (!RunwayIQ.isWholeNumber(count) || count < 1 || count > 10) {
      RunwayIQ.finishOperation(session, { ok: false, message: "Choose 1 to 10 flights." }, feedback);
      countField.focus();
      return;
    }
    RunwayIQ.finishOperation(session, RunwayIQ.addRandomTraffic(count, RunwayIQ.randomSeed()), feedback);
  });

  document.querySelector("#qsim-auto").addEventListener("change", function (event) {
    var session = RunwayIQ.getDemoSession();
    if (!RunwayIQ.canRunSimulator()) {
      event.target.checked = RunwayIQ.SIM_AUTO;
      return;
    }
    RunwayIQ.SIM_AUTO = event.target.checked;
    RunwayIQ.SIM_AUTO_NEXT_SEC = null;
    RunwayIQ.addSimEvent(RunwayIQ.BOARD_SIM_TIME, "Auto traffic " + (RunwayIQ.SIM_AUTO ? "on" : "off"), "info");
    RunwayIQ.recordDemoAudit(session.userId, session.role, RunwayIQ.BOARD_SIM_TIME,
      "auto traffic " + (RunwayIQ.SIM_AUTO ? "on" : "off"), "", "");
    RunwayIQ.renderActiveView();
  });
};
