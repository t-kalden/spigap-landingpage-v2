"use strict";
const $ = (id) => document.getElementById(id),
  I = icons;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const week = Puzzle.weekOf(new Date()),
  cases = Puzzle.make(week),
  key = "spot.weekly.v1." + week;
const shortDate = new Date(week + "T12:00:00Z").toLocaleDateString("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
});
const query = new URLSearchParams(location.search);
const goal = Number(query.get("race"));
const target =
  query.get("week") === week &&
  Number.isSafeInteger(goal) &&
  goal > 0 &&
  goal <= 8640000
    ? goal
    : null;
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const initial = () => ({
  round: 0,
  elapsed: 0,
  started: null,
  picks: [],
  hints: [],
  done: false,
});
let state = read(key) || initial(),
  practice = false,
  firstResult,
  sound = read("spot.audio") === true,
  ac;
const persist = () => {
  if (!practice) save(key, state);
};
const announce = (t) => ($("status").textContent = t);
const seconds = (n) => (n / 10).toFixed(1) + "s";
const current = () => cases[state.round];
const picked = () => state.picks.length > state.round;
const hits = () =>
  state.picks.reduce((s, p, i) => s + Number(cases[i].rows[p].bad), 0);
const penalties = () =>
  5 * (state.picks.length - hits()) + 3 * state.hints.length;
const elapsed = () =>
  state.elapsed + (state.started ? Math.max(0, Date.now() - state.started) : 0);
const score = () => Math.max(1, Math.round(elapsed() / 100)) + 10 * penalties();
const start = () => {
  state.started = Date.now();
  persist();
  draw();
};
function clock() {
  if (!$("play").hidden)
    $("clock").textContent = seconds(
      Math.round(elapsed() / 100) + 10 * penalties(),
    );
}
function streak() {
  const weeks = read("spot.weeks") || [];
  if (state.done && !practice && !weeks.includes(week)) {
    weeks.push(week);
    save("spot.weeks", weeks);
  }
  const when = new Date(week + "T12:00:00Z");
  let n = 0;
  if (!weeks.includes(week)) when.setUTCDate(when.getUTCDate() - 7);
  while (weeks.includes(when.toISOString().slice(0, 10))) {
    n++;
    when.setUTCDate(when.getUTCDate() - 7);
  }
  $("flame").innerHTML = n
    ? I.Flame + n + "-week streak"
    : I.RotateCcw + "New Mondays";
}
function enableAudio() {
  if (!sound) return;
  try {
    ac = ac || new AudioContext();
    if (ac.state === "suspended") ac.resume();
  } catch {}
}
function pop(f = 480) {
  if (!sound || !ac) return;
  const osc = ac.createOscillator(),
    gain = ac.createGain(),
    t = ac.currentTime;
  osc.frequency.setValueAtTime(f, t);
  osc.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.06);
  gain.gain.setValueAtTime(0.05, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.115);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.13);
}
function soundButton() {
  $("sound").innerHTML = sound ? I.Volume2 : I.VolumeX;
  $("sound").setAttribute(
    "aria-label",
    ($("sound").title = sound ? "Turn sound off" : "Turn sound on"),
  );
}
function pup(pose = "", bounce = false) {
  $("pet").className = pose;
  if (bounce) {
    void $("pet").offsetWidth;
    $("pet").classList.add("bounce");
  }
}
function celebrate() {
  if (reduced) return;
  const box = $("card");
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement("i");
    piece.style.cssText =
      "pointer-events:none;position:absolute;top:26%;left:50%;z-index:6;width:6px;height:10px;border-radius:2px;background:" +
      ["#ffb921", "#4672ff", "#11c78f", "#ff6482"][i % 4];
    box.append(piece);
    const x = (Math.random() - 0.5) * box.clientWidth * 0.94;
    const anim = piece.animate(
      [
        { transform: "translate(0,0)" },
        {
          transform:
            "translate(" +
            x +
            "px,-" +
            (30 + 90 * Math.random()) +
            "px) rotate(190deg)",
          opacity: 1,
          offset: 0.39,
        },
        { transform: "translate(" + x + "px,92px) rotate(410deg)", opacity: 0 },
      ],
      { duration: 620 + Math.random() * 320, easing: "ease-out" },
    );
    anim.onfinish = () => piece.remove();
  }
}
function dialog(title, html) {
  $("details").innerHTML = '<h2 id="dialogTitle">' + title + "</h2>" + html;
  $("dialog").showModal();
}
function ready() {
  const expired = query.has("week") && query.get("week") !== week;
  $("play").hidden = true;
  $("summary").hidden = false;
  $("summary").innerHTML =
    '<div class="weeklyLabel">' +
    I.CalendarDays +
    " Weekly challenge</div><h2>" +
    (target ? "Beat " + seconds(target) : "5 cases. 1 shot.") +
    "</h2>" +
    '<p class="intro">' +
    (expired
      ? "Last week’s race ended. Try this week’s set."
      : "Which pair means different things?") +
    "</p>" +
    '<div class="demo"><div class="cols"><strong>Buyer</strong><span></span><strong>Seller</strong></div>' +
    '<div class="pair example good"><span>CPM</span><b>' +
    I.Check +
    "</b><span>Per 1K imps</span></div>" +
    '<div class="pair example bad"><span>Ad starts</span><b>' +
    I.EqualNot +
    "</b><span>Completions</span></div></div>" +
    '<button class="cta" id="start">' +
    (target ? "Take the challenge" : "Play this week") +
    "</button>" +
    "<small>Wrong pick +5s &nbsp; · &nbsp; Hint +3s</small>" +
    '<button id="alt">' +
    I.Trophy +
    "Bid IQ · Original quiz</button>";
  $("start").onclick = () => {
    enableAudio();
    start();
    announce("Case one. Pick the mismatch.");
  };
  $("alt").onclick = () => mode(true, true);
}
function draw() {
  $("summary").hidden = true;
  $("play").hidden = false;
  const c = current(),
    end = picked(),
    index = state.picks[state.round],
    correct = end && c.rows[index].bad,
    hinted = state.hints.includes(state.round);
  $("instruction").textContent = end
    ? correct
      ? "You spotted it!"
      : "That pair matches. +5s"
    : "Tap the pair that doesn’t match.";
  $("round").innerHTML = state.round + 1 + " <span>/ 5</span>";
  $("case").innerHTML =
    "<strong>" +
    c.title +
    "</strong>" +
    (target
      ? "<small>Beat " + seconds(target) + "</small>"
      : practice
        ? "<small>Practice</small>"
        : "");
  $("rows").innerHTML = c.rows
    .map(({ left, right, bad }, i) => {
      const excluded = hinted && c.rows.findIndex((x) => !x.bad) === i;
      const status = end
        ? bad
          ? "good"
          : i === index
            ? "miss"
            : "quiet"
        : excluded
          ? "quiet"
          : "";
      const symbol =
        end && bad
          ? I.Check
          : end && i === index
            ? I.X
            : excluded
              ? I.Check
              : "·";
      return (
        '<button data-i="' +
        i +
        '" class="pair ' +
        status +
        '" ' +
        (end || excluded ? "disabled" : "") +
        ' aria-label="' +
        (i + 1) +
        ". " +
        left +
        " versus " +
        right +
        (end && bad ? ". Mismatch" : "") +
        '"><span>' +
        left +
        '</span><b aria-hidden="true">' +
        symbol +
        "</b><span>" +
        right +
        "</span></button>"
      );
    })
    .join("");
  $("tools").hidden = end;
  $("roundEnd").hidden = !end;
  $("hint").disabled = hinted;
  $("hint").innerHTML = I.Lightbulb + (hinted ? "Hint used" : "Hint +3s");
  $("progress").innerHTML = cases
    .map(
      (c, i) =>
        '<i class="' +
        (i < state.picks.length
          ? c.rows[state.picks[i]].bad
            ? "hit"
            : "missed"
          : i === state.round
            ? "current"
            : "") +
        '"></i>',
    )
    .join("");
  clock();
  pup(end ? (correct ? "jump" : "sniff") : hinted ? "sniff" : "", end);
  if (end) {
    const issue = c.rows.find((x) => x.bad);
    $("explain").textContent = issue.reason;
    $("next").textContent =
      state.round === cases.length - 1 ? "See results" : "Next case";
    $("next").focus({ preventScroll: true });
    announce($("instruction").textContent + " " + issue.reason);
  }
}
function choose(i) {
  if (
    !state.started ||
    picked() ||
    state.done ||
    $("play").hidden ||
    $("weeklyGame").hidden
  )
    return;
  const row = current().rows[i];
  if (!row || $("rows").children[i].disabled) return;
  state.elapsed = elapsed();
  state.started = null;
  state.picks.push(i);
  persist();
  draw();
  enableAudio();
  pop(row.bad ? 760 : 210);
  if (row.bad) celebrate();
}
$("rows").onclick = (e) => {
  const btn = e.target.closest("button");
  if (btn) choose(Number(btn.dataset.i));
};
$("hint").onclick = () => {
  if (state.hints.includes(state.round) || picked()) return;
  state.hints.push(state.round);
  persist();
  draw();
  announce("One matching row removed. Three seconds added.");
};
$("next").onclick = () => {
  if (!picked() || state.done) return;
  if (state.round === cases.length - 1) {
    state.done = true;
    persist();
    return result();
  }
  state.round++;
  start();
  announce("Case " + (state.round + 1) + ". " + current().title);
};
function result() {
  streak();
  pup("star", true);
  $("summary").hidden = false;
  $("play").hidden = true;
  const total = score(),
    clean = hits() === cases.length && !state.hints.length;
  $("instruction").textContent = practice
    ? "Practice · First score saved"
    : clean
      ? "Five for five. No hints."
      : "Five cases closed.";
  const title = target
    ? target === total
      ? "It’s a tie!"
      : total < target
        ? "Won by " + seconds(target - total)
        : seconds(total - target) + " behind"
    : clean
      ? "Clean sweep!"
      : "Case closed!";
  const marks = cases
    .map((c, i) =>
      c.rows[state.picks[i]].bad
        ? state.hints.includes(i)
          ? "🟨"
          : "🟩"
        : "🟥",
    )
    .join("");
  const challenge = new URL("/play", "https://spigap.com");
  challenge.searchParams.set("week", week);
  challenge.searchParams.set("race", total);
  const text = [
    "SPIGap · Spot the Gap · " + shortDate,
    marks,
    hits() +
      "/5 in " +
      seconds(total) +
      " · " +
      state.hints.length +
      (state.hints.length === 1 ? " hint" : " hints"),
    "Beat my first try",
    challenge.href,
  ].join("\n");
  $("summary").innerHTML =
    "<h2>" +
    title +
    '</h2><div class="big">' +
    seconds(total) +
    "</div><p>" +
    (practice ? "Practice" : "First try") +
    " · " +
    hits() +
    "/5 correct · " +
    state.hints.length +
    (state.hints.length === 1 ? " hint" : " hints") +
    "</p>" +
    '<div class="review">' +
    cases
      .map(
        (c, i) =>
          '<button data-review="' +
          i +
          '" aria-label="Review case ' +
          (i + 1) +
          '" class="' +
          (c.rows[state.picks[i]].bad
            ? state.hints.includes(i)
              ? "assist"
              : "good"
            : "miss") +
          '">' +
          (i + 1) +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<p class="caption">Tap a case to review it.</p>' +
    '<div class="line">' +
    I.Timer +
    "<strong>Play time</strong>" +
    seconds(Math.round(state.elapsed / 100)) +
    "</div>" +
    '<div class="line">' +
    I.Info +
    "<strong>Penalties</strong>+" +
    penalties() +
    "s</div>" +
    (target
      ? '<div class="line">' +
        I.Trophy +
        "<strong>Time to beat</strong>" +
        seconds(target) +
        "</div>"
      : "") +
    (practice
      ? '<button class="cta" id="return">My first result</button>'
      : '<button class="cta" id="share">' +
        I.Copy +
        "Copy challenge</button>") +
    '<div class="again"><button id="replay">' +
    I.RotateCcw +
    'Practice</button><button id="alt">' +
    I.Trophy +
    "Bid IQ</button></div>";
  $("summary")
    .querySelectorAll("[data-review]")
    .forEach(
      (button) =>
        (button.onclick = () => {
          const i = Number(button.dataset.review),
            c = cases[i],
            actual = c.rows.find((r) => r.bad),
            chosen = c.rows[state.picks[i]];
          dialog(
            "Case " + (i + 1),
            "<p><strong>" +
              actual.left +
              " ≠ " +
              actual.right +
              "</strong></p><p>" +
              actual.reason +
              "</p>" +
              (!chosen.bad ? "<p>" + chosen.reason + "</p>" : ""),
          );
        }),
    );
  if (!practice) {
    firstResult = state;
    $("share").onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        $("share").innerHTML = I.Check + "Challenge copied";
        announce("Copied");
      } catch {
        dialog(
          "Your challenge",
          '<textarea readonly id="shareText"></textarea>',
        );
        $("shareText").value = text;
        $("shareText").select();
      }
    };
  } else
    $("return").onclick = () => {
      state = firstResult;
      practice = false;
      result();
    };
  $("alt").onclick = () => mode(true, true);
  $("replay").onclick = () => {
    state = initial();
    practice = true;
    start();
  };
  announce(title + " " + hits() + " out of five. " + seconds(total));
}
const og = "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/";
const legacyScore =
  query.has("beat") &&
  /^\d{1,3}$/.test(query.get("beat")) &&
  Number(query.get("beat")) <= 600;
function mode(classic, update = false) {
  $("classic").setAttribute("aria-pressed", classic);
  $("weekly").setAttribute("aria-pressed", !classic);
  $("iq").hidden = !classic;
  $("weeklyGame").hidden = classic;
  const frame = $("iq").querySelector("iframe");
  if (classic && !frame.hasAttribute("src"))
    frame.src =
      og +
      "?embed=spigap" +
      (legacyScore ? "&beat=" + Number(query.get("beat")) : "");
  $("sound").hidden = classic;
  if (update) {
    const url = new URL(location.href);
    if (classic) url.searchParams.set("mode", "iq");
    else {
      url.searchParams.delete("mode");
      url.searchParams.delete("beat");
    }
    history.replaceState(null, "", url.href);
  }
}
$("weekly").onclick = () => mode(false, true);
$("classic").onclick = () => mode(true, true);
$("help").innerHTML = I.CircleHelp;
$("help").onclick = () =>
  $("iq").hidden
    ? dialog(
        "How to play",
        "<p>Three rows mean the same thing on both sides. Tap the one that doesn’t. Keys 1–4 work too.</p><p>Each miss adds 5 seconds. A hint rules out one row and adds 3 seconds. The timer stops after your pick.</p><p>Challenge a teammate with your first score on this browser. Practice stays separate.</p><p>Five fictional cases rotate on Mondays at midnight in New York.</p>",
      )
    : dialog(
        "Bid IQ",
        "<p>Play the original five-case adtech quiz. A perfect streak earns 600 points.</p>",
      );
$("close").innerHTML = I.X;
$("sound").onclick = () => {
  sound = !sound;
  save("spot.audio", sound);
  soundButton();
  enableAudio();
  pop();
};
$("pet").onclick = () => {
  const heart = document.createElement("i");
  heart.textContent = "♥";
  heart.setAttribute("aria-hidden", "true");
  $("pet").append(heart);
  pup("jump", true);
  enableAudio();
  pop(620);
  setTimeout(() => {
    heart.remove();
    pup(state.done ? "star" : picked() ? "jump" : "");
  }, 720);
};
document.addEventListener("keydown", (e) => {
  if (
    !$("dialog").open &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !e.repeat &&
    /^[1-4]$/.test(e.key)
  )
    choose(Number(e.key) - 1);
});
$("date").innerHTML = I.CalendarDays + "Week of " + shortDate;
$("date").dateTime = week;
soundButton();
streak();
if (state.done) result();
else if (state.started || picked()) draw();
else ready();
mode(query.get("mode") === "iq" || legacyScore);
setInterval(clock, 100);

// An idle tab should pick up Monday’s board without interrupting a live game.
function checkWeek() {
  if (
    document.hidden ||
    !$("iq").hidden ||
    $("dialog").open ||
    !$("play").hidden
  )
    return;
  if (Puzzle.weekOf(new Date()) !== week) location.reload();
}
document.addEventListener("visibilitychange", checkWeek);
setInterval(checkWeek, 60000);
