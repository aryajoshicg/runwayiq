/*
 * Minimal assertion helpers for Stage 1 runnable tests.
 * Failures throw Error so Node exits non-zero and failure is visible.
 */
var RunwayIQ = RunwayIQ || {};
RunwayIQ.TESTS = { passed: 0, failed: 0, failures: [] };

function assert(condition, message) {
  if (!condition) {
    throw "ASSERT FAIL: " + message;
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw "ASSERT FAIL: " + message + " | expected: " + expected + " | actual: " + actual;
  }
}

function assertNear(actual, expected, epsilon, message) {
  var diff = actual - expected;
  if (diff < 0) {
    diff = -diff;
  }
  if (diff > epsilon) {
    throw "ASSERT FAIL: " + message + " | expected: " + expected + " | actual: " + actual;
  }
}

function test(name, fn) {
  try {
    fn();
    RunwayIQ.TESTS.passed += 1;
    console.log("PASS: " + name);
  } catch (e) {
    RunwayIQ.TESTS.failed += 1;
    RunwayIQ.TESTS.failures.push({ name: name, error: e });
    console.log("FAIL: " + name);
    console.log("  " + e);
  }
}

function reportTests() {
  console.log("");
  console.log("=== TEST SUMMARY ===");
  console.log("Passed: " + RunwayIQ.TESTS.passed);
  console.log("Failed: " + RunwayIQ.TESTS.failed);
  if (RunwayIQ.TESTS.failed > 0) {
    throw RunwayIQ.TESTS.failed + " test(s) failed";
  }
}
