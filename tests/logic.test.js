// Unit tests for prototype/logic.js. Run with:  node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const TL = require("../prototype/logic.js");

test("session load is RPE x minutes", () => {
  assert.equal(TL.sessionLoad(7, 60), 420);
  assert.throws(() => TL.sessionLoad(11, 60), RangeError);
  assert.throws(() => TL.sessionLoad(5, -1), RangeError);
});

test("ewma uses lambda = 2 / (N + 1) and starts at the first value", () => {
  const out = TL.ewma([10, 20], 3); // lambda = 0.5
  assert.deepEqual(out, [10, 15]);
});

test("constant load gives ACWR of 1 once there is 28 days of history", () => {
  const acwr = TL.acwrSeries(Array(40).fill(300));
  assert.equal(acwr[26], null);
  assert.ok(Math.abs(acwr[39] - 1) < 1e-9);
});

test("load classification keeps the 0.8 / 1.3 thresholds with neutral wording", () => {
  assert.equal(TL.classifyLoad(null).key, "unknown");
  assert.equal(TL.classifyLoad(0.79).key, "lower");
  assert.equal(TL.classifyLoad(0.8).key, "usual");
  assert.equal(TL.classifyLoad(1.3).key, "usual");
  assert.equal(TL.classifyLoad(1.31).key, "higher");
  for (const v of [0.5, 1, 1.6]) {
    assert.doesNotMatch(TL.classifyLoad(v).label, /danger|risk|injur/i);
  }
});

test("HRV classification uses +/- 0.5 SD as the smallest meaningful change", () => {
  assert.equal(TL.classifyHrv(-0.6).key, "below");
  assert.equal(TL.classifyHrv(0).key, "typical");
  assert.equal(TL.classifyHrv(0.6).key, "above");
  assert.equal(TL.classifyHrv(null).key, "unknown");
});

test("HRV score needs enough baseline readings", () => {
  const z = TL.hrvZSeries(Array(10).fill(60));
  assert.ok(z.every((v) => v === null));
});

test("a clear HRV drop is detected as below normal", () => {
  const base = Array.from({ length: 40 }, (_, i) => 60 + (i % 2 ? 2 : -2));
  const dropped = base.concat([45, 44, 43, 42, 41, 40, 40]);
  const z = TL.hrvZSeries(dropped);
  assert.equal(TL.classifyHrv(z[z.length - 1]).key, "below");
});

test("today's message never makes medical or injury claims", () => {
  const loads = ["lower", "usual", "higher", "unknown"];
  const hrvs = ["below", "typical", "above", "unknown"];
  for (const l of loads) for (const h of hrvs) for (const who of ["athlete", "coach"]) {
    const m = TL.todayMessage(l, h, who);
    assert.ok(m.headline && m.detail);
    assert.doesNotMatch(m.headline + m.detail, /injur|diagnos|danger|risk/i);
  }
});

test("coach wording talks about the athlete, not 'your coach'", () => {
  const m = TL.todayMessage("higher", "below", "coach");
  assert.doesNotMatch(m.detail, /your coach/i);
});

test("synthetic athletes are reproducible", () => {
  assert.deepEqual(TL.makeAthlete({ seed: 5 }), TL.makeAthlete({ seed: 5 }));
});

test("check-in reasons flag ramping load, low HRV and silent athletes", () => {
  const ramp = TL.summarise(TL.makeAthlete({ seed: 12, rampFactor: 1.6, hrvDip: 0.4 }));
  assert.deepEqual(TL.checkInReasons(ramp), ["Load ramping up", "HRV below normal"]);
  const silent = TL.summarise(TL.makeAthlete({ seed: 14, stopLoggingDaysAgo: 4 }));
  assert.ok(TL.checkInReasons(silent).includes("No log for 4 days"));
});

test("weekly totals add up to the daily loads", () => {
  const s = TL.summarise(TL.makeAthlete({ seed: 1 }));
  const last7 = s.daily.slice(-7).reduce((a, d) => a + d.load, 0);
  assert.equal(s.weeks[s.weeks.length - 1].load, last7);
});
