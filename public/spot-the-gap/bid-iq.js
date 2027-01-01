"use strict";
// Keep contact details out of saved progress, challenge links and public results.
const BidIQ = (() => {
  const storageKey = "spot.bid-iq.v1";
  const ownerStorageKey = "spot.bid-iq.owner.v1";
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  function deviceKey() {
    const existing = read(ownerStorageKey);
    if (typeof existing === "string" && uuid.test(existing)) return existing;
    const key = crypto.randomUUID();
    save(ownerStorageKey, key);
    // Never claim a name the player cannot reuse because storage is blocked.
    if (read(ownerStorageKey) !== key)
      throw Object.assign(new Error("Storage unavailable"), { storageBlocked: true });
    return key;
  }
  async function request(action) {
    const response = await fetch("/api/game", {
      method: action ? "POST" : "GET",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(14000),
      ...(action
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(action),
          }
        : {}),
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("application/json")
    ) {
      throw Object.assign(new Error("Game service unavailable"), {
        status: response.status,
      });
    }
    return response.json();
  }
  function empty() {
    return {
      id: null,
      picks: [],
      hints: [],
      review: [],
      round: 0,
      score: 0,
      streak: 0,
      earned: 0,
      done: false,
      posted: false,
      busy: false,
    };
  }
  function update(attempt, data, position) {
    const picks = Array.from(data.history, Number);
    const round = Math.min(
      4,
      position?.round === picks.length
        ? picks.length
        : Math.max(0, picks.length - 1),
    );
    const done = picks.length === 5 && (position?.done || data.posted);
    Object.assign(attempt, { ...data, picks, round, done });
    remember(attempt);
  }
  function remember({ id, round, done }) {
    save(storageKey, id ? { id, round, done } : null);
  }
  async function resume(attempt, position) {
    const data = await request({ action: "resume", id: position.id });
    attempt.id = position.id;
    update(attempt, data, position);
  }
  async function answer(attempt, pick) {
    const index = attempt.round;
    if (!attempt.id) {
      const id = crypto.randomUUID();
      const started = await request({ action: "start", id });
      attempt.id = id;
      update(attempt, started);
    }
    const data = await request({
      action: "answer",
      id: attempt.id,
      index,
      pick,
    });
    update(attempt, data);
  }
  async function post(attempt, publicName, address) {
    if (!attempt.done || !attempt.id || attempt.posted)
      throw new Error("Finish the game before posting.");
    const name = publicName.trim();
    const email = address.trim().toLowerCase();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,23}$/.test(name))
      throw Object.assign(new Error("Invalid name"), { field: "publicName" });
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw Object.assign(new Error("Invalid email"), { field: "email" });
    const data = await request({
      action: "post", id: attempt.id, name, email, ownerKey: deviceKey(),
    });
    if (data.posted !== true || data.tag?.toLowerCase() !== name.toLowerCase())
      throw new Error("Could not confirm the public name.");
    update(attempt, data, attempt);
  }
  return {
    empty,
    remember,
    resume,
    answer,
    post,
    saved: () => read(storageKey),
    board: async () => (await request()).board,
  };
})();

function openScoreForm() {
  const attempt = q;
  if (attempt.busy || !attempt.done || attempt.posted) return;
  dialog("Post your score", `
    <p><strong>${attempt.score} / 600 pts</strong> · Bid IQ</p>
    <form id="bid-score" method="dialog">
      <label>Public name
        <input name="publicName" required maxlength="24" autocomplete="off"
          aria-describedby="bid-name-help" autocapitalize="none" spellcheck="false" placeholder="DealDetective">
      </label>
      <p id="bid-name-help">Use 3 to 24 letters, numbers, underscores or hyphens. Start with a letter or number.</p>
      <label>Email
        <input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@company.com">
      </label>
      <p>We link your score to your private email. Only your name and best score appear on the board. Use this browser and the same email to play under this name again.</p>
      <p>Joining the waitlist is separate.</p>
      <div role="alert" class="negative"></div>
      <button type="submit" class="cta">Post to leaderboard</button>
    </form>`);
  const form = $("bid-score");
  const { publicName, email } = form.elements;
  const notice = form.querySelector('[role="alert"]');
  const button = form.querySelector("button");
  const modal = $("dialog");
  publicName.focus();
  modal.addEventListener("close", () => form.reset(), { once: true });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (attempt !== q || attempt.busy || attempt.posted) return;
    attempt.busy = true;
    attempt.pending = button.textContent = "Posting…";
    button.disabled = publicName.readOnly = email.readOnly = true;
    notice.textContent = "";
    render();
    try {
      await BidIQ.post(attempt, publicName.value, email.value);
    } catch (error) {
      if (error.status === 409 || error.field === "publicName") {
        notice.textContent = error.status === 409
          ? "That name is taken. Try another."
          : "Choose a public name that follows the rules above.";
        publicName.focus();
        publicName.select();
      } else if (error.field === "email" || error.status === 400) {
        notice.textContent = "Check your public name and email address.";
        email.focus();
      } else {
        notice.textContent = error.storageBlocked
          ? "Allow site storage to reserve your name in this browser."
          : error.status === 404
            ? "This game expired. Play again to post a new score."
            : "Couldn’t confirm your score. Please try again.";
      }
    } finally {
      attempt.busy = false;
      attempt.pending = "";
      button.disabled = publicName.readOnly = email.readOnly = false;
      button.textContent = "Post to leaderboard";
      if (iq && attempt === q) {
        render();
        if (attempt.posted && form.isConnected && modal.open) {
          form.reset();
          showBoard();
          $("close").focus();
        }
      }
    }
  };
}

async function showBoard() {
  dialog(
    "Bid IQ leaderboard",
    '<p class="small">Top 10 players by best score.</p><div id="standings" role="status">Loading scores…</div>',
  );
  const area = $("standings");
  try {
    const board = await BidIQ.board();
    if (!area.isConnected) return;
    if (!board.length) {
      area.textContent = "No scores yet. Finish Bid IQ to post yours.";
      return;
    }
    area.textContent = "";
    const list = document.createElement("ol");
    list.className = "rankings";
    board.forEach((row, i) => {
      const li = document.createElement("li");
      const who = document.createElement("span");
      const score = document.createElement("b");
      who.textContent = i + 1 + ". " + row.tag;
      score.textContent = row.score + " pts";
      if (q.posted && row.tag.toLowerCase() === q.tag.toLowerCase()) {
        who.append(" (you)");
        li.className = "positive";
      }
      li.append(who, score);
      list.append(li);
    });
    area.append(list);
    if (q.posted && !board.some((row) => row.tag.toLowerCase() === q.tag.toLowerCase()))
      area.append("Score posted. Only the top ten appear here.");
  } catch {
    area.textContent = "Scores are unavailable right now. ";
    const retry = document.createElement("button");
    retry.className = "link";
    retry.textContent = "Retry";
    retry.onclick = showBoard;
    area.append(retry);
  }
}
function rememberProgress() {
  if (q.id) BidIQ.remember(q);
}
function resumeIfNeeded() {
  if (!iq || q.id || q.busy) return;
  const position = BidIQ.saved();
  if (!position?.id) return;
  runQuizAction("resume", () => BidIQ.resume(q, position));
}
async function runQuizAction(kind, operation) {
  if (q.busy) return;
  q.busy = true;
  q.error = "";
  const actionNames = {
    answer: "Checking answer…",
    resume: "Resuming…",
  };
  q.pending = actionNames[kind];
  render();
  announce(q.pending);
  try {
    await operation();
    if (kind === "answer") pop(hit(q, q.round) ? 670 : 200);
  } catch (e) {
    if (e.status === 404) {
      q = BidIQ.empty();
      BidIQ.remember(q);
      q.error = "That game expired. Start again below.";
    } else {
      q.error =
        e.status === 403
          ? "Play the ranked quiz at spigap.com/play."
          : "Couldn’t confirm that request. Please try again.";
      q.retryResume = kind === "resume";
    }
  } finally {
    q.busy = false;
    q.pending = "";
    if (iq) {
      render();
      if (q.error) announce(q.error);
      else if (kind === "answer" && $("next")) {
        if (!$("dialog").open) $("next").focus({ preventScroll: true });
        announce($("feedback").textContent);
      }
    }
  }
}
