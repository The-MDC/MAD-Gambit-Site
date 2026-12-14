/* getmadg.com 2.0: the story studio and the chapter rail.
   The studio prices one made-up storyline with illustrative numbers. The fee split comes from the
   shared calc.js (a line-for-line port of splitFee in the engine), so the rake shown is the real rule. */
import { splitFee } from "/calc.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const usd = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: n < 1000 ? 2 : 0, maximumFractionDigits: n < 1000 ? 2 : 0 });

/* ── Studio ── */
const root = document.querySelector("[data-studio]");
if (root) {
  // hour, price the claim is true (0..1), cumulative volume ($), volatility (0..1), conviction (0..1)
  const BEATS = [
    { h: 0, p: 0.5, v: 0, s: 0.18, c: 0.12 },
    { h: 6, p: 0.34, v: 4200, s: 0.56, c: 0.38 },
    { h: 18, p: 0.41, v: 9800, s: 0.44, c: 0.47 },
    { h: 30, p: 0.11, v: 31500, s: 0.92, c: 0.81 },
    { h: 72, p: 0.62, v: 52000, s: 0.36, c: 0.64 },
  ];
  const H = 72, W = 1000, TOP = 18, BOT = 342;
  const xOf = (h) => (h / H) * W;
  const yOf = (p) => BOT - p * (BOT - TOP);
  const lerp = (a, b, t) => a + (b - a) * t;
  // a smooth path through the beats, sampled hourly with a small deterministic wobble
  const samples = [];
  for (let h = 0; h <= H; h += 0.5) {
    let i = 0;
    while (i < BEATS.length - 2 && h > BEATS[i + 1].h) i++;
    const a = BEATS[i], b = BEATS[i + 1];
    const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
    const e = t * t * (3 - 2 * t);
    const wobble = Math.sin(h * 1.7) * 0.012 * (1 + lerp(a.s, b.s, e));
    samples.push({ h, p: Math.min(0.98, Math.max(0.02, lerp(a.p, b.p, e) + (t > 0 && t < 1 ? wobble : 0))) });
  }
  const state = (h) => {
    let i = 0;
    while (i < BEATS.length - 2 && h > BEATS[i + 1].h) i++;
    const a = BEATS[i], b = BEATS[i + 1];
    const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
    const e = t * t * (3 - 2 * t);
    return { v: lerp(a.v, b.v, t), s: lerp(a.s, b.s, e), c: lerp(a.c, b.c, e), beat: h >= b.h ? i + 1 : i };
  };

  const $ = (sel) => root.querySelector(sel);
  const line = $("[data-s-line]"), fill = $("[data-s-fill]"), dot = $("[data-s-dot]");
  const range = $("[data-s-range]"), hourOut = $("[data-s-hour]"), play = $("[data-s-play]");
  const out = { price: $("[data-s-price]"), vol: $("[data-s-vol]"), fee: $("[data-s-fee]"), creator: $("[data-s-creator]") };
  const beats = [...root.querySelectorAll("[data-beat]")];
  const dials = { vol: $('[data-s-dial="vol"]'), conv: $('[data-s-dial="conv"]') };
  const setDial = (el, f) => {
    el.querySelector(".dial__arc").style.strokeDashoffset = String(100 - f * 100);
    el.querySelector(".dial__needle").style.transform = `rotate(${(f - 0.5) * 180}deg)`;
  };
  let lastBeat = -1;

  function render(h) {
    const pts = samples.filter((s) => s.h <= h);
    if (!pts.length) pts.push(samples[0]);
    const d = pts.map((s, i) => `${i ? "L" : "M"}${xOf(s.h).toFixed(1)} ${yOf(s.p).toFixed(1)}`).join("");
    const end = pts[pts.length - 1];
    line.setAttribute("d", d);
    fill.setAttribute("d", `${d}L${xOf(end.h).toFixed(1)} 360L0 360Z`);
    dot.setAttribute("cx", xOf(end.h).toFixed(1));
    dot.setAttribute("cy", yOf(end.p).toFixed(1));
    const st = state(h);
    const split = splitFee(st.v, 2880);
    out.price.textContent = `${Math.round(end.p * 100)}¢`;
    out.vol.textContent = usd(Math.round(st.v));
    out.fee.textContent = usd(split.grossFee);
    out.creator.textContent = usd(split.creatorCut);
    setDial(dials.vol, st.s);
    setDial(dials.conv, st.c);
    root.classList.toggle("is-past-close", h >= 30);
    const label = `Hour ${Math.round(h)}`;
    hourOut.textContent = label;
    range.setAttribute("aria-valuetext", `${label}: price ${Math.round(end.p * 100)} cents`);
    if (st.beat !== lastBeat) {
      beats.forEach((b, i) => b.classList.toggle("is-on", i <= st.beat));
      beats.forEach((b, i) => b.classList.toggle("is-now", i === st.beat));
      lastBeat = st.beat;
    }
  }

  const fromRange = () => (Number(range.value) / 1000) * H;
  range.addEventListener("input", () => { stop(); render(fromRange()); });

  let raf = 0, t0 = 0, start = 0;
  const DURATION = 9000;
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; play.textContent = "Play the story"; play.setAttribute("aria-pressed", "false"); }
  function tick(now) {
    const f = Math.min(1, start + (now - t0) / DURATION);
    range.value = String(Math.round(f * 1000));
    render(f * H);
    if (f < 1) raf = requestAnimationFrame(tick); else stop();
  }
  play.addEventListener("click", () => {
    if (raf) { stop(); return; }
    if (reduce.matches) { range.value = "1000"; render(H); return; }
    start = Number(range.value) >= 1000 ? 0 : Number(range.value) / 1000;
    t0 = performance.now();
    play.textContent = "Pause";
    play.setAttribute("aria-pressed", "true");
    raf = requestAnimationFrame(tick);
  });
  play.setAttribute("aria-pressed", "false");

  // one orchestrated moment: the story plays itself once, the first time the console is in view
  if (!reduce.matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); if (Number(range.value) === 0) play.click(); }
    }, { threshold: 0.55 });
    io.observe(root);
  }
  render(0);
}

/* ── Chapter rail: marks the chapter in view ── */
const rail = document.querySelector("[data-rail]");
if (rail) {
  const links = [...rail.querySelectorAll("[data-rail-link]")];
  const marks = [...document.querySelectorAll("[data-chapter]")];
  const setActive = (n) => links.forEach((a) => {
    const on = a.dataset.railLink === String(n);
    a.classList.toggle("is-on", on);
    if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  });
  let queued = false;
  const update = () => {
    queued = false;
    let best = null;
    for (const m of marks) if (m.getBoundingClientRect().top < window.innerHeight * 0.5) best = m;
    setActive(best ? best.dataset.chapter : 0);
    rail.classList.toggle("is-shown", !!best);
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}
