"use strict";
const $ = (id) => document.getElementById(id),
  I = icons;
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}
const week = Puzzle.weekOf(new Date()),
  cases = Puzzle.make(week);
const dateOf = (day, opts) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    ...opts,
  });
const edition = dateOf(week, {
  month: "long",
  day: "numeric",
  year: "numeric",
});
const query = new URLSearchParams(location.search);
const race = Number(query.get("race")),
  target =
    query.get("week") === week &&
    Number.isSafeInteger(race) &&
    race > 0 &&
    race <= 8640000
      ? race
      : 0;
const beat =
  /^\d{1,3}$/.test(query.get("beat") || "") && Number(query.get("beat")) <= 600
    ? Number(query.get("beat"))
    : null;
const key = "spot.weekly.v1." + week;
const fresh = () => ({
  round: 0,
  elapsed: 0,
  started: null,
  picks: [],
  hints: [],
  done: false,
});
let w = read(key) || fresh(),
  practice = false,
  warm = null,
  iq = query.get("mode") === "iq" || beat !== null;
let q = BidIQ.empty(),
  sound = !!read("spot.audio"),
  audio;
const seconds = (n) => (n / 10).toFixed(1) + "s";
const duration = () =>
  w.elapsed + (w.started ? Math.max(0, Date.now() - w.started) : 0);
const hit = (s, i) =>
  s === q ? s.picks[i] === s.review[i].pick : cases[i].rows[s.picks[i]].bad;
const hits = (s) => s.picks.reduce((sum, p, i) => sum + Number(hit(s, i)), 0);
const penalty = () => 5 * (w.picks.length - hits(w)) + 3 * w.hints.length;
const time = () =>
  Math.max(w.done ? 1 : 0, Math.round(duration() / 100)) + 10 * penalty();
const storeRun = () => {
  if (!practice) save(key, w);
};
const announce = (t) => ($("status").textContent = t);
const circle =
  '<svg class="circle" viewBox="0 0 400 74" preserveAspectRatio="none" aria-hidden="true"><path d="M 289 6 C 181 -1 7 8 5 39 C 3 78 381 78 395 36 C 405 3 180 -4 92 13" /></svg>';
const clip =
  '<svg class="clip" aria-hidden="true" viewBox="0 0 42 96"><path d="M35 28V71A15 15 0 0 1 5 71V16A11 11 0 0 1 27 16V68A7 7 0 0 1 13 68V27" /></svg>';
const pet = (pose = "sniff") =>
  '<button id="pet" title="Pet Phantom" aria-label="Pet Phantom"><span class="pup ' +
  pose +
  '"></span></button>';
function casePet(state, investigating = false) {
  const answered = state.picks.length > state.round;
  if (answered) return pet(hit(state, state.round) ? "jump" : "sniff");
  return pet(investigating ? "sniff" : "sit");
}
function dialog(title, html) {
  $("details").innerHTML = '<h2 id="dialogTitle">' + title + "</h2>" + html;
  $("dialog").showModal();
}
function pop(freq) {
  if (!sound) return;
  try {
    audio = audio || new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const osc = audio.createOscillator(),
      vol = audio.createGain(),
      t = audio.currentTime;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.32, t + 0.06);
    vol.gain.setValueAtTime(0.04, t);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start();
    osc.stop(t + 0.13);
  } catch {}
}
function petDog() {
  const b = $("pet");
  if (b.classList.contains("love")) return;
  b.classList.add("love");
  pop(700);
  announce("Good boy, Phantom.");
  setTimeout(() => b.classList.remove("love"), 850);
}
function resetSound() {
  $("sound").innerHTML = sound ? I.Volume2 : I.VolumeX;
  $("sound").setAttribute(
    "aria-label",
    ($("sound").title = sound ? "Turn sound off" : "Turn sound on"),
  );
}
$("sound").onclick = () => {
  sound = !sound;
  save("spot.audio", sound);
  resetSound();
  pop(440);
};
$("close").innerHTML = I.X;
$("close").onclick = () => $("dialog").close();
$("help").innerHTML = I.CircleHelp + "<span>How to play</span>";
$("help").onclick = () =>
  dialog(
    iq ? "How to play Bid IQ" : "How to play",
    iq
      ? "<p>Use each report to answer one question. Choose an answer or press 1, 2 or 3.</p><p>You earn 100 points for a correct call, plus 10 for each previous answer in the same streak. Five straight gets you 600.</p><p>After the fifth question, choose a unique public name and enter a private email if you want to post your score. The leaderboard shows the top ten players by best score.</p>"
      : "<p>Read across each row. Three pairs mean the same thing. Pick the odd one out or press its number key.</p><p>You can try the warm-up first. The clock starts when you play the five weekly cases. It stops while you read each answer.</p><p>A miss adds 5 seconds. A hint rules out one row and adds 3. Only your first result counts on this browser.</p><p>New fictional cases arrive every Monday at midnight in New York.</p>",
  );
function escapeText(text) {
  const node = document.createElement("span");
  node.textContent = text;
  return node.innerHTML;
}
function mount(type, left, right) {
  $("game").className = type;
  $("game").innerHTML =
    '<section class="lead">' +
    left +
    '</section><section class="paper">' +
    clip +
    right +
    "</section>";
  if ($("pet")) $("pet").onclick = petDog;
}
const tableHead =
  '<div class="pair labels"><span></span><span>Buyer</span><span>Seller</span></div>';
function pairs(list, pick, hinted = false) {
  const answered = Number.isInteger(pick);
  return (
    tableHead +
    list
      .map(({ left, right, bad }, i) => {
        const removed = hinted && list.findIndex((r) => !r.bad) === i;
        const style = answered
          ? bad
            ? "right"
            : pick === i
              ? "wrong"
              : "faint"
          : removed
            ? "faint"
            : "";
        return (
          '<button class="pair line ' +
          style +
          '" data-pick="' +
          i +
          '" ' +
          (answered || removed ? "disabled" : "") +
          '><span class="key">' +
          (style === "right" ? I.Check : style === "wrong" ? I.X : i + 1) +
          "</span><span>" +
          left +
          "</span><span>" +
          right +
          "</span>" +
          (style === "right" ? circle : "") +
          "</button>"
        );
      })
      .join("")
  );
}
const sample = [
  { left: "CTV", right: "Connected TV" },
  { left: "Ad starts", right: "Completions", bad: true },
  { left: "CPM", right: "Per 1,000 imps" },
];
function intro() {
  const after = warm !== null;
  mount(
    "intro",
    '<div class="kicker">' +
      I.CalendarDays +
      " Week of " +
      edition +
      "</div>" +
      '<h1 aria-label="Spot the Gap">Spot the<br><span class="word-gap">gap</span>' +
      pet(warm === 1 ? "jump" : "sniff") +
      "</h1>" +
      '<p class="sub">The buyer wants a credit. Find the mismatch before you sign off.</p>' +
      '<div class="start"><button class="cta" id="start">' +
      (target ? "Beat " + seconds(target) : "Play this week") +
      "</button>" +
      "<span>" +
      I.Timer +
      " 5 timed cases</span></div>" +
      Offers.link() +
      (query.has("week") && query.get("week") !== week
        ? '<p class="expiry">That race ended. This week’s puzzle is ready.</p>'
        : ""),
    '<div class="paperhead"><span>Warm-up</span><span>Off the clock</span></div>' +
      "<h2>Which row is off?</h2>" +
      pairs(sample, warm) +
      '<div class="tail warm">' +
      (after
        ? "<p><b>" +
          (warm === 1 ? "That’s it." : "It’s row 2.") +
          '</b> A video can start without playing to the end.</p><button id="clear" aria-label="Reset the warm-up" title="Reset the warm-up">' +
          I.RotateCcw +
          "</button>"
        : "<p>Tap a row to try it.</p>") +
      "</div>",
  );
  $("offers").onclick = Offers.show;
  if (after)
    $("clear").onclick = () => {
      warm = null;
      intro();
    };
  $("start").onclick = () => {
    if (Puzzle.weekOf(new Date()) !== week) return location.reload();
    pop(470);
    w.started = Date.now();
    Offers.start(w);
    storeRun();
    render(true);
  };
}
function progress(s) {
  return (
    '<div class="progress" aria-hidden="true">' +
    cases
      .map(
        (_, i) =>
          '<span class="' +
          (i < s.picks.length
            ? hit(s, i)
              ? "hit"
              : "miss"
            : s.round === i
              ? "here"
              : "") +
          '"></span>',
      )
      .join("") +
    "</div>"
  );
}
function topLine(s, side) {
  return (
    '<div class="paperhead"><span>Case ' +
    (s.round + 1) +
    " of 5</span><span>" +
    side +
    "</span></div>" +
    progress(s)
  );
}
function pickAnswer(i) {
  if ($("dialog").open) return;
  const btn = $("game").querySelector('[data-pick="' + i + '"]');
  if (!btn || btn.disabled) return;
  if (!iq && !w.started && !w.picks.length) {
    warm = i;
    intro();
    pop(warm === 1 ? 670 : 200);
    announce($("game").querySelector(".warm p").textContent);
    return;
  }
  if (iq) {
    if (q.busy || q.done || q.picks.length > q.round) return;
    return runQuizAction("answer", () => BidIQ.answer(q, i));
  }
  if (w.done || w.picks.length > w.round) return;
  w.elapsed = duration();
  w.started = null;
  w.picks.push(i);
  if (!practice) Offers.record(w, "answer", i);
  storeRun();
  pop(hit(w, w.round) ? 670 : 200);
  render();
  $("next").focus({ preventScroll: true });
  announce($("feedback").textContent);
}
$("game").onclick = (e) => {
  const button = e.target.closest("[data-pick]");
  if (button) pickAnswer(Number(button.dataset.pick));
};
document.addEventListener("keydown", (e) => {
  if (
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.repeat &&
    /^[1-4]$/.test(e.key)
  )
    pickAnswer(Number(e.key) - 1);
});
function funFact({fact, source, url}) {
  if (!fact || !source || !url) return "";
  const link = document.createElement("a");
  link.href = url;
  if (link.protocol !== "https:") return "";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = source + " ↗";
  return '<aside class="fact"><strong>Did you know?</strong> ' +
    escapeText(fact) + " " + link.outerHTML + "</aside>";
}
function feedback(s, lesson) {
  const correct = hit(s, s.round);
  const msg =
    s === q
      ? correct
        ? "Right. +" + q.earned + " points."
        : "Missed it."
      : correct
        ? "You got it."
        : "That pair matches. +5s.";
  return (
    '<div class="explanation"><p id="feedback"><strong class="' +
    (correct ? "positive" : "negative") +
    '">' +
    msg +
    "</strong> " +
    lesson +
    "</p>" +
    (s === q ? funFact(s.review[s.round]) : "") +
    '<button class="cta" id="next">' +
    (s.round === 4 ? "See results" : "Next case") +
    "</button></div>"
  );
}
function advance() {
  const s = iq ? q : w;
  if (s.round === 4) {
    s.done = true;
    if (!iq) storeRun();
  } else {
    s.round++;
    if (!iq) {
      s.started = Date.now();
      if (!practice) Offers.record(s, "next");
      storeRun();
    }
  }
  if (iq) rememberProgress();
  render(true);
}
const scenes = {
  "Auction wins": "12,000 apart",
  "Bids submitted": "18,000 apart",
  "All served": "8,000 imps apart",
  "Media cost": "A $9,600 gap",
  CPM: "Two different rates",
  USD: "A $7,500 gap",
  PMP: "Same deal?",
  "00:00 UTC": "60,000 imps apart",
  "12:30 UTC": "The noon launch",
  "14:00 UTC": "45,000 imps apart",
  "Third quartile": "Playback is off",
  Midpoint: "Playback is off",
  "Seat 081": "Same buyer?",
  DIRECT: "Who sold it?",
  "Win notice": "A missing notice",
  "Billing notice": "A missing notice",
  "Bid ID": "The join failed",
  "Unique auctions": "A higher count",
  "Deal ID": "Revenue is off",
};
function weeklyRound() {
  const c = cases[w.round],
    i = w.picks[w.round],
    end = i !== undefined,
    hinted = w.hints.includes(w.round);
  const gap = c.rows.find((r) => r.bad);
  mount(
    "playing",
    '<div class="kicker">' +
      (practice ? "Practice" : "Spot the Gap") +
      (target ? " &nbsp; / &nbsp; Beat " + seconds(target) : "") +
      "</div>" +
      "<h1>" +
      (scenes[gap.left] || c.title) +
      '</h1><p class="sub">Which row doesn’t match?</p>' +
      casePet(w, hinted),
    topLine(w, I.Timer + ' <b id="clock">' + seconds(time()) + "</b>") +
      '<div class="rows">' +
      pairs(c.rows, i, hinted) +
      "</div>" +
      (end
        ? feedback(w, gap.reason)
        : '<div class="tail"><span>Miss +5s</span><button id="hint" ' +
          (hinted ? "disabled" : "") +
          ">" +
          I.Lightbulb +
          (hinted ? "Hint used" : "Hint +3s") +
          "</button></div>"),
  );
  if (end) $("next").onclick = advance;
  else
    $("hint").onclick = () => {
      if (w.hints.includes(w.round)) return;
      w.hints.push(w.round);
      if (!practice) Offers.record(w, "hint");
      storeRun();
      weeklyRound();
      announce("Removed a matching row. Added three seconds.");
    };
}
function table(data) {
  return (
    "<table>" +
    data
      .map(
        (row, i) =>
          "<tr>" +
          row
            .map((v) =>
              i ? "<td>" + v + "</td>" : '<th scope="col">' + v + "</th>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table>"
  );
}
function iqRound() {
  const c = quizCases[q.round],
    chosen = q.picks[q.round],
    end = chosen !== undefined;
  const blocked = q.busy || q.retryResume;
  mount(
    "quiz",
    '<div class="quiz-title"><div><div class="kicker">Bid IQ &nbsp; / &nbsp; ' +
      (beat === 600 ? "Match 600 points" : beat !== null ? "Beat " + beat + " points" : "Ad ops quiz") +
      "</div>" +
      "<h1>" +
      c.title +
      "</h1></div>" +
      casePet(q, q.busy) +
      '</div><p class="sub">' +
      c.story +
      "</p>" +
      table(c.table),
    topLine(q, "<b>" + q.score + " / 600 pts</b>") +
      "<h2>" +
      c.ask +
      "</h2>" +
      c.options
        .map((s, i) => {
          const style = end
            ? i === q.review[q.round].pick
              ? "right"
              : i === chosen
                ? "wrong"
                : "faint"
            : "";
          return (
            '<button class="answer line ' +
            style +
            '" data-pick="' +
            i +
            '" ' +
            (end || blocked ? "disabled" : "") +
            '><span class="key">' +
            (style === "right" ? I.Check : style === "wrong" ? I.X : i + 1) +
            "</span><span>" +
            s +
            "</span></button>"
          );
        })
        .join("") +
      (end
        ? feedback(q, escapeText(q.review[q.round].lesson))
        : '<div class="tail"><span>' +
          (q.pending ||
            q.error ||
            (q.streak
              ? q.streak +
                " in a row. Next answer worth " +
                (100 + 10 * q.streak) +
                " points."
              : "Correct answers earn 100 points. Streaks add 10.")) +
          "</span></div>"),
  );
  if (end) $("next").onclick = advance;
  if (q.retryResume && !q.busy) {
    const retry = document.createElement("button");
    retry.className = "link";
    retry.textContent = "Resume";
    retry.onclick = () => {
      q.retryResume = false;
      resumeIfNeeded();
    };
    $("game").querySelector(".tail").append(retry);
  }
}
function result(s) {
  const total = iq ? q.score : time();
  const score = iq ? total + " pts" : seconds(total);
  const goal = iq ? beat : target;
  const compared = (iq ? goal !== null : goal > 0)
    ? goal === total
      ? "Tied at " + score
      : (iq ? total > goal : total < goal)
        ? "You beat " + (iq ? goal + " pts" : seconds(goal)) + "!"
        : "Target was " + (iq ? goal + " pts" : seconds(goal))
    : "";
  const mark = (i) => (hit(s, i) ? (s.hints.includes(i) ? "🟨" : "🟩") : "🟥");
  const practiceRun = !iq && practice;
  mount(
    "results",
    '<div class="kicker">' +
      (iq ? "Bid IQ" : practiceRun ? "Practice" : "Week of " + edition) +
      "</div>" +
      "<h1>" +
      hits(s) +
      ' out of 5</h1><p class="sub"><b>' +
      score +
      "</b>" +
      (iq
        ? " of 600"
        : penalty()
          ? " including " + penalty() + "s in penalties"
          : " with no penalties") +
      "</p>" +
      (compared ? "<p>" + compared + "</p>" : "") +
      '<div class="finish">' +
      pet("star") +
      (iq
        ? '<div class="submitScore"><p class="small">' +
          (q.posted ? "Posted as " + escapeText(q.tag) : "Bid IQ leaderboard") +
          '</p><button id="post" class="cta" ' +
          (q.busy ? "disabled" : "") +
          ">" +
          I.Trophy +
          (q.pending || (q.posted ? "View leaderboard" : "Post score")) +
          '</button><p role="alert" class="small negative">' +
          (q.error || "") +
          "</p></div>"
        : practiceRun ? "" : '<div class="submitScore" id="entry"></div>') +
      "</div>" +
      '<div class="handoff"><h2>How would SPIGap catch it?</h2><p>See how SPIGap lines up buyer and seller reports by deal and shows where the numbers split.</p><button id="walkthrough" class="link">' +
      (read("spot.joined")
        ? "You’re on the waitlist"
        : "Join the waitlist for a walkthrough") +
      "</button>" + Offers.link() + "</div>",
    '<div class="paperhead"><span>Score sheet</span><span>' +
      (iq ? "Bid IQ" : practiceRun ? "Practice" : "First try") +
      "</span></div>" +
      s.picks
        .map(
          (p, i) =>
            '<button class="review line" data-review="' +
            i +
            '"><span class="key">' +
            (i + 1) +
            "</span><span>" +
            (iq ? quizCases[i].title : cases[i].title) +
            '</span><b class="' +
            (hit(s, i) ? "positive" : "negative") +
            '">' +
            (hit(s, i) ? (s.hints.includes(i) ? "Hint" : I.Check) : I.X) +
            "</b></button>",
        )
        .join("") +
      '<p class="small">Pick a case to review it.</p>' +
      '<button id="share" class="cta">' +
      (practiceRun ? "See first result" : I.Copy + " Copy challenge") +
      "</button>" +
      '<div class="tail"><button id="again">' +
      I.RotateCcw +
      (iq ? "Play again" : "Practice") +
      '</button><button id="other">' +
      (iq ? "Spot the Gap" : "Bid IQ") +
      "</button></div>",
  );
  $("offers").onclick = Offers.show;
  if (!practiceRun) ChallengeShare.attach($("share"), { iq, total, week });
  if ($("entry")) Offers.entry(w);
  $("walkthrough").onclick = () => $("join").click();
  if (iq) {
    $("post").onclick = q.posted ? showBoard : openScoreForm;
    $("again").disabled = q.busy;
  }
  $("game")
    .querySelectorAll("[data-review]")
    .forEach(
      (btn) =>
        (btn.onclick = () => {
          const i = Number(btn.dataset.review),
            p = s.picks[i],
            c = iq ? quizCases[i] : cases[i],
            gap = iq ? null : c.rows.find((row) => row.bad);
          dialog(
            c.title,
            "<p><b>" +
              (iq
                ? c.options[q.review[i].pick]
                : gap.left + " ≠ " + gap.right) +
              "</b></p><p>" +
              (iq ? escapeText(q.review[i].lesson) : gap.reason) +
              "</p>" +
              (iq ? funFact(q.review[i]) : "") +
              (!hit(s, i)
                ? "<p>You chose " +
                  (iq
                    ? c.options[p]
                    : c.rows[p].left +
                      " and " +
                      c.rows[p].right +
                      ". " +
                      c.rows[p].reason) +
                  "</p>"
                : ""),
          );
        }),
    );
  $("share").onclick = async () => {
    if (practiceRun) {
      w = first || read(key);
      practice = false;
      render(true);
      return;
    }
    const link = new URL("https://www.spigap.com/play");
    if (iq) {
      link.searchParams.set("mode", "iq");
      link.searchParams.set("beat", total);
    } else {
      link.searchParams.set("week", week);
      link.searchParams.set("race", total);
    }
    const t =
      (iq && total === 600
        ? "Can your ops team match this?"
        : "Can your ops team beat this?") +
      "\nSPIGap · " +
      (iq ? "Bid IQ" : "Spot the Gap · " + edition) +
      "\n" +
      s.picks.map((_, i) => mark(i)).join("") +
      "\n" +
      hits(s) +
      "/5 · " +
      score +
      "\n" +
      link.href;
    try {
      await navigator.clipboard.writeText(t);
      $("share").innerHTML = I.Check + " Copied";
      announce("Challenge copied");
    } catch {
      dialog("Copy challenge", '<textarea id="text" readonly></textarea>');
      $("text").value = t;
      $("text").select();
    }
  };
  $("again").onclick = () => {
    if (iq) {
      q = BidIQ.empty();
      BidIQ.remember(q);
    } else {
      if (!practice) first = w;
      practice = true;
      w = fresh();
      w.started = Date.now();
    }
    render(true);
  };
  $("other").onclick = () => switchMode(!iq);
}
let first;
function render(focus = false) {
  const s = iq ? q : w;
  document.title = (iq ? "Bid IQ" : "Spot the Gap") + " | SPIGap Games";
  $("weekly").setAttribute("aria-pressed", !iq);
  $("classic").setAttribute("aria-pressed", iq);
  $("cadence").hidden = iq;
  if (!iq) showStreak();
  if (s.done) result(s);
  else if (iq) iqRound();
  else if (w.started || w.picks.length) weeklyRound();
  else intro();
  const h = $("game").querySelector("h1");
  if (focus) {
    window.scrollTo(0, 0);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}
function switchMode(classic) {
  if (iq === classic) return;
  if (!classic && !w.started && Puzzle.weekOf(new Date()) !== week) {
    location.assign(location.pathname);
    return;
  }
  const u = new URL(location.href);
  iq = classic;
  if (iq) u.searchParams.set("mode", "iq");
  else {
    u.searchParams.delete("mode");
    u.searchParams.delete("beat");
  }
  history.replaceState(null, "", u);
  render(true);
  resumeIfNeeded();
}
function showStreak() {
  const weeks = read("spot.weeks") || [];
  if (w.done && !practice && !weeks.includes(week)) {
    weeks.push(week);
    save("spot.weeks", weeks);
  }
  let n = 0;
  const when = new Date(week + "T12:00:00Z");
  if (!weeks.includes(week)) when.setUTCDate(when.getUTCDate() - 7);
  while (weeks.includes(when.toISOString().slice(0, 10))) {
    n++;
    when.setUTCDate(when.getUTCDate() - 7);
  }
  $("cadence").innerHTML = n
    ? I.Flame + " " + n + "-week streak"
    : I.RotateCcw + " New puzzle every Monday";
}
$("leaderboard").onclick = showBoard;
$("weekly").onclick = () => switchMode(false);
$("classic").onclick = () => switchMode(true);
resetSound();
render();
resumeIfNeeded();
Offers.resume(w);
if (query.get("offer") === "historical" && !w.started) {
  Offers.show();
  const clean = new URL(location.href);
  clean.searchParams.delete("offer");
  history.replaceState(null, "", clean);
}
function checkWeek() {
  if (
    !iq &&
    !document.hidden &&
    !$("dialog").open &&
    (w.done || (!w.started && !w.picks.length)) &&
    Puzzle.weekOf(new Date()) !== week
  )
    location.reload();
}
document.addEventListener("visibilitychange", checkWeek);
setInterval(checkWeek, 60000);
setInterval(() => {
  if ($("clock") && w.started) $("clock").textContent = seconds(time());
}, 100);
