// The original game owns signup deduplication, storage and Formspree delivery.
const endpoint = "https://spigap-spot-the-gap.upbeat-poppy-3850.chatgpt.site/api/game";
const roles = ["Publisher", "Reseller", "Agency", "Other"];
const priorities = [
  "Reconciling reports",
  "Tracing delivery drops",
  "Mapping data sources",
  "Monitoring deal performance",
  "Exploring SPIGap",
];
const maxBytes = 1500;

export default async function waitlist(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status, error) => res.status(status).json({ error });
  const ok = () => res.status(200).json({ ok: true });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(405, "Please use POST.");
  }
  const { host, origin } = req.headers;
  if (process.env.VERCEL_ENV !== "production" ||
      !["spigap.com", "www.spigap.com"].includes(host) || origin !== "https://" + host)
    return fail(403, "Join the waitlist at spigap.com/play.");
  if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json")
    return fail(415, "Expected JSON.");

  const tooLarge = () => fail(413, "Please shorten your entry.");
  const invalid = () => fail(400, "Check your work email, team and priority.");
  if (Number(req.headers["content-length"]) > maxBytes) return tooLarge();
  let data;
  try {
    const raw = req.body; // Vercel normally provides parsed JSON.
    const text = Buffer.isBuffer(raw) ? raw.toString("utf8") :
      typeof raw === "string" ? raw : JSON.stringify(raw);
    if (Buffer.byteLength(text) > maxBytes) return tooLarge();
    data = JSON.parse(text);
  } catch {
    return invalid();
  }
  if (data?.website) return ok();
  if (!data || (data.action !== undefined && data.action !== "join")) return invalid();
  const { role, priority, organization } = data;
  if (organization !== undefined && (typeof organization !== "string" ||
      organization.trim().length > 100 || !/[\p{L}\p{N}]/u.test(organization) ||
      /\p{C}/u.test(organization))) return invalid();
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !roles.includes(role) || !priorities.includes(priority)) return invalid();

  // Forward only validated fields. The upstream derives its own published origin.
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ action: "join", email, role, priority, organization: organization?.trim() }),
    });
    if (response.status === 400) return invalid();
    if (response.ok && response.headers.get("content-type")?.includes("application/json") &&
        (await response.json())?.ok === true) return ok();
  } catch {
    // Avoid leaking form details, upstream errors or response headers.
  }
  return fail(503, "Waitlist unavailable. Please try again shortly.");
}
