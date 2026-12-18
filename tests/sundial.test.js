const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  normalize,
  alerts,
  forecast,
  retain,
  record,
  quiet,
} = require("../renderer/logic");
const { createPoller } = require("../lib/poll");
const now = Date.now(),
  minute = 60000,
  end = now + hour(2);
function hour(n) {
  return n * 60 * 60000;
}
const pref = {
  levels: [20, 10, 5],
  reset: true,
  quiet: false,
  from: "22:00",
  to: "07:00",
};
test("expired windows wait for a fresh reading", () => {
  const [s] = normalize(
    { five_hour: { utilization: 80, resets_at: new Date(now).toISOString() } },
    now,
  );
  assert.equal(s.expired, true);
  assert.equal(s.left, null);
});
test("missing data does not imply full allowance", () => {
  assert.deepEqual(normalize(null), []);
  assert.deepEqual(normalize({ limits: [] }), []);
  assert.equal(normalize({ limits: [{ kind: "session" }] })[0].left, null);
  assert.equal(normalize({ seven_day: { utilization: 0 } })[0].left, 100);
});
test("quiet hours wrap around midnight", () => {
  const q = { ...pref, quiet: true };
  for (const h of [22, 23, 0, 6])
    assert.equal(quiet(new Date(2026, 1, 2, h), q), true);
  assert.equal(quiet(new Date(2026, 1, 2, 7), q), false);
});
test("alerts only once per session even with jumps and recovery", () => {
  let state;
  function fire(left, at = now, reset = end) {
    const update = alerts(state, { end: reset, left }, at, pref);
    state = update.state;
    return update.events;
  }
  assert.deepEqual(fire(19), [20]);
  assert.deepEqual(fire(30), []);
  assert.deepEqual(fire(4), [10, 5]);
  assert.deepEqual(fire(4), []);
  assert.deepEqual(fire(100, end, end + hour(5)), ["reset"]);
  assert.deepEqual(fire(19, end + minute, end + hour(5)), [20]);
});
test("forecast excludes stale samples, reversals and previous windows", () => {
  const a = [60, 50, 40].map((left, i) => ({
    at: now - (2 - i) * 10 * minute,
    left,
    end,
  }));
  assert.equal(forecast(a, now, end).minutes, 80);
  assert.equal(forecast(a, now + 6 * minute, end), null);
  assert.equal(forecast(a, now, end + 1), null);
  assert.equal(forecast([...a, { at: now, end, left: 50 }], now, end), null);
  assert.equal(forecast(a.slice(1), now, end), null);
});
test("history retention and duplicate protection", () => {
  const old = { left: 60, at: now - hour(2), end };
  assert.deepEqual(record([old], old), [old]);
  assert.deepEqual(retain([old], 0, now), []);
  assert.deepEqual(retain([old], 1, now), [old]);
  assert.deepEqual(retain([old], 1, now + hour(30)), []);
});
test("authentication failures remove stale values and successful sign-in retries immediately", async () => {
  let error,
    at = now;
  const poll = createPoller(
    async () => {
      if (error) throw { code: error };
      return { data: {} };
    },
    () => {},
    () => at,
  );
  await poll();
  for (const code of [
    "NO_CREDENTIALS",
    "REFRESH_FAILED",
    "HTTP_401",
    "HTTP_403",
  ]) {
    error = code;
    const result = await poll();
    assert.equal(result.auth, true);
    assert.equal(result.data, undefined);
    error = null;
    assert.equal((await poll(true)).ok, true);
  }
});
test("one in-flight request, cached values during 429, exponential recovery and retry-after", async () => {
  let calls = 0,
    at = now,
    delay;
  const poll = createPoller(
    async () => {
      calls++;
      if (calls > 1 && calls < 5)
        throw { code: "HTTP_429", retryAfter: calls === 4 ? 300000 : 0 };
      return { data: {} };
    },
    (_, d) => (delay = d),
    () => at,
  );
  const first = poll();
  assert.equal(first, poll());
  await first;
  assert.equal((await poll()).stale, true);
  assert.equal(delay, 60000);
  await poll();
  assert.equal(calls, 2);
  at += delay;
  await poll();
  assert.equal(delay, 120000);
  at += delay;
  await poll();
  assert.equal(delay, 300000);
  at += delay;
  assert.equal((await poll()).ok, true);
  assert.equal(delay, 60000);
});

test("model limits follow reported scope, never a preset model", () => {
  const cases = normalize({
    limits: [
      { kind: "weekly_all", percent: 51 },
      {
        kind: "weekly_scoped",
        scope: { model: { display_name: "Opus" } },
        percent: 20,
      },
      { kind: "weekly_scoped", percent: 11 },
    ],
  });
  assert.deepEqual(
    cases.map((x) => x.name),
    ["All models", "Opus", "Model limit"],
  );
  assert.equal(cases.filter((x) => x.overall).length, 1);
  assert.equal(normalize({ seven_day: { utilization: 4 } }).length, 1);
  assert.equal(
    normalize({ seven_day_sonnet: { utilization: 12 } })[0].name,
    "Sonnet",
  );
});

test("Fable keeps its own weekly balance and reset in either format", () => {
  const resets_at = new Date(end).toISOString();
  const legacy = {
    seven_day: { utilization: 44 },
    seven_day_fable: { utilization: 69, resets_at },
  };
  const limits = [
    { kind: "weekly_all", percent: 44 },
    {
      kind: "weekly_scoped",
      scope: { model: { display_name: "Fable" } },
      percent: 69,
      resets_at,
    },
  ];
  for (const data of [
    legacy,
    { limits },
    { ...legacy, limits },
    { ...legacy, limits: [] },
  ]) {
    const rows = normalize(data, now);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].left, 56);
    assert.equal(rows[1].name, "Fable");
    assert.equal(rows[1].scoped, true);
    assert.equal(rows[1].left, 31);
    assert.equal(rows[1].end, end);
    assert.equal(normalize(data, end)[1].left, null);
  }
  assert.equal(normalize({ seven_day_fable: null }).length, 0);
});
