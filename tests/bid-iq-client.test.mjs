import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = fs.readFileSync(
  new URL("../public/spot-the-gap/bid-iq.js", import.meta.url), "utf8",
);

function client({ storage = new Map(), blocked = false } = {}) {
  const requests = [];
  const responses = [];
  const fields = {
    publicName: { value: "  Deal_101  ", focus() {}, select() { this.selected = true; } },
    email: { value: " Player@Example.com ", focus() {} },
  };
  const notice = {}, submit = {}, modal = { open: false, addEventListener() {} };
  const form = {
    elements: fields,
    querySelector: (selector) => selector === "button" ? submit : notice,
    isConnected: true,
    reset() { for (const input of Object.values(fields)) input.value = ""; },
  };
  const context = {
    crypto: { randomUUID }, AbortSignal,
    fetch: async (url, options) => {
      assert.equal(url, "/api/game");
      requests.push(JSON.parse(options.body));
      return responses.shift();
    },
    save(key, value) { if (!blocked) storage.set(key, JSON.stringify(value)); },
    read(key) { return JSON.parse(storage.get(key) ?? "null"); },
    iq: true,
    render() {},
    $: id => ({ dialog: modal, "bid-score": form, close: { focus() {} } })[id],
    dialog(title, html) { modal.open = true; modal.html = html; },
  };
  vm.runInNewContext(source + "\nthis.game = BidIQ;", context);
  context.q = { ...context.game.empty(), done: true, id: randomUUID(), score: 460, round: 4 };
  context.showBoard = () => { modal.showedBoard = true; };
  const post = () => form.onsubmit({ preventDefault() {} });
  return { context, post, requests, responses, storage, fields, submit, notice, modal };
}

function saved(tag = "Deal_101") {
  return Response.json({ history: "11021", posted: true, tag, score: 460 });
}

test("Posting requires a public name and an email. Bad input stays local", async () => {
  const { context, post, fields, requests, modal, storage } = client();
  context.openScoreForm();
  assert.match(modal.html, /name="publicName" required/);
  assert.match(modal.html, /type="email" required/);
  for (const bad of ["", "Al", "_bad", "A B", "person@example.com", "x".repeat(25)]) {
    fields.publicName.value = bad;
    await post();
  }
  fields.publicName.value = "Valid";
  for (const bad of ["", "@example.com", "person@invalid", "a@b@c.com"]) {
    fields.email.value = bad;
    await post();
  }
  assert.equal(storage.size, 0);
  assert.equal(requests.length, 0);
});

test("Duplicate clicks post once, a taken name can be corrected, and email stays private", async () => {
  const { context, requests, responses, fields, submit, notice, modal, storage, post } = client();
  context.openScoreForm();
  responses.push(Response.json({ error: "never disclose Player@Example.com" }, { status: 409 }));
  const first = post();
  assert.equal(submit.disabled, true);
  await Promise.all([first, post()]);
  assert.equal(requests.length, 1);
  assert.equal(notice.textContent, "That name is taken. Try another.");
  assert.equal(fields.publicName.selected, true);
  assert.equal(submit.disabled, false);
  assert.equal(context.q.posted, false);
  assert.equal(fields.email.value, " Player@Example.com ");
  fields.publicName.value = "  My-next-name  ";
  responses.push(saved("My-next-name"));
  await post();
  const ownerKey = requests[0].ownerKey;
  assert.match(ownerKey, /^[0-9a-f-]{36}$/);
  assert.deepEqual(requests[1], {
    action: "post", id: context.q.id, name: "My-next-name", email: "player@example.com", ownerKey,
  });
  assert.equal(context.q.posted, true);
  assert.equal(modal.showedBoard, true);
  assert.equal(fields.email.value, "");
  assert.doesNotMatch(JSON.stringify([...storage]), /@/);
  assert.deepEqual(context.game.saved(), { id: context.q.id, done: true, round: 4 });
  // Later attempts from this browser must reuse the same key, even after a reload.
  const next = client({ storage });
  next.responses.push(saved("My-next-name"));
  await next.context.game.post(next.context.q, "my-next-name", "player@example.com");
  assert.equal(next.requests[0].ownerKey, ownerKey);
});

test("Storage and network failures cannot falsely confirm a score", async () => {
  const blocked = client({ blocked: true });
  blocked.context.openScoreForm();
  await blocked.post();
  assert.match(blocked.notice.textContent, /storage/);
  assert.equal(blocked.requests.length, 0);
  const { context, post, responses, modal, submit, notice } = client();
  context.openScoreForm();
  for (const result of [new Response("private", { status: 503 }), saved("unrelated"), Response.json({ posted: false })]) {
    responses.push(result);
    await post();
    assert.equal(submit.disabled, false);
    assert.equal(context.q.posted, false);
    assert.ok(!modal.showedBoard);
    assert.match(notice.textContent, /try again/i);
  }
});
