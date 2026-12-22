// Mobile menu, M-Pesa dialog and the contact form (which actually sends now).
const EMAIL = "info@mizaniconcept.org";
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${EMAIL}`;

// Hide the mobile give bar while the page's first buttons are on screen, so it never covers them
const giveBar = document.querySelector(".mobile-give");
const heroButtons = document.querySelector("main > section:first-child .btn-row");
if (giveBar && heroButtons) {
  const toggleGiveBar = () => {
    const r = heroButtons.getBoundingClientRect();
    const onScreen = r.top < innerHeight && r.bottom > 0;
    giveBar.classList.toggle("is-hidden", onScreen);
    giveBar.inert = onScreen;
  };
  addEventListener("scroll", toggleGiveBar, { passive: true });
  addEventListener("resize", toggleGiveBar);
  toggleGiveBar();
}

const menuBtn = document.querySelector(".menu-btn");
const nav = document.querySelector(".nav");
menuBtn?.addEventListener("click", () => {
  const open = menuBtn.getAttribute("aria-expanded") !== "true";
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  nav.classList.toggle("open", open);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuBtn?.getAttribute("aria-expanded") === "true") { menuBtn.click(); menuBtn.focus(); }
});

// M-Pesa giving dialog
const dialog = document.getElementById("mpesa");
document.querySelectorAll("[data-give]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const amt = btn.dataset.give;
    const label = dialog.querySelector("[data-amount]");
    if (label) label.textContent = amt ? `Amount to enter: ${amt}` : "Give any amount";
    dialog.showModal();
  })
);
dialog?.querySelector(".dialog-close")?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest("[data-close-dialog]")) dialog.close(); });
document.querySelectorAll("[data-copy]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied";
      setTimeout(() => (btn.textContent = "Copy"), 2000);
      announceCopy("Number copied");
    } catch {
      announceCopy("Copy failed, the number is shown above");
    }
  })
);

function announceCopy(msg) {
  const s = document.querySelector("[data-copy-status]");
  if (s) s.textContent = msg;
}

// Contact form: preselect audience from ?as=, then send to the Mizani inbox
const form = document.getElementById("contact-form");
if (form) {
  const as = new URLSearchParams(location.search).get("as");
  const select = form.querySelector("#role");
  if (as && select.querySelector(`option[value="${as}"]`)) select.value = as;
  const toggleMinor = () => {
    form.querySelector("#minor-note").hidden = select.value !== "youth";
    form.querySelector("#donor-note").hidden = select.value !== "donor";
  };
  select.addEventListener("change", toggleMinor);
  toggleMinor();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = form.querySelector(".form-status");
    const btn = form.querySelector("button[type=submit]");
    if (form.querySelector("[name=_honey]").value) return;
    const data = Object.fromEntries(new FormData(form));
    const roleText = select.options[select.selectedIndex].text;
    btn.disabled = true;
    btn.textContent = "Sending...";
    status.className = "form-status";
    status.textContent = "";
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, role: roleText, _subject: `Website enquiry: ${roleText}`, _template: "table", _captcha: "false" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === "false" || json.success === false) throw new Error(json.message || "Send failed");
      form.reset();
      toggleMinor();
      status.className = "form-status ok";
      status.innerHTML = 'Thank you. Your message has reached the Mizani team and we will reply within 3 working days. Meanwhile, you can <a href="/give">give $10 to fund a term</a> or <a href="https://wa.me/254724116694" rel="noopener">WhatsApp us</a>.';
    } catch {
      const body = encodeURIComponent(Object.entries(data).filter(([k]) => !k.startsWith("_")).map(([k, v]) => `${k}: ${v}`).join("\n"));
      status.className = "form-status err";
      status.innerHTML = `Sorry, the message did not send. Please <a href="mailto:${EMAIL}?subject=${encodeURIComponent("Website enquiry: " + roleText)}&body=${body}">email it to us instead</a> or WhatsApp +254 724 116694.`;
      status.tabIndex = -1;
      status.focus();
    } finally {
      btn.disabled = false;
      btn.textContent = "Send my message";
    }
  });
}

// Hero background video: plays only without reduced motion, and can be paused
const heroVideo = document.querySelector("[data-hero-video]");
const pauseBtn = document.querySelector(".hero-pause");
if (heroVideo) {
  const setLabel = () => {
    pauseBtn.setAttribute("aria-pressed", String(heroVideo.paused));
    pauseBtn.textContent = heroVideo.paused ? "Play background video" : "Pause background video";
  };
  if (pauseBtn) {
    pauseBtn.hidden = false;
    pauseBtn.addEventListener("click", () => (heroVideo.paused ? heroVideo.play().catch(() => {}) : heroVideo.pause()));
    heroVideo.addEventListener("play", setLabel);
    heroVideo.addEventListener("pause", setLabel);
    setLabel();
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) heroVideo.play().catch(() => {});
}

// Impact calculator on the Give page
const calc = document.querySelector("[data-calc]");
if (calc) {
  const input = calc.querySelector("#gift");
  const chips = calc.querySelectorAll(".chips button");
  const out = (sel) => document.querySelector(sel);
  const update = () => {
    const usd = Math.max(0, Math.round(Number(input.value) || 0));
    const students = Math.floor(usd / 10);
    out("[data-calc-students]").textContent = usd > 0 && usd < 10 ? `${usd * 10}%` : students.toLocaleString("en-US");
    out("[data-calc-label]").textContent = usd > 0 && usd < 10 ? "of one student's term" : students === 1 ? "student funded for a full term" : "students funded for a full term";
    out("[data-calc-pads]").textContent = Math.floor(usd / 15).toLocaleString("en-US");
    out("[data-calc-kes]").textContent = "KES " + (usd * 130).toLocaleString("en-KE");
    const giveBtn = out("[data-calc-give]");
    giveBtn.dataset.give = `KES ${(usd * 130).toLocaleString("en-KE")} (about $${usd})`;
    giveBtn.textContent = usd ? `Give $${usd} by M-Pesa` : "Give by M-Pesa";
    chips.forEach((c) => c.setAttribute("aria-pressed", String(Number(c.dataset.amount) === usd)));
  };
  input.addEventListener("input", update);
  chips.forEach((c) => c.addEventListener("click", () => { input.value = c.dataset.amount; update(); }));
  update();
}

// Small forms (newsletter signup) that post straight to the Mizani inbox
document.querySelectorAll("[data-quick-form]").forEach((f) =>
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (f._honey?.value) return;
    const status = f.querySelector(".form-status");
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(f)), _subject: f.dataset.subject, _captcha: "false" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === "false" || json.success === false) throw new Error("send failed");
      f.reset();
      status.textContent = f.dataset.done;
    } catch {
      status.textContent = "Sorry, that did not go through. Please email info@mizaniconcept.org.";
    } finally {
      btn.disabled = false;
    }
  })
);
