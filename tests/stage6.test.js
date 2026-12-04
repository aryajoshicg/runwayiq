/*
 * Stage 6 checks: demo logins and named random traffic. See README for the Node command.
 */
RunwayIQ.isFlightCode = function isFlightCode(id) {
  var allowed = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  var i;
  if (id.length !== 5) return false;
  for (i = 0; i < id.length; i++) {
    if (allowed.indexOf(id[i]) < 0) return false;
  }
  return true;
};

test("fixed demo accounts accept only their own password", function () {
  assertEqual(RunwayIQ.authenticateDemoUser("admin", "admin", []).user.role, "Admin", "admin signs in");
  assertEqual(RunwayIQ.authenticateDemoUser(" ATCO ", "atco", []).user.userId, "atco", "username is trimmed and case-insensitive");
  assertEqual(RunwayIQ.authenticateDemoUser("admin", "atco", []).ok, false, "wrong password fails");
  assertEqual(RunwayIQ.authenticateDemoUser("admin", "atco", []).message, "Wrong username or password.", "wrong password message");
  assertEqual(RunwayIQ.authenticateDemoUser("", "x", []).ok, false, "empty username fails");
  assertEqual(RunwayIQ.authenticateDemoUser("nobody", "nobody", []).ok, false, "unknown user fails");
});

test("pilot logins exist only for flights on the board", function () {
  var result = RunwayIQ.authenticateDemoUser("pilot.ai512", "pilot", ["AI512"]);
  assertEqual(result.ok, true, "pilot of a board flight signs in");
  assertEqual(result.user.flightId, "AI512", "flight ID is upper-cased");
  assertEqual(result.user.role, "Pilot", "role is Pilot");
  assertEqual(RunwayIQ.authenticateDemoUser("pilot.ZZ999", "pilot", ["AI512"]).message,
    "No flight ZZ999 on the board.", "unknown flight is rejected");
  assertEqual(RunwayIQ.authenticateDemoUser("pilot.AI512", "admin", ["AI512"]).ok, false, "wrong pilot password fails");
  assertEqual(RunwayIQ.authenticateDemoUser("pilot.6E442", "pilot", []).ok, true, "built-in 6E442 pilot always works");
  assertEqual(RunwayIQ.canRole("Pilot", "viewOwnFlight", "AI512", "pilot.AI512"), true, "pilot sees own flight");
  assertEqual(RunwayIQ.canRole("Pilot", "viewOwnFlight", "6E442", "pilot.AI512"), false, "pilot cannot see another flight");
});

test("named random traffic is repeatable and avoids used IDs", function () {
  var used = ["AI203", "6E442"];
  var a = RunwayIQ.generateNamedTraffic({ seed: 1234, count: 12, startSec: 50400, usedIds: used });
  var b = RunwayIQ.generateNamedTraffic({ seed: 1234, count: 12, startSec: 50400, usedIds: used });
  var c = RunwayIQ.generateNamedTraffic({ seed: 99, count: 12, startSec: 50400, usedIds: used });
  var seen = [];
  var differs = false;
  var i;
  assertEqual(a.length, 12, "count flights generated");
  for (i = 0; i < a.length; i++) {
    assertEqual(a[i].id, b[i].id, "same seed gives same ID at " + i);
    assertEqual(a[i].operation, b[i].operation, "same seed gives same operation at " + i);
    assert(used.indexOf(a[i].id) < 0, "ID " + a[i].id + " is not already used");
    assert(seen.indexOf(a[i].id) < 0, "ID " + a[i].id + " is unique");
    assert(RunwayIQ.isFlightCode(a[i].id), "ID " + a[i].id + " looks like a flight code");
    seen.push(a[i].id);
    if (a[i].id !== c[i].id) differs = true;
  }
  assert(differs, "different seed gives different flights");
});

test("rush hour generator is unchanged by named traffic", function () {
  var rush = RunwayIQ.generateTraffic({ seed: 42, count: 10, startSec: 50400 });
  assertEqual(rush[0].id, "T1", "rush hour keeps T-numbered IDs");
  assertEqual(rush[9].id, "T10", "rush hour count unchanged");
});

test("sign-in screen offers Pilot, ATCO and Admin and fills their logins", function () {
  var admin = RunwayIQ.getDemoCredentials("Admin");
  var atco = RunwayIQ.getDemoCredentials("ATCO");
  var pilot = RunwayIQ.getDemoCredentials("Pilot", "6E442");
  assertEqual(RunwayIQ.LOGIN_ROLES.join(","), "Pilot,ATCO,Admin", "three sign-in roles");
  assertEqual(admin.username + "/" + admin.password, "admin/admin", "Admin fills admin/admin");
  assertEqual(atco.username + "/" + atco.password, "atco/atco", "ATCO fills atco/atco");
  assertEqual(pilot.username + "/" + pilot.password, "pilot.6E442/pilot", "pilot fills from the chosen flight");
  assertEqual(RunwayIQ.getDemoCredentials("Pilot", ""), null, "pilot needs a flight first");
  assert(RunwayIQ.authenticateDemoUser(pilot.username, pilot.password, ["6E442"]).ok, "filled pilot login signs in");
  assert(RunwayIQ.authenticateDemoUser(admin.username, admin.password, []).ok, "filled admin login signs in");
});

test("random data for Add flight is valid and uses a new ID", function () {
  var rand = RunwayIQ.createSeededRandom(5);
  var used = ["AI203", "6E442"];
  var input;
  var i;
  for (i = 0; i < 50; i++) {
    input = RunwayIQ.makeRandomFlightInput(rand, used);
    assert(used.indexOf(input.id) < 0, "random ID " + input.id + " is unused");
    assert(RunwayIQ.isFlightCode(input.id), "random ID " + input.id + " looks like a flight code");
    assert(input.operation === "LAND" || input.operation === "TAKEOFF", "operation is valid");
    assert(RunwayIQ.PASSENGER_RANGES[input.wake] !== undefined, "size is valid");
    if (input.operation === "LAND") {
      assert(Number(input.fuel) > Number(input.alternateMin), "fuel covers the alternate");
    } else {
      assertEqual(input.fuel, "", "takeoff has no fuel value");
    }
    used.push(input.id);
  }
});

reportTests();
