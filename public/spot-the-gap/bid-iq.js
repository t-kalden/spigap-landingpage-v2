"use strict";
// Keep the public quiz on the original leaderboard. Store only the attempt
// identifier and reading position. The server decides every answer and score.
const BidIQ = (() => {
  const storageKey = "spot.bid-iq.v1";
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
  async function post(attempt) {
    if (!attempt.done || !attempt.id || attempt.posted) return;
    const data = await request({ action: "post", id: attempt.id });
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

async function showBoard() {
  dialog(
    "Bid IQ leaderboard",
    '<p id="standings" role="status">Loading scores…</p>',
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
      if (q.posted && row.tag === q.tag) {
        who.append(" (you)");
        li.className = "positive";
      }
      li.append(who, score);
      list.append(li);
    });
    area.append(list);
    if (q.posted && !board.some((row) => row.tag === q.tag))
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
    post: "Posting…",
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
      else if (kind === "post" && !$("dialog").open) showBoard();
      else if (kind === "answer" && $("next")) {
        if (!$("dialog").open) $("next").focus({ preventScroll: true });
        announce($("feedback").textContent);
      }
    }
  }
}
