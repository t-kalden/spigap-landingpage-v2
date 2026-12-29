"use strict";
// Each row is [category, first term, equivalent term, explanation, mismatch, explanation].
const Puzzle = (() => {
  const fields = {
    device: ["Screen", "CTV", "Connected TV", "CTV is short for connected TV."],
    duration: [
      "Ad length",
      "30 seconds",
      "00:30",
      "Both mean a 30-second spot.",
    ],
    length: ["Ad length", "15 seconds", "00:15", "Both mean a 15-second spot."],
    platform: [
      "Buyer platform",
      "DV360",
      "Display & Video 360",
      "Both names identify the same buying platform.",
    ],
    zone: [
      "Window start",
      "00:00 UTC",
      "19:00 EST prior day",
      "Midnight UTC is 7 pm EST the previous day.",
      "00:00 EST",
      "Midnight EST is five hours after midnight UTC. Align the reporting windows.",
    ],
    start: [
      "Window start",
      "14:00 UTC",
      "09:00 EST",
      "These represent the same instant.",
      "10:00 EST",
      "10 am EST is 15:00 UTC. That shifts the start by one hour.",
    ],
    period: [
      "Window",
      "60 minutes",
      "1 hour",
      "Both windows are one hour long.",
    ],
    pricing: [
      "Rate basis",
      "CPM",
      "Per 1,000 imps",
      "CPM is a price per thousand impressions.",
      "Per click",
      "CPM prices impressions. CPC prices clicks. Compare the same basis.",
    ],
    currency: [
      "Currency",
      "USD",
      "US dollars",
      "USD means US dollars.",
      "CAD",
      "A dollar sign can mean two currencies. Convert to the same one first.",
    ],
    money: [
      "Cost field",
      "Media cost",
      "Media only",
      "Both exclude extra fees.",
      "Media + fees",
      "One side includes fees. Compare media cost on both sides before disputing the gap.",
    ],
    country: [
      "Country",
      "US",
      "United States",
      "US is the two-letter country code for the United States.",
    ],
    market: [
      "Deal type",
      "PMP",
      "Private marketplace",
      "PMP stands for private marketplace.",
      "Open auction",
      "An open auction can include inventory outside this private deal. Filter by deal ID.",
    ],
    seat: [
      "Buyer seat",
      "Seat 081",
      "Seat 081",
      "Both reports select the same buyer seat.",
      "Seat 018",
      "The seat IDs differ. A buyer may use more than one seat.",
    ],
    video: [
      "Video event",
      "Third quartile",
      "75% played",
      "Both mark 75% progress through the video.",
      "Video complete",
      "Reaching 75% and completing the video are separate events.",
    ],
    video2: [
      "Video event",
      "Midpoint",
      "50% played",
      "Both mark the halfway point.",
      "First quartile",
      "One event fires halfway through the video. The other fires at 25%.",
    ],
    auction: [
      "Counted event",
      "Auction wins",
      "Winning bids",
      "Both count winning bids in this auction.",
      "Billable imps",
      "A win can happen before an impression becomes billable. Check the billing event.",
    ],
    win: [
      "Notice",
      "Win notice",
      "nurl",
      "In OpenRTB, nurl is the win notice URL.",
      "burl",
      "In OpenRTB, burl is the billing notice. A win notice uses nurl.",
    ],
    bid: [
      "Counted event",
      "Bids submitted",
      "Bids sent",
      "Both count bids the buyer sent.",
      "Bid requests",
      "A request may receive no bid. Requests and bids count different stages.",
    ],
    cut: [
      "Data through",
      "12:30 UTC",
      "07:30 EST",
      "Both are the same cutoff in different zones.",
      "06:00 EST",
      "06:00 EST is 11:00 UTC. This export ends before the noon UTC launch.",
    ],
    supply: [
      "Seller role",
      "DIRECT",
      "Direct seller",
      "Both indicate a direct seller relationship.",
      "RESELLER",
      "DIRECT and RESELLER describe different selling relationships. Check the account and supply path.",
    ],
    scope: [
      "Impression scope",
      "All served",
      "All served imps",
      "Both include the full served population.",
      "Viewable only",
      "Viewable impressions are a subset of served impressions. Match the eligibility filter.",
    ],
    grouping: [
      "Grouping",
      "Deal ID",
      "By deal",
      "Both group rows by deal.",
      "Line item",
      "One line item can span several deals. Compare both reports at the same level.",
    ],
    tracking: [
      "Identifier",
      "Bid ID",
      "bid.id",
      "Both identify a bid.",
      "imp.id",
      "In OpenRTB, bid.id identifies a bid. The imp.id identifies an impression opportunity.",
    ],
    dedup: [
      "Counting rule",
      "Unique auctions",
      "Distinct auction IDs",
      "Both count each auction ID once in this export.",
      "All log rows",
      "One auction may have several rows. Deduplicate both reports on the same key.",
    ],
    billing: [
      "Notice",
      "Billing notice",
      "burl",
      "In OpenRTB, burl is the billing notice URL.",
      "nurl",
      "In OpenRTB, nurl signals a win. Billing uses burl.",
    ],
  };
  const pools = [
    [
      ["12K apart", "auction"],
      ["18K apart", "bid"],
      ["8K apart", "scope"],
    ],
    [
      ["$9,600 apart", "money"],
      ["Rate mismatch", "pricing"],
      ["$7,500 apart", "currency"],
      ["Deal mismatch", "market"],
    ],
    [
      ["60K apart", "zone"],
      ["Noon UTC launch", "cut"],
      ["45K apart", "start"],
    ],
    [
      ["Playback gap", "video"],
      ["Deal mismatch", "seat"],
      ["Playback gap", "video2"],
      ["Supply gap", "supply"],
    ],
    [
      ["Notice mismatch", "win"],
      ["Join failed", "tracking"],
      ["Count mismatch", "dedup"],
      ["Revenue gap", "grouping"],
      ["Notice mismatch", "billing"],
    ],
  ];
  const matches = [
    [
      "device",
      "duration",
      "pricing",
      "platform",
      "country",
      "market",
      "currency",
    ],
    [
      "country",
      "device",
      "platform",
      "duration",
      "market",
      "pricing",
      "currency",
      "money",
    ],
    ["platform", "seat", "device", "period", "market", "country", "pricing"],
    [
      "pricing",
      "platform",
      "currency",
      "device",
      "zone",
      "market",
      "length",
      "start",
    ],
    [
      "market",
      "platform",
      "video",
      "money",
      "pricing",
      "zone",
      "start",
      "supply",
      "device",
    ],
  ];
  function weekOf(date) {
    const et = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/New_York",
    }).format(date);
    const day = new Date(et + "T12:00:00Z");
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    return day.toISOString().slice(0, 10);
  }
  function make(week) {
    const w = Math.floor(
      (Date.parse(week + "T00:00:00Z") - Date.parse("2026-12-28T00:00:00Z")) /
        604800000,
    );
    let seed = Number(week.replaceAll("-", "")) + 337;
    const rand = (k) => (seed = (seed * 48271) % 2147483647) % k;
    const shuffle = (list) => {
      for (let k = list.length - 1; k > 0; k--) {
        const j = rand(k + 1);
        [list[k], list[j]] = [list[j], list[k]];
      }
      return list;
    };
    const slots = shuffle([0, 1, 2, 3]);
    slots.push((slots[3] + 1 + rand(3)) % 4);
    return pools.map((pool, i) => {
      const [title, id] = pool[((w % pool.length) + pool.length) % pool.length];
      const rows = [],
        used = new Set([fields[id][0]]);
      for (const key of shuffle(matches[i].slice())) {
        const [label, left, right, reason] = fields[key];
        if (used.has(label)) continue;
        used.add(label);
        rows.push({ label, left, right, reason, bad: false });
        if (rows.length === 3) break;
      }
      const [label, left, , , right, reason] = fields[id];
      rows.splice(slots[i], 0, { label, left, right, reason, bad: true });
      return { title, rows };
    });
  }
  return { make, weekOf };
})();
