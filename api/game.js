// Bid IQ uses the original game's attempt store and leaderboard. No scores or
// answer keys are supplied by this client. Signups have a separate endpoint.
const endpoint =
  "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/game";
const maxBytes = 1500;
const integer = (value, max) =>
  Number.isInteger(value) && value >= 0 && value <= max;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ranked = (row) =>
  typeof row?.tag === "string" &&
  /^[A-Za-z0-9_-]{1,48}$/.test(row.tag) &&
  integer(row.score, 600);

function readAction(data) {
  const { action, id, index, pick } = data ?? {};
  if (typeof id !== "string" || !uuid.test(id)) return;
  if (action === "answer" && integer(index, 4) && integer(pick, 2))
    return { action, id, index, pick };
  if (["start", "resume"].includes(action)) return { action, id };
  if (action === "post") {
    if (typeof data.name !== "string" || typeof data.email !== "string" ||
        typeof data.ownerKey !== "string") return;
    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/.test(name) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !uuid.test(data.ownerKey) || data.ownerKey[14] !== "4" ||
        !/[89ab]/.test(data.ownerKey[19]) || data.ownerKey === id) return;
    return { action, id, name, email, ownerKey: data.ownerKey };
  }
}

function readBoard(data) {
  const board = data?.board;
  if (!Array.isArray(board) || board.length > 10 || !board.every(ranked))
    return;
  return { board: board.map(({ tag, score }) => ({ tag, score })) };
}

// Only return source links with a committed pick.
function workedCase({ pick, lesson, fact, source, url }) {
  const result = { pick, lesson };
  if (typeof fact !== "string" || !fact || fact.length > 500 ||
      typeof source !== "string" || !source || source.length > 100 ||
      typeof url !== "string" || !/^https:\/\/(support\.google\.com\/(admanager|displayvideo)\/answer\/|github\.com\/InteractiveAdvertisingBureau\/)[\w.?=#&/-]+$/.test(url))
    return result;
  return { ...result, fact, source, url };
}

function readAttempt(data, request) {
  if (!ranked(data)) return;
  const { tag, history, score, posted, hits, streak, earned, review } = data;
  if (
    typeof history !== "string" ||
    !/^[0-2]{0,5}$/.test(history) ||
    typeof posted !== "boolean" ||
    (posted && history.length !== 5) ||
    (request.action === "post" && (!posted || tag.toLowerCase() !== request.name.toLowerCase())) ||
    (request.action === "answer" && history.length <= request.index) ||
    !integer(hits, history.length) ||
    !integer(streak, hits) ||
    !integer(earned, 140) ||
    !Array.isArray(review) ||
    review.length !== history.length ||
    !review.every(
      (item) =>
        integer(item?.pick, 2) &&
        typeof item.lesson === "string" &&
        item.lesson.length > 0,
    )
  )
    return;
  return {
    tag,
    history,
    score,
    posted,
    hits,
    streak,
    earned,
    review: review.map(workedCase),
  };
}

export default async function game(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status, error) => res.status(status).json({ error });
  const invalid = () => fail(400, "Check your selection.");
  const headers = { Accept: "application/json" };
  let request;
  if (req.method === "POST") {
    const { host, origin } = req.headers;
    if (
      process.env.VERCEL_ENV !== "production" ||
      !["www.spigap.com", "spigap.com"].includes(host) ||
      origin !== "https://" + host
    )
      return fail(403, "Play Bid IQ at spigap.com/play.");
    if (
      req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
      "application/json"
    )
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
    headers["Content-Type"] = "application/json";
  } else if (req.method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    return fail(405, "Please use GET or POST.");
  }

  try {
    const response = await fetch(endpoint, {
      method: req.method,
      headers,
      body: request ? JSON.stringify(request) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (
      response.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() === "application/json"
    ) {
      if (request && response.status === 400) return invalid();
      if (request?.action === "post" && response.status === 409)
        return fail(409, "That name is taken. Try another.");
      if (request && response.status === 404)
        return fail(404, "Game not found. Start a new game.");
      if (response.ok) {
        const data = await response.json();
        const result = request ? readAttempt(data, request) : readBoard(data);
        if (result) return res.status(200).json(result);
      }
    }
  } catch {
    // Avoid exposing upstream errors or attempt identifiers.
  }
  return fail(503, "Bid IQ is unavailable. Please try again shortly.");
}
