/*
 * Stage 3 in-memory session audit. Entries disappear when this page reloads.
 * This is a demonstration record, not an immutable security audit log.
 */
var RunwayIQ = RunwayIQ || {};

RunwayIQ.DEMO_AUDIT_LOG = [];

RunwayIQ.recordDemoAudit = function recordDemoAudit(userId, role, simTimeSec, action, targetId, reason) {
  var entry = {
    userId: userId,
    role: role,
    simTimeSec: simTimeSec,
    action: action
  };
  if (targetId !== undefined && targetId !== null && targetId !== "") entry.targetId = targetId;
  if (reason !== undefined && reason !== null && reason !== "") entry.reason = reason;
  RunwayIQ.DEMO_AUDIT_LOG.push(entry);
};

RunwayIQ.recordDemoSimStep = function recordDemoSimStep(userId, role, startSec, endSec) {
  var log = RunwayIQ.DEMO_AUDIT_LOG;
  var previous = log[log.length - 1];
  if (previous && previous.action === "SIM step" && previous.userId === userId &&
      previous.role === role && previous.simTimeSec === startSec) {
    previous.simTimeSec = endSec;
  } else {
    log.push({ userId: userId, role: role, startSec: startSec, simTimeSec: endSec, action: "SIM step" });
  }
};

RunwayIQ.getDemoAuditLog = function getDemoAuditLog() {
  var copy = [];
  var i;
  for (i = 0; i < RunwayIQ.DEMO_AUDIT_LOG.length; i++) {
    copy.push({
      userId: RunwayIQ.DEMO_AUDIT_LOG[i].userId,
      role: RunwayIQ.DEMO_AUDIT_LOG[i].role,
      simTimeSec: RunwayIQ.DEMO_AUDIT_LOG[i].simTimeSec,
      startSec: RunwayIQ.DEMO_AUDIT_LOG[i].startSec,
      action: RunwayIQ.DEMO_AUDIT_LOG[i].action,
      targetId: RunwayIQ.DEMO_AUDIT_LOG[i].targetId || "",
      reason: RunwayIQ.DEMO_AUDIT_LOG[i].reason || ""
    });
  }
  return copy;
};
