(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Footer year
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  // Mobile menu
  const toggle = $("#menuToggle");
  const nav = $("#nav");
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
    $$("a", nav).forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  // Reveal on scroll
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 3) * 80}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // Pairing demo
  // The pattern below is decorative. It is NOT a real Relay pairing token.
  const qrHost = $("#pairQr");
  const card = $("#pairCard");
  const timerEl = $("#pairTimer");
  const regenBtn = $("#pairRegen");
  const noteEl = $("#pairNote");
  const seg = $$(".seg button");

  if (qrHost && timerEl) {
    const GRID = 25;
    let lifetime = 120;
    let remaining = lifetime;
    let timerId = null;

    const rng = (seed) => () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isFinder = (x, y) => {
      const inBox = (ox, oy) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
      return inBox(0, 0) || inBox(GRID - 7, 0) || inBox(0, GRID - 7);
    };

    const finderCell = (x, y) => {
      const ox = x < 7 ? 0 : GRID - 7;
      const oy = y < 7 ? 0 : GRID - 7;
      const dx = x - ox;
      const dy = y - oy;
      const outer = dx === 0 || dx === 6 || dy === 0 || dy === 6;
      const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
      return outer || core;
    };

    const buildQr = () => {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      const rand = rng(seed);
      let rects = "";
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          let on;
          if (isFinder(x, y)) {
            on = finderCell(x, y);
          } else {
            on = rand() > 0.52;
          }
          if (on) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
        }
      }
      qrHost.innerHTML =
        `<svg viewBox="-1 -1 ${GRID + 2} ${GRID + 2}" role="img" aria-label="Demo QR pattern">` +
        `<g fill="#0b0f12" shape-rendering="crispEdges">${rects}</g></svg>`;
    };

    const fmt = (s) => {
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const sec = String(s % 60).padStart(2, "0");
      return `${m}:${sec}`;
    };

    const render = () => {
      timerEl.textContent = fmt(remaining);
      if (remaining <= 0) {
        qrHost.classList.add("expired");
        noteEl.textContent = "Expired. Regenerate to see a fresh code.";
      } else {
        qrHost.classList.remove("expired");
        noteEl.textContent = "Demo only. This card does not contain a real token.";
      }
    };

    const tick = () => {
      if (remaining > 0) remaining -= 1;
      render();
      if (remaining <= 0) stop();
    };

    const stop = () => {
      if (timerId) clearInterval(timerId);
      timerId = null;
    };

    const start = () => {
      stop();
      remaining = lifetime;
      buildQr();
      render();
      timerId = setInterval(tick, 1000);
    };

    seg.forEach((btn) => {
      btn.addEventListener("click", () => {
        seg.forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
        lifetime = Number(btn.dataset.secs) || 120;
        start();
      });
    });

    if (regenBtn) regenBtn.addEventListener("click", start);

    // Pause the countdown when the card is off screen
    if ("IntersectionObserver" in window) {
      const vis = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { if (!timerId && remaining > 0) timerId = setInterval(tick, 1000); }
          else stop();
        });
      });
      if (card) vis.observe(card);
    }

    start();
  }
})();
