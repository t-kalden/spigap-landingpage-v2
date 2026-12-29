// Keep the game open to everyone. Only an explicit form submission calls the API.
(() => {
  const button = $("join");
  const update = () =>
    (button.textContent = read("spot.joined")
      ? "On the SPIGap waitlist"
      : "Join the SPIGap waitlist");
  const confirm = () =>
    dialog(
      "You’re on the list",
      "<p>We’ll email you about early access to SPIGap.</p>",
    );
  update();
  button.addEventListener("click", () => {
    if (read("spot.joined")) return confirm();
    dialog(
      "SPIGap early access",
      `
      <p>The first 15 organizations on the waitlist get one free month of SPIGap Historical. We’ll confirm eligibility by email. One offer per organization.</p>
      <form id="wait">
        <label hidden>Keep blank<input name="website" autocomplete="off" tabindex="-1"></label>
        <label>Work email<input type="email" name="email" autocomplete="email" required maxlength="254" placeholder="you@company.com"></label>
        <label>Organization<input name="organization" autocomplete="organization" required maxlength="100" placeholder="Company name"></label>
        <label>Team<select required name="role">
          <option value="">Choose your team</option>
          <option>Publisher</option><option>Reseller</option><option>Agency</option><option>Other</option>
        </select></label>
        <label>Top priority<select required name="priority">
          <option value="">Choose one</option>
          <option>Reconciling reports</option><option>Tracing delivery drops</option><option>Mapping data sources</option>
          <option>Monitoring deal performance</option><option>Exploring SPIGap</option>
        </select></label>
        <p>SPIGap stores your details and uses Formspree for early access follow-up.</p>
        <div role="alert" id="notice"></div>
        <button class="cta">Join waitlist</button>
      </form>`,
    );
    const form = $("wait"),
      notice = $("notice"),
      submit = form.querySelector("button");
    if (!["spigap.com", "www.spigap.com"].includes(location.hostname)) {
      notice.textContent = "Preview only. Signups open on SPIGap.com.";
      submit.disabled = true;
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      notice.textContent = "";
      submit.disabled = true;
      submit.textContent = "Joining…";
      try {
        const r = await fetch("/api/waitlist", {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
          signal: AbortSignal.timeout(13000),
        });
        if (!r.ok || !(await r.json()).ok) throw Error("Request failed");
        save("spot.joined", true);
        update();
        if ($("walkthrough"))
          $("walkthrough").textContent = "You’re on the waitlist";
        if (form.isConnected && $("dialog").open) {
          $("details").innerHTML =
            '<h2 id="dialogTitle">You’re on the list</h2><p>We’ll email you about early access to SPIGap.</p>';
          $("close").focus();
        }
      } catch {
        notice.textContent =
          "We couldn’t confirm your signup. Check your email and organization, then try again.";
        submit.disabled = false;
        submit.textContent = "Join waitlist";
      }
    });
  });
})();
