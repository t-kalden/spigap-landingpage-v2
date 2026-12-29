// The game service owns the timestamps, scoring and the private prize entries.
const endpoint =
  "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/weekly";
const et = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" });
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const integer = (value, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max;
const isJSON = (type) =>
  type?.split(";")[0].trim().toLowerCase() === "application/json";
const maxBytes = 1500;
const conflicts = new Set([
  "Start this week’s challenge.",
  "That week has ended.",
  "Entries are closed for this week.",
  "Finish all five cases first.",
  "Only one entry per work email and challenge is allowed.",
  "Start the next case first.",
  "The first answer is already recorded.",
  "That case has ended.",
]);

function monday(week) {
  if (typeof week !== "string" || !/^\d{4}-\d\d-\d\d$/.test(week)) return false;
  const day = new Date(week + "T12:00:00Z");
  return day.getUTCDay() === 1 && day.toISOString().startsWith(week);
}
function currentWeek() {
  const day = new Date(et.format(new Date(Date.now())) + "T12:00:00Z");
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

function readAction(data) {
  const { action, id, index, pick, week } = data ?? {};
  if (typeof id !== "string" || !uuid.test(id)) return;
  if (action === "start" && monday(week)) return { action, id, week };
  if (action === "enter") {
    if (typeof data.email !== "string" || typeof data.organization !== "string")
      return;
    const email = data.email.trim().toLowerCase();
    const name = data.organization.trim();
    const organization = name.normalize("NFKC").replace(/\s+/g, " ").trim();
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      name.length > 100 ||
      organization.length > 100 ||
      !/[\p{L}\p{N}]/u.test(organization) ||
      /\p{C}/u.test(organization)
    )
      return;
    return { action, id, email, organization };
  }
  if (!integer(index, 4)) return;
  if (action === "hint" || (action === "next" && index > 0))
    return { action, id, index };
  if (action === "answer" && integer(pick, 3))
    return { action, id, index, pick };
}

function readAttempt(data, request, current) {
  const { ok, week, count, hits, elapsedMs, entered } = data ?? {};
  if (
    ok !== true ||
    week !== current ||
    !integer(count, 5) ||
    !integer(hits, count) ||
    !integer(elapsedMs) ||
    typeof entered !== "boolean" ||
    (entered && count !== 5) ||
    (request.action === "enter" && !entered) ||
    (request.index !== undefined && count < request.index) ||
    (request.action === "answer" && count === request.index)
  )
    return;
  return { ok, week, count, entered, hits, elapsedMs };
}

// Only the labels and counts of a completed set may appear in public results.
const labelText = (value) =>
  typeof value === "string" &&
  /^[a-zA-Z0-9 $.,:+%&-]{1,80}$/.test(value) &&
  !uuid.test(value);
function readStats(data, week) {
  if (
    data?.week !== week ||
    !Array.isArray(data.questions) ||
    data.questions.length !== 5
  )
    return;
  const questions = [];
  for (const question of data.questions) {
    const { label, answered, wrong, options } = question ?? {};
    if (
      !labelText(label) ||
      !integer(answered) ||
      !integer(wrong, answered) ||
      !Array.isArray(options) ||
      options.length !== 4
    )
      return;
    const rows = [];
    let total = 0,
      misses = 0,
      keys = 0;
    for (const option of options) {
      const { left, right, count, correct } = option ?? {};
      if (
        !labelText(left) ||
        !labelText(right) ||
        !integer(count, answered) ||
        typeof correct !== "boolean"
      )
        return;
      total += count;
      if (correct) keys++;
      else misses += count;
      rows.push({ left, right, count, correct });
    }
    if (total !== answered || misses !== wrong || keys !== 1) return;
    questions.push({ label, answered, wrong, options: rows });
  }
  return { week, questions };
}

export default async function weekly(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status, error) => res.status(status).json({ error });
  const invalid = () => fail(400, "Check your challenge details.");
  const headers = { Accept: "application/json" };
  const current = currentWeek();
  let request, week;
  if (req.method === "POST") {
    const { host, origin } = req.headers;
    if (
      process.env.VERCEL_ENV !== "production" ||
      !["www.spigap.com", "spigap.com"].includes(host) ||
      origin !== "https://" + host
    )
      return fail(403, "Play the weekly challenge at spigap.com/play.");
    if (!isJSON(req.headers["content-type"]))
      return fail(415, "Expected JSON.");
    const tooLarge = () => fail(413, "Please shorten your entry.");
    if (Number(req.headers["content-length"]) > maxBytes) return tooLarge();
    try {
      const raw = req.body;
      const text = Buffer.isBuffer(raw)
        ? raw.toString("utf8")
        : typeof raw === "string"
          ? raw
          : JSON.stringify(raw);
      if (Buffer.byteLength(text) > maxBytes) return tooLarge();
      request = readAction(JSON.parse(text));
    } catch {
      return invalid();
    }
    if (!request) return invalid();
    if (request.action === "start" && request.week !== current)
      return fail(409, "Start this week’s challenge.");
    headers["Content-Type"] = "application/json";
  } else if (req.method === "GET") {
    const query = new URL(req.url, endpoint).searchParams;
    week = query.get("week");
    if (query.size !== 1 || !monday(week) || week >= current)
      return fail(400, "Choose the Monday of a completed week.");
  } else {
    res.setHeader("Allow", "GET, POST");
    return fail(405, "Please use GET or POST.");
  }

  try {
    const response = await fetch(week ? endpoint + "?week=" + week : endpoint, {
      method: req.method,
      headers,
      body: request ? JSON.stringify(request) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (isJSON(response.headers.get("content-type"))) {
      if (response.status === 400) return invalid();
      if (request && response.status === 404)
        return fail(404, "Challenge not found. Start a new challenge.");
      if (request && response.status === 409) {
        const { error } = await response.json();
        return fail(
          409,
          conflicts.has(error) ? error : "Check your challenge entry.",
        );
      }
      if (response.ok) {
        const data = await response.json();
        const result = request
          ? readAttempt(data, request, current)
          : readStats(data, week);
        if (result) return res.status(200).json(result);
      }
    }
  } catch {
    // Never return upstream errors, participant details or attempt identifiers.
  }
  return fail(
    503,
    "The weekly challenge is unavailable. Please try again shortly.",
  );
}
