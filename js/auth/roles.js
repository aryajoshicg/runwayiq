/*
 * Stage 3 demo roles and explicit permissions.
 * This is a UI demonstration matrix, not an authentication boundary.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.DEMO_USERS = [
  { userId: "observer", displayName: "Observer", role: "Observer", flightId: null },
  { userId: "pilot.6E442", displayName: "Pilot 6E442", role: "Pilot", flightId: "6E442" },
  { userId: "atco", displayName: "Air traffic controller", role: "ATCO", flightId: null },
  { userId: "supervisor", displayName: "Supervisor", role: "Supervisor", flightId: null },
  { userId: "admin", displayName: "Administrator", role: "Admin", flightId: null }
];

RunwayIQ.ROLE_PERMISSIONS = [
  { role: "Observer", staffLevel: 0, viewBoard: true, viewOwnFlight: false, requestOwnFlight: false, declareEmergencyForOwnFlight: false },
  { role: "Pilot", staffLevel: 0, viewBoard: false, viewOwnFlight: true, requestOwnFlight: true, declareEmergencyForOwnFlight: true },
  { role: "ATCO", staffLevel: 1, viewBoard: true, viewOwnFlight: false, requestOwnFlight: false, declareEmergencyForOwnFlight: false },
  { role: "Supervisor", staffLevel: 2, viewBoard: true, viewOwnFlight: false, requestOwnFlight: false, declareEmergencyForOwnFlight: false },
  { role: "Admin", staffLevel: 3, viewBoard: true, viewOwnFlight: false, requestOwnFlight: false, declareEmergencyForOwnFlight: false }
];

RunwayIQ.STAFF_ACTION_LEVELS = [
  { action: "viewOperations", level: 1 },
  { action: "addFlight", level: 1 },
  { action: "clearFlight", level: 1 },
  { action: "goAround", level: 1 },
  { action: "acknowledgeAlert", level: 1 },
  { action: "prioritizeMayday", level: 1 },
  { action: "reorderQueue", level: 1 },
  { action: "advanceSimulation", level: 2 },
  { action: "override", level: 2 },
  { action: "divert", level: 2 },
  { action: "setRunwayDirection", level: 2 },
  { action: "emergencyClose", level: 2 },
  { action: "scenario", level: 2 },
  { action: "compareStrategies", level: 2 },
  { action: "plannedClose", level: 3 },
  { action: "reopen", level: 3 },
  { action: "cancel", level: 3 },
  { action: "settings", level: 3 },
  { action: "users", level: 3 },
  { action: "export", level: 3 },
  { action: "audit", level: 3 }
];

RunwayIQ.getDemoUser = function getDemoUser(userId) {
  var i;
  for (i = 0; i < RunwayIQ.DEMO_USERS.length; i++) {
    if (RunwayIQ.DEMO_USERS[i].userId === userId) {
      return {
        userId: RunwayIQ.DEMO_USERS[i].userId,
        displayName: RunwayIQ.DEMO_USERS[i].displayName,
        role: RunwayIQ.DEMO_USERS[i].role,
        flightId: RunwayIQ.DEMO_USERS[i].flightId
      };
    }
  }
  return null;
};

RunwayIQ.getRolePermissions = function getRolePermissions(role) {
  var i;
  var staffLevel = -1;
  var matrix = null;
  var permissions;
  for (i = 0; i < RunwayIQ.ROLE_PERMISSIONS.length; i++) {
    if (RunwayIQ.ROLE_PERMISSIONS[i].role === role) {
      matrix = RunwayIQ.ROLE_PERMISSIONS[i];
      staffLevel = matrix.staffLevel;
    }
  }
  permissions = {
    role: role,
    viewBoard: matrix !== null && matrix.viewBoard,
    viewOwnFlight: matrix !== null && matrix.viewOwnFlight,
    requestOwnFlight: matrix !== null && matrix.requestOwnFlight,
    declareEmergencyForOwnFlight: matrix !== null && matrix.declareEmergencyForOwnFlight
  };
  for (i = 0; i < RunwayIQ.STAFF_ACTION_LEVELS.length; i++) {
    permissions[RunwayIQ.STAFF_ACTION_LEVELS[i].action] =
      staffLevel >= RunwayIQ.STAFF_ACTION_LEVELS[i].level;
  }
  return permissions;
};

RunwayIQ.canRole = function canRole(role, action, targetFlightId, userId) {
  var permissions = RunwayIQ.getRolePermissions(role);
  var allowed = permissions[action] === true;
  var user;
  if (!allowed) return false;
  if (role === "Pilot" && (action === "viewOwnFlight" || action === "requestOwnFlight" || action === "declareEmergencyForOwnFlight")) {
    user = RunwayIQ.getDemoUser(userId);
    return user !== null && user.role === "Pilot" && targetFlightId !== null &&
      targetFlightId !== undefined && targetFlightId === user.flightId;
  }
  return true;
};
