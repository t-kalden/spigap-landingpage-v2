import assert from "node:assert/strict";
import test from "node:test";
import game from "../api/game.js";

const id = "fe71fc2a-a23e-48d0-82ef-c1ccc9dc8393";
const post = {
  action: "post", id, name: "TurboPanda-0303", email: "pat@example.test",
  ownerKey: "4461bb92-28b2-4919-a357-bd03a7b01633",
};
const start = { action: "start", id };
const answer = { action: "answer", id, index: 0, pick: 2 };
const empty = {
  tag: "TurboPanda-0303",
  history: "",
  score: 0,
  hits: 0,
  streak: 0,
  earned: 0,
  posted: false,
  review: [],
};
const single = {
  ...empty,
  history: "2",
  score: 100,
  hits: 1,
  streak: 1,
  earned: 100,
  review: [{ pick: 2, lesson: "Compare the deals." }],
};
const posted = {
  ...single,
  history: "22222",
  score: 600,
  hits: 5,
  streak: 5,
  earned: 140,
  posted: true,
  review: Array(5).fill(single.review[0]),
};

async function call(
  t,
  {
    method = "POST",
    body = start,
    host = "www.spigap.com",
    origin = "https://" + host,
    env = "production",
    headers = {},
    response = () => Response.json(empty),
  } = {},
) {
  const saved = process.env.VERCEL_ENV;
  const calls = [];
  const mock = t.mock.method(globalThis, "fetch", (...args) => {
    calls.push(args);
    return response();
  });
  const req = {
    method,
    body,
    url: "/api/game?ignored=1",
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
    await game(req, res);
  } finally {
    mock.mock.restore();
    if (saved === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = saved;
  }
  assert.equal(res.headers["Cache-Control"], "no-store");
  if (calls.length) {
    assert.equal(calls.length, 1);
    const [url, options] = calls[0];
    assert.equal(
      url,
      "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/game",
    );
    assert.equal(options.method, method);
    assert.ok(options.signal);
    assert.equal(options.redirect, "error");
    assert.deepEqual(
      options.headers,
      method === "GET"
        ? { Accept: "application/json" }
        : { Accept: "application/json", "Content-Type": "application/json" },
    );
  }
  return { ...res, calls };
}

test("Public board reads share rankings and expose only tag and score", async (t) => {
  const board = [
    { tag: posted.tag, score: 600 },
    { tag: "PixelHawk-FFE1", score: 100 },
  ];
  for (const entries of [[], board]) {
    const r = await call(t, {
      method: "GET",
      host: "test.vercel.app",
      origin: "",
      env: "preview",
      response: () =>
        Response.json({
          board: entries.map((row) => ({ ...row, id })),
          private: "data",
        }),
    });
    assert.equal(r.code, 200);
    assert.deepEqual(r.data, { board: entries });
    assert.equal(r.calls[0][1].body, undefined);
  }
});

test("Only validated actions go to the original server, which decides answers and scores", async (t) => {
  for (const [request, result] of [
    [start, empty],
    [answer, single],
    [{ action: "resume", id }, single],
    [post, posted],
  ]) {
    const payload = {
      ...request,
      tag: "Forged",
      score: 400,
      posted: true,
      url: "https://example.test",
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
            id,
            review: result.review.map((item) => ({
              ...item,
              extra: "internal",
            })),
          }),
      });
      assert.equal(r.code, 200);
      assert.deepEqual(JSON.parse(r.calls[0][1].body), request);
      assert.deepEqual(r.data, result);
    }
  }
});

test("Disallowed origins, malformed payloads and waitlist requests never reach the game service", async (t) => {
  for (const [args, status] of [
    [{ method: "PATCH" }, 405],
    [{ env: "preview" }, 403],
    [{ env: "" }, 403],
    [{ host: "a.example" }, 403],
    [{ origin: "" }, 403],
    [{ origin: "https://spigap.com" }, 403],
    [{ origin: "http://www.spigap.com" }, 403],
    [{ headers: { "content-type": "text/plain" } }, 415],
    [{ headers: { "content-length": "1501" } }, 413],
    [{ body: { ...start, data: "🦊".repeat(400) } }, 413],
    ...[
      null,
      "{",
      {},
      { action: "join", id },
      { action: "other", id },
      { ...start, id: "bad" },
      { ...answer, pick: 3 },
      { ...answer, pick: -1 },
      { ...answer, pick: "1" },
      { ...answer, index: 5 },
      { ...answer, index: 2.5 },
      { action: "answer", id },
    ].map((body) => [{ body }, 400]),
  ]) {
    const r = await call(t, args);
    assert.equal(r.code, status);
    assert.equal(r.calls.length, 0);
    if (status === 405) assert.equal(r.headers.Allow, "GET, POST");
  }
});

test("Failures do not leak errors or falsely claim saved answers or public scores", async (t) => {
  for (const [args, status] of [
    [
      {
        response: () => {
          throw Error("private");
        },
      },
      503,
    ],
    [{ response: () => new Response("private") }, 503],
    [
      { response: () => Response.json({ error: "private" }, { status: 500 }) },
      503,
    ],
    [
      { response: () => Response.json({ error: "private" }, { status: 400 }) },
      400,
    ],
    [
      { response: () => Response.json({ error: "private" }, { status: 404 }) },
      404,
    ],
    [{ body: answer }, 503],
    [
      {
        body: post,
        response: () => Response.json({ ...posted, posted: false }),
      },
      503,
    ],
    ...[
      null,
      {},
      { ...empty, posted: true },
      { ...empty, review: single.review },
      { ...single, review: [{}] },
      { ...single, history: "7" },
      { ...single, score: 601 },
    ].map((data) => [{ response: () => Response.json(data) }, 503]),
    ...[
      null,
      {},
      [null],
      [empty, { tag: "<b>", score: 9 }],
      [single, { tag: "Neo", score: -1 }],
      Array(11).fill(empty),
    ].map((board) => [
      { method: "GET", response: () => Response.json({ board }) },
      503,
    ]),
  ]) {
    const r = await call(t, args);
    assert.equal(r.code, status);
    assert.equal(typeof r.data.error, "string");
    assert.ok(!r.data.error.includes("private"));
  }
});

test("Bid IQ returns cited facts for answered cases only and omits unsafe URLs", async t => {
  for (const url of [
    "https://support.google.com/admanager/answer/6160380?hl=en",
    "https://github.com/InteractiveAdvertisingBureau/openrtb2.x/blob/main/2.6.md#objectbid",
    "https://support.google.com.evil.test/admanager/answer/1",
    "javascript:void(0)",
  ]) {
    const item = { ...single.review[0], fact: "Check the window.", source: "Source", url };
    const response = () => Response.json({ ...single, review: [{ ...item, extra: "private" }] });
    const r = await call(t, { body: answer, response });
    assert.equal(r.code, 200);
    assert.deepEqual(r.data.review, url.includes("evil.test") || url.startsWith("javascript:")
      ? single.review : [item]);
  }
});

test("Leaderboard requires a private email, valid unique name and separate ownership key", async t => {
  for (const patch of [
    {email: undefined}, {email: "a@b"}, {email: "foo\n@domain.test"},
    {name: ""}, {name:"ab"}, {name:"pat@example.test"}, {name:"a".repeat(25)},
    {ownerKey: undefined}, {ownerKey:id}, {ownerKey:"bad"}
  ]) {
    const r = await call(t,{body:{...post,...patch}});
    assert.equal(r.code,400);
    assert.equal(r.calls.length,0);
  }
  const body = {...post, email:" PAT@Example.test ", name:" TurboPanda-0303 ", score:8};
  const ok = await call(t,{body,response:()=>Response.json({...posted,email:post.email,ownerKey:post.ownerKey})});
  assert.deepEqual(JSON.parse(ok.calls[0][1].body),post);
  assert.deepEqual(ok.data,posted);
  const conflict = await call(t,{body,response:()=>Response.json({error:post.email},{status:409})});
  assert.equal(conflict.code,409);
  assert.deepEqual(conflict.data,{error:"That name is taken. Try another."});
  assert.equal((await call(t,{body,response:()=>Response.json({...posted,tag:"Other"})})).code,503);
});
