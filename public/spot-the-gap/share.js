"use strict";
// Sharing is independent of posting a score or joining the waitlist. Build
// the public URL from scratch so an entry ID or form field can't travel with it.
const ChallengeShare = (() => {
  function attach(copy, { iq, total, week }) {
    const target = new URL("https://www.spigap.com/play/challenge");
    if (iq) {
      target.searchParams.set("mode", "iq");
      if (Number.isInteger(total) && total >= 0 && total <= 600)
        target.searchParams.set("beat", total);
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(week) &&
               Number.isInteger(total) && total > 0 && total <= 8640000) {
      target.searchParams.set("week", week);
      target.searchParams.set("race", total);
    }

    // LinkedIn generates its own preview from the shared URL. The player
    // chooses whether to publish in LinkedIn. Copy challenge works separately.
    const composer = new URL("https://www.linkedin.com/sharing/share-offsite/");
    composer.searchParams.set("url", target.href);
    const link = document.createElement("a");
    link.id = "share-linkedin";
    link.className = "cta";
    link.href = composer.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Share on LinkedIn";
    link.setAttribute("aria-label", "Share on LinkedIn (opens in a new tab)");
    copy.before(link);
  }
  return { attach };
})();
