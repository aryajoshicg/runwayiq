/* Run with: cat js/data/store.js tests/audit.test.js | node */
var start = 14 * 60 * 60;
var i;
for (i = 0; i < 10; i++) {
  RunwayIQ.recordDemoSimStep("admin", "Admin", start + i * 60, start + (i + 1) * 60);
}
var entries = RunwayIQ.getDemoAuditLog();
if (entries.length !== 1 || entries[0].startSec !== start || entries[0].simTimeSec !== start + 600) {
  throw new Error("Ten consecutive manual steps should retain the full SIM range in one entry.");
}

RunwayIQ.recordDemoAudit("admin", "Admin", start + 600, "scenario", "Reset baseline");
RunwayIQ.recordDemoSimStep("admin", "Admin", start, start + 1);
RunwayIQ.recordDemoSimStep("other", "Admin", start + 1, start + 6);
RunwayIQ.recordDemoSimStep("other", "Admin", start + 6, start + 26);
entries = RunwayIQ.getDemoAuditLog();
if (entries.length !== 4 || entries[2].simTimeSec !== start + 1 ||
    entries[3].startSec !== start + 1 || entries[3].simTimeSec !== start + 26) {
  throw new Error("A scenario or user change should start a new SIM audit entry.");
}
entries[3].simTimeSec = 0;
if (RunwayIQ.getDemoAuditLog()[3].simTimeSec !== start + 26) {
  throw new Error("Audit reads should return a copy of the SIM range.");
}
console.log("PASS: consecutive SIM steps collapse, scenario and user changes split ranges, audit reads are copied");
