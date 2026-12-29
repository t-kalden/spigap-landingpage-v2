"use strict";
// The warm-up and practice stay local. Replay pending events in order after a
// disconnect. Work email and organization are sent only by the entry form.
const Offers = (() => {
  const opening = "2027-01-04";
  const dayET = () =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" }).format(new Date());
  const eligible = () =>
    week >= opening && Puzzle.weekOf(new Date()) === week &&
    dayET().slice(0, 7) === week.slice(0, 7);

  function link() {
    return '<button class="link" id="offers">' + I.Trophy +
      ' Win two months of SPIGap Historical</button>';
  }
  function show() {
    dialog("Get Historical free", `
      <div class="prizes">
        <p><b>Two months for the top five</b>Starting January 4, 2027, play Spot the Gap each Monday. Submit at least three weekly scores in a month with the same work email and organization.</p>
        <p><b>One month for the first 15</b>The first 15 organizations to join the SPIGap waitlist get a free month. No score required.</p>
      </div>
      <div class="offerActions"><button id="returnToGame" class="cta">Spot the Gap</button>
        <button id="offerJoin" class="link">Join the waitlist</button></div>
      <details class="rules"><summary>How we choose winners</summary>
        <p>Play once per week. Enter your first result by Sunday night or the end of the month, whichever comes first. All deadlines are midnight Eastern as the next day begins. Each week belongs to the month of its Monday.</p>
        <p>We add up your best three weekly scores. Most correct answers wins. Ties go to the lowest combined server time, including 5 seconds per miss and 3 per hint, then the earliest finish. Practice and Bid IQ don’t count.</p>
        <p>Each organization’s highest ranked player represents it. We verify eligibility and contact the top five organizations by email after month end. One award per organization. The larger offer applies if you qualify for both. Historical only. Streaming excluded.</p>
      </details>`);
    $("offerJoin").onclick = () => $("join").click();
    $("returnToGame").onclick = () => {
      $("dialog").close();
      if (iq) switchMode(false);
      ($("start") || $("enter") || $("game").querySelector("h1"))?.focus();
    };
  }

  async function send(run, event) {
    const response = await fetch("/api/weekly", {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...event, id: run.sync.id }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json();
    if (!response.ok || !data.ok || data.week !== week)
      throw Object.assign(new Error("Weekly score unavailable"), {
        reason: response.status === 409 ? data.error : null,
      });
    return data;
  }

  // A run can continue syncing while a player is on the other game or in practice.
  const active = new WeakSet();
  function persist(run) {
    const current = read(key);
    if (!current || current.sync?.id === run.sync.id &&
        current.picks.length <= run.picks.length) save(key, run);
  }
  async function resume(run) {
    const sync = run.sync;
    if (!sync || !sync.queue.length || active.has(run)) return;
    active.add(run);
    try {
      while (sync.queue.length) {
        const status = await send(run, sync.queue[0]);
        sync.queue.shift();
        sync.status = status;
        persist(run);
      }
    } catch {
      // Preserve pending picks. Retry on the next action, reconnect or reload.
    } finally {
      active.delete(run);
      if (run === w && $("entry")) entry(run);
    }
  }
  function start(run) {
    if (!crypto.randomUUID) return;
    run.sync = { id: crypto.randomUUID(), queue: [{ action: "start", week }] };
    resume(run);
  }
  function record(run, action, pick) {
    if (!run.sync) return;
    run.sync.queue.push({ action, index: run.round, pick });
    resume(run);
  }
  function entry(run) {
    const slot = $("entry");
    const sync = run.sync;
    if (!eligible() || !sync) {
      slot.textContent = week < opening ? "Prize entries start January 4." :
        !sync ? "This score is saved locally." : "Entries closed for this week.";
      return;
    }
    if (sync.queue.length) {
      if (active.has(run)) {
        slot.textContent = "Saving score…";
        return;
      }
      slot.innerHTML = '<p>Score saved on this device.</p><button class="link">Retry sync</button>';
      slot.querySelector("button").onclick = () => { resume(run); entry(run); };
      return;
    }
    if (sync.status?.entered) {
      slot.textContent = "Score entered. Use the same work email each week.";
      return;
    }
    if (sync.status?.count !== 5 || sync.status.hits !== hits(run)) {
      slot.textContent = "Couldn’t verify this score.";
      return;
    }
    slot.innerHTML = '<button id="enter" class="cta">' + I.Trophy +
      ' Enter this score</button><p class="small">Best three weeks count.</p>';
    $("enter").onclick = () => enter(run);
  }
  function enter(run) {
    const status = run.sync.status;
    dialog("Enter this score", `
      <p><strong>${status.hits}/5 · ${(status.elapsedMs / 1000).toFixed(1)}s</strong> on the server, including penalties. Your best three weeks count toward the monthly prize.</p>
      <form id="claim">
        <label>Work email<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@company.com"></label>
        <label>Organization<input name="organization" required maxlength="100" autocomplete="organization" placeholder="Company name"></label>
        <p class="small">Use the same details every week. We’ll link them to your result to check eligibility and contact winners. Your details stay private. Joining the waitlist is separate.</p>
        <div role="alert" class="negative"></div>
        <button class="cta">Submit weekly score</button>
      </form>`);
    const form = $("claim");
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector("button");
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = "Submitting…";
      try {
        const data = await send(run, { action: "enter", ...Object.fromEntries(new FormData(form)) });
        if (!data.entered) throw Error("Unconfirmed entry");
        run.sync.status = data;
        persist(run);
        if (run === w && $("entry")) entry(run);
        if (form.isConnected && $("dialog").open)
          dialog("You’re entered", "<p>Come back Monday and use the same work email. We count your best three weekly scores each month.</p>");
      } catch (err) {
        form.querySelector('[role="alert"]').textContent =
          err.reason || "Couldn’t confirm the entry. Check your details and try again.";
        button.disabled = false;
        button.textContent = "Submit weekly score";
      }
    };
  }
  window.addEventListener("online", () => resume(practice && first ? first : w));
  return { link, show, start, record, resume, entry };
})();
