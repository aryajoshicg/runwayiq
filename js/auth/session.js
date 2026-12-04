/*
 * Stage 3 in-memory demo session. A refresh clears the selected user.
 * There are no credentials, browser storage, cookies, or server identity.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.CURRENT_DEMO_SESSION = null;

RunwayIQ.startDemoSession = function startDemoSession(userId) {
  var user = RunwayIQ.getDemoUser(userId);
  if (user === null) return null;
  RunwayIQ.CURRENT_DEMO_SESSION = {
    userId: user.userId,
    displayName: user.displayName,
    role: user.role,
    flightId: user.flightId
  };
  return RunwayIQ.getDemoSession();
};

RunwayIQ.getDemoSession = function getDemoSession() {
  if (RunwayIQ.CURRENT_DEMO_SESSION === null) return null;
  return {
    userId: RunwayIQ.CURRENT_DEMO_SESSION.userId,
    displayName: RunwayIQ.CURRENT_DEMO_SESSION.displayName,
    role: RunwayIQ.CURRENT_DEMO_SESSION.role,
    flightId: RunwayIQ.CURRENT_DEMO_SESSION.flightId
  };
};

RunwayIQ.endDemoSession = function endDemoSession() {
  var session = RunwayIQ.getDemoSession();
  RunwayIQ.CURRENT_DEMO_SESSION = null;
  return session;
};
