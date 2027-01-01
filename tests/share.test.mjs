import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import share from "../api/share.js";

const script = fs.readFileSync(new URL("../public/spot-the-gap/share.js", import.meta.url), "utf8");
const ChallengeShare = vm.runInNewContext(script + ";ChallengeShare", {
  URL,
  document: {
    createElement(tag) {
      assert.equal(tag, "a");
      return { setAttribute(k, v) { this[k] = v; } };
    },
  },
});

function button({ iq, total, week = "2027-01-04" }) {
  let anchor;
  const copy = { before(element) { anchor = element; } };
  ChallengeShare.attach(copy, {
    iq, total, week, email: "person@example.test", name: "Username", id: "secret",
  });
  assert.match(anchor.textContent, /Share on LinkedIn/);
  assert.equal(anchor.rel, "noopener noreferrer");
  assert.equal(anchor.target, "_blank");
  const composer = new URL(anchor.href);
  assert.equal(composer.origin + composer.pathname, "https://www.linkedin.com/sharing/share-offsite/");
  assert.deepEqual([...composer.searchParams.keys()], ["url"]);
  const previewURL = new URL(composer.searchParams.get("url"));
  assert.equal(previewURL.origin + previewURL.pathname, "https://www.spigap.com/play/challenge");
  assert.doesNotMatch(anchor.href, /person|Username|secret/);
  return previewURL;
}

function preview(url, method = "GET") {
  const res = {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    end(html) { this.html = html; },
  };
  share({ method, url }, res);
  return res;
}

test("LinkedIn shares a game and target only. The preview leads to that exact game", () => {
  for (const [params, query, title] of [
    [{ iq: true, total: 0 }, "?mode=iq&beat=0", "Can you beat 0 points in Bid IQ?"],
    [{ iq: true, total: 430 }, "?mode=iq&beat=430", "Can you beat 430 points in Bid IQ?"],
    [{ iq: true, total: 600 }, "?mode=iq&beat=600", "Can you match 600 points in Bid IQ?"],
    [{ iq: false, total: 357 }, "?week=2027-01-04&race=357", "Spot the Gap · Jan 4, 2027 · Can you beat 35.7s?"],
  ]) {
    const url = button(params);
    assert.equal(url.search, query);
    const { code, headers, html } = preview(url.pathname + url.search);
    assert.equal(code, 200);
    assert.equal(headers["Content-Type"], "text/html; charset=utf-8");
    assert.ok(html.includes(`property="og:title" content="${title}"`));
    assert.ok(html.includes('property="og:image" content="https://www.spigap.com/spot-the-gap/SPIGap-Dashboard.png"'));
    assert.ok(html.includes(`property="og:url" content="${url.href.replaceAll("&","&amp;")}"`));
    const href = html.match(/id="play" href="([^"]+)"/)[1].replaceAll("&amp;", "&");
    assert.equal(href, "https://www.spigap.com/play" + query);
    let redirected;
    vm.runInNewContext(html.match(/<script>(.*)<\/script>/)[1], {
      document: { getElementById: (id) => id === "play" ? { href } : null },
      location: { replace(value) { redirected = value; } },
    });
    assert.equal(redirected, href);
  }
});

test("Only valid public targets survive, even with hostile or private URL parameters", () => {
  for (const [query, clean] of [
    ["mode=iq&beat=601", "?mode=iq"],
    ["mode=iq&beat=430&name=secret&email=secret&redirect=https://evil.test", "?mode=iq&amp;beat=430"],
    ["mode=iq&beat=%22%3E%3Cscript%3Esecret%3C/script%3E", "?mode=iq"],
    ["week=2027-01-05&race=1", ""],
    ["week=2027-15-04&race=1", ""],
    ["week=2027-01-04&race=0", ""],
    ["week=2027-01-04&race=8640001", ""],
    ["week=2027-01-04&race=1.2", ""],
    ["week=%22secret&race=600", ""],
  ]) {
    const { html } = preview("/api/share?" + query);
    assert.doesNotMatch(html, /secret|evil\.test/i);
    assert.ok(html.includes(`href="https://www.spigap.com/play${clean}"`));
  }
  assert.equal(button({ iq: true, total: -10 }).search, "?mode=iq");
  assert.equal(button({ iq: false, total: 1, week: "secret" }).search, "");
  const head = preview("/api/share", "HEAD");
  assert.equal(head.code, 200);
  assert.equal(head.html, undefined);
  assert.equal(preview("/api/share", "POST").code, 405);
});
