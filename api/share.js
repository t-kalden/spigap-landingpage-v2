// Public challenge targets, never a leaderboard claim. Do not use query data
// for a player identity, a verified result, or a user-supplied destination.
const play = "https://www.spigap.com/play";

function challenge(query) {
  const target = new URL(play);
  if (query.get("mode") === "iq") {
    target.searchParams.set("mode", "iq");
    const beat = query.get("beat");
    let title = "Play Bid IQ";
    if (/^\d{1,3}$/.test(beat) && Number(beat) <= 600) {
      const points = Number(beat);
      target.searchParams.set("beat", points);
      title = points === 600
        ? "Can you match 600 points in Bid IQ?"
        : `Can you beat ${points} points in Bid IQ?`;
    }
    return { target, title, description: "Five ad ops cases. Test your knowledge and challenge your team." };
  }

  const week = query.get("week");
  const race = query.get("race");
  let title = "Play Spot the Gap";
  if (/^\d{4}-\d{2}-\d{2}$/.test(week) && /^\d{1,7}$/.test(race) &&
      Number(race) > 0 && Number(race) <= 8640000) {
    const date = new Date(week + "T12:00:00Z");
    if (date.getUTCDay() === 1 && date.toISOString().startsWith(week)) {
      target.searchParams.set("week", week);
      target.searchParams.set("race", Number(race));
      const edition = date.toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
      });
      title = `Spot the Gap · ${edition} · Can you beat ${(Number(race) / 10).toFixed(1)}s?`;
    }
  }
  return { target, title, description: "Find the mismatch in five timed ad ops cases. A new challenge every Monday." };
}

export default function share(req, res) {
  if (!["HEAD", "GET"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const { target, title, description } = challenge(new URL(req.url, play).searchParams);
  // The only dynamic URL parameters are canonical numbers, an ISO date or
  // the literal mode=iq. Keep link previews distinct for different targets.
  const destination = target.href.replaceAll("&", "&amp;");
  const canonical = play + "/challenge" + target.search.replaceAll("&", "&amp;");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.status(200);
  if (req.method === "HEAD") return res.end();
  return res.end(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | SPIGap</title>
<meta property="og:site_name" content="SPIGap">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://www.spigap.com/spot-the-gap/SPIGap-Dashboard.png">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="920">
<meta property="og:image:alt" content="The SPIGap dashboard showing delivery trends with demo data.">
</head>
<body>
<a id="play" href="${destination}">${title}</a>
<script>location.replace(document.getElementById("play").href)</script>
</body>
</html>`);
}
