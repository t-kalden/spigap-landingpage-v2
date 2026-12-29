import assert from "node:assert/strict";
import test from "node:test";
import weekly from "../api/weekly.js";

const endpoint =
  "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/weekly";
const week = "2027-01-04";
const previous = "2026-12-28";
const id = "fe71fc2a-a23e-48d0-82ef-c1ccc9dc8393";
const start = { action: "start", id, week };
const answer = { action: "answer", id, index: 0, pick: 3 };
const contact = { email: "user@example.org", organization: "Example Co" };
const enter = { action: "enter", id, ...contact };
const empty = {
  ok: true,
  week,
  count: 0,
  entered: false,
  hits: 0,
  elapsedMs: 0,
};
const played = { ...empty, count: 1, hits: 1, elapsedMs: 2000 };
const saved = { ...played, count: 5, entered: true };
const stats = {
  week: previous,
  questions: Array.from({ length: 5 }, () => ({
    label: "$7,500 apart",
    answered: 9,
    wrong: 3,
    options: [
      { left: "USD", right: "CAD", count: 6, correct: true },
      { left: "DV360", right: "Display & Video 360", count: 1, correct: false },
      {
        left: "00:00 UTC",
        right: "19:00 EST prior day",
        count: 0,
        correct: false,
      },
      { left: "Third quartile", right: "75% played", count: 2, correct: false },
    ],
  })),
};
const report = { method: "GET", url: "/api/weekly?week=" + previous };

async function call(
  t,
  {
    method = "POST",
    body = start,
    url = "/api/weekly",
    host = "www.spigap.com",
    origin = "https://" + host,
    headers = {},
    env = "production",
    now = "2027-01-04T15:00:00Z",
    response = () => Response.json(empty),
  } = {},
) {
  const calls = [];
  const savedEnv = process.env.VERCEL_ENV;
  const clock = t.mock.method(Date, "now", () => Date.parse(now));
  const mock = t.mock.method(globalThis, "fetch", (...args) => {
    calls.push(args);
    return response();
  });
  const req = {
    method,
    url,
    body,
    headers: {
      host,
      origin,
      "content-type": "application/json; charset=utf-8",
      cookie: "private",
      authorization: "private",
      ...headers,
    },
  };
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(data) {
      this.data = data;
    },
  };
  try {
    process.env.VERCEL_ENV = env;
    await weekly(req, res);
  } finally {
    mock.mock.restore();
    clock.mock.restore();
    if (savedEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = savedEnv;
  }
  assert.equal(res.headers["Cache-Control"], "no-store");
  assert.doesNotMatch(
    JSON.stringify(res.data),
    /private|@|Example Co|fe71fc2a/,
  );
  if (calls.length) {
    assert.equal(calls.length, 1);
    const [target, opts] = calls[0];
    assert.equal(
      target,
      method === "GET"
        ? endpoint + "?week=" + new URL(url, endpoint).searchParams.get("week")
        : endpoint,
    );
    assert.equal(opts.method, method);
    assert.equal(opts.redirect, "error");
    assert.ok(opts.signal);
    assert.deepEqual(
      opts.headers,
      method === "GET"
        ? { Accept: "application/json" }
        : { Accept: "application/json", "Content-Type": "application/json" },
    );
  }
  return { ...res, calls };
}

test("Weekly actions send only allowed inputs and never echo identifiers or contact data", async (t) => {
  for (const [action, result] of [
    [start, empty],
    [
      { action: "hint", id, index: 0 },
      { ...empty, elapsedMs: 3000 },
    ],
    [answer, played],
    [{ action: "next", id, index: 1 }, played],
    [enter, saved],
  ]) {
    const payload = {
      ...action,
      email: " User@EXAMPLE.org ",
      organization: " Example    Co ",
      elapsedMs: 0,
      hits: 5,
      tag: "private",
      score: 600,
      entered: true,
    };
    for (const body of [
      payload,
      JSON.stringify(payload),
      Buffer.from(JSON.stringify(payload)),
    ]) {
      const r = await call(t, {
        host: "spigap.com",
        body,
        response: () =>
          Response.json({
            ...result,
            ...contact,
            id,
            choices: "123",
            timings: [50],
          }),
      });
      assert.equal(r.code, 200);
      assert.deepEqual(JSON.parse(r.calls[0][1].body), action);
      assert.deepEqual(r.data, result);
    }
  }
});

test("Invalid writes and unrelated actions never reach the worker", async (t) => {
  for (const [args, status] of [
    [{ method: "DELETE" }, 405],
    [{ host: "preview.vercel.app" }, 403],
    [{ env: "preview" }, 403],
    [{ env: "" }, 403],
    [{ origin: "" }, 403],
    [{ origin: "https://spigap.com" }, 403],
    [{ origin: "http://www.spigap.com" }, 403],
    [{ headers: { "content-type": "text/plain" } }, 415],
    [{ headers: { "content-length": "1501" } }, 413],
    [{ body: { ...enter, extra: "🚫".repeat(400) } }, 413],
    [{ body: { ...start, week: previous } }, 409],
    ...[
      null,
      "{",
      {},
      { ...start, action: "join" },
      { ...start, action: "resume" },
      { ...start, id: "bad" },
      { ...start, id: id.replace("-48", "-18") },
      { ...start, week: "2027-01-05" },
      { ...start, week: ["2027-01-04"] },
      { ...answer, pick: 4 },
      { ...answer, pick: "1" },
      { ...answer, index: 5 },
      { ...answer, index: 0.1 },
      { action: "next", id, index: 0 },
      { action: "hint", id, index: -1 },
      { ...enter, email: "bad" },
      { ...enter, email: "a".repeat(250) + "@example.com" },
      ...[" ", undefined, "a".repeat(101), "\u200bExample", "!!!"].map(
        (organization) => ({ ...enter, organization }),
      ),
    ].map((body) => [{ body }, 400]),
  ]) {
    const r = await call(t, args);
    assert.equal(r.code, status);
    assert.equal(r.calls.length, 0);
    if (status === 405) assert.equal(r.headers.Allow, "GET, POST");
  }
});

test("Only completed Monday reports are public, including at the New York boundary", async (t) => {
  for (const query of [
    "",
    "?week=bad",
    "?week=2026-12-29",
    "?week=2026-11-37",
    "?week=" + week,
    "?week=2027-01-11",
    "?week=" + previous + "&id=" + id,
    "?week=" + previous + "&week=" + previous,
  ]) {
    const r = await call(t, { method: "GET", url: "/api/weekly" + query });
    assert.equal(r.code, 400);
    assert.equal(r.calls.length, 0);
  }
  const pending = await call(t, { ...report, now: "2027-01-04T04:59:59Z" });
  assert.equal(pending.code, 400);
  assert.equal(pending.calls.length, 0);
  const data = structuredClone(stats);
  Object.assign(data, contact, { id });
  Object.assign(data.questions[0], contact);
  Object.assign(data.questions[1].options[0], contact);
  const result = await call(t, {
    ...report,
    origin: "",
    env: "preview",
    now: "2027-01-04T05:00:00Z",
    response: () => Response.json(data),
  });
  assert.equal(result.code, 200);
  assert.equal(result.calls[0][1].body, undefined);
  assert.deepEqual(result.data, stats);
});

test("Inconsistent counts, invalid labels and incomplete results fail closed", async (t) => {
  for (const corrupt of [
    (d) => (d.week = week),
    (d) => d.questions.pop(),
    (d) => d.questions[0].answered++,
    (d) => d.questions[0].wrong++,
    (d) => d.questions[0].options.pop(),
    (d) => (d.questions[0].options[0].count = -1),
    (d) => (d.questions[0].options[0].correct = false),
    (d) => (d.questions[0].label = contact.email),
    (d) => (d.questions[0].options[0].left = id),
    (d) => (d.questions[0].options[0].right = "<script>"),
  ]) {
    const data = structuredClone(stats);
    corrupt(data);
    const r = await call(t, { ...report, response: () => Response.json(data) });
    assert.equal(r.code, 503);
  }
  for (const [body, data] of [
    [start, null],
    [start, { ...empty, ok: false }],
    [start, { ...empty, week: previous }],
    [start, { ...empty, hits: 1 }],
    [start, { ...empty, count: 6 }],
    [start, { ...empty, elapsedMs: -1 }],
    [start, { ...empty, entered: true }],
    [answer, empty],
    [{ action: "next", id, index: 3 }, played],
    [enter, { ...saved, entered: false }],
    [enter, { ...saved, count: 4 }],
  ]) {
    const r = await call(t, { body, response: () => Response.json(data) });
    assert.equal(r.code, 503);
  }
});

test("Failures expose only safe messages, including duplicate entries", async (t) => {
  for (const [response, status] of [
    [
      () => {
        throw Error("private");
      },
      503,
    ],
    [() => new Response("private"), 503],
    ...[400, 404, 409, 500].map((status) => [
      () => Response.json({ error: "private" }, { status }),
      status === 500 ? 503 : status,
    ]),
  ]) {
    const r = await call(t, { body: enter, response });
    assert.equal(r.code, status);
    assert.equal(typeof r.data.error, "string");
  }
  const error = "Only one entry per work email and challenge is allowed.";
  const r = await call(t, {
    body: enter,
    response: () => Response.json({ error, ...contact }, { status: 409 }),
  });
  assert.equal(r.code, 409);
  assert.deepEqual(r.data, { error });
});
