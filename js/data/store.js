/*
 * Stage 3 in-memory session audit. Entries disappear when this page reloads.
 * This is a demonstration record, not an immutable security audit log.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.DEMO_AUDIT_LOG = [];

RunwayIQ.recordDemoAudit = function recordDemoAudit(userId, role, simTimeSec, action) {
  RunwayIQ.DEMO_AUDIT_LOG.push({
    userId: userId,
    role: role,
    simTimeSec: simTimeSec,
    action: action
  });
};

RunwayIQ.getDemoAuditLog = function getDemoAuditLog() {
  var copy = [];
  var i;
  for (i = 0; i < RunwayIQ.DEMO_AUDIT_LOG.length; i++) {
    copy.push({
      userId: RunwayIQ.DEMO_AUDIT_LOG[i].userId,
      role: RunwayIQ.DEMO_AUDIT_LOG[i].role,
      simTimeSec: RunwayIQ.DEMO_AUDIT_LOG[i].simTimeSec,
      action: RunwayIQ.DEMO_AUDIT_LOG[i].action
    });
  }
  return copy;
};
