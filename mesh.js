/* madgambit.io — the live mesh.
 * A standalone port of the app's Octavian creature (verify/components/octavian-creature.tsx,
 * verify/lib/octavian-state.ts): twenty platform subsystems as fireflies on one Fibonacci sphere,
 * joined by edges that carry travelling pulses. Drag to turn it, tap a light to read it, poke it
 * and it gets agitated, leave it and it settles. Node text comes from verify/lib/node-registry.ts
 * (badge, headline and the canonical stat line only; stats that carry proprietary exponents or
 * unverified comparisons are left out). On this page the glow is ambient: inside the app it also
 * follows the viewer's own session streak. No network, no storage. */
(function () {
  "use strict";
  var cv = document.getElementById("mesh-canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var DATA = [{"id":"fee-waterfall","b":"FEE","h":"THE PRICE OF CERTAINTY","s":"1.88% flat · every market","e":0.8,"soon":false},{"id":"tokenomics","b":"$MADx","h":"EIGHTS ALL THE WAY DOWN","s":"Mint-on-purchase, capped · Furnace burn ≤ 4.9% / 30d","e":1.0,"soon":false},{"id":"staking","b":"TIERS","h":"CONVICTION COMPOUNDS","s":"Bronze 8.8% → MAD Tier 38.8% base","e":0.7,"soon":false},{"id":"shield","b":"SHIELD","h":"DIGNITY NOT SAFETY","s":"","e":0.7,"soon":false},{"id":"garch","b":"σ","h":"AMPLIFIED NOT DETONATED","s":"","e":0.85,"soon":false},{"id":"zliar","b":"Z-LIAR","h":"THE NEEDLE KNOWS","s":"5 bands · STRAIGHT SHOOTER → TOTAL FABRICATION","e":0.9,"soon":false},{"id":"vrs","b":"STREAK","h":"FIBONACCI SEES YOU","s":"Fibonacci streaks: 5, 8, 13, 21, 34","e":0.95,"soon":false},{"id":"madconv","b":"ENGINE","h":"TIME BEATS CAPITAL","s":"","e":0.8,"soon":false},{"id":"markets-all","b":"MARKETS","h":"FIVE WAYS TO BE RIGHT","s":"First-match cascade · perp closes never","e":0.4,"soon":false},{"id":"wallet","b":"WALLET","h":"YOUR $MADx LIVES HERE","s":"","e":0.8,"soon":false},{"id":"profile","b":"YOU","h":"YOUR CONVICTION RECORD","s":"","e":0.7,"soon":false},{"id":"market-plus","b":"CREATE","h":"MINT YOUR OWN MARKET","s":"","e":0.8,"soon":false},{"id":"gossip-cop","b":"SOON","h":"GOSSIP-COP™","s":"Perp family 2 · writes off, never dies","e":0.293,"soon":true},{"id":"perp-epiphanies","b":"SOON","h":"LAWS HOLD FOREVER","s":"Perp family 3 · no closing date","e":0.27,"soon":true},{"id":"ticker-legend","b":"TICKER","h":"THREE FEEDS, ONE TAP","s":"Double-tap to cycle · sacred gesture","e":0.65,"soon":false},{"id":"market-preview","b":"HEAT","h":"THIS ONE'S WARMING UP","s":"Heat = 5-signal composite","e":0.6,"soon":false},{"id":"beta-gate","b":"BETA","h":"RESERVE YOUR SEAT","s":"","e":0.5,"soon":false},{"id":"intel","b":"INTEL","h":"THE PLATFORM, LIVE","s":"","e":0.55,"soon":false},{"id":"team","b":"TEAM","h":"THE MAD FEW","s":"MAD GAMBIT LLC · New Mexico","e":0.4,"soon":false},{"id":"legal-lite","b":"LEGAL","h":"THE FINE PRINT","s":"Beta software · not financial advice","e":0.15,"soon":false}];
  var N = DATA.length;
  var TAU = Math.PI * 2;
  var mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  var still = mqReduce.matches;
  mqReduce.addEventListener && mqReduce.addEventListener("change", function (e) { still = e.matches; });

  function seedOf(id) {
    var h = 2166136261;
    for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }
  var seeds = DATA.map(function (d) { return seedOf(d.id); });

  // Fibonacci sphere, edges at three steps, as in the app.
  var base = [], golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = golden * i;
    base.push({ x: Math.cos(th) * r, y: y, z: Math.sin(th) * r });
  }
  var edges = [];
  base.forEach(function (_, i) {
    [1, 5, 9].forEach(function (d) { edges.push([i, (i + d) % N, ((i * 7 + d * 13) % 100) / 100]); });
  });

  // Mood: prods raise a tier (0..2); the tier eases and decays on its own.
  var PALETTES = [
    ["#E8B84B", "#2DD4A7", "#22D3EE", "#3B82F6", "#7C6CF0"],
    ["#F5D033", "#4ADE80", "#22D3EE", "#f6d378", "#34D399"],
    ["#FBBF24", "#FB923C", "#F97316", "#f5242a", "#FCD34D"]
  ];
  var SPIN = [0.0009, 0.0009 * 2.4, 0.0009 * 4.2];
  var mood = { prods: 0, lastAt: -Infinity, tier: 0, flee: 0 };
  var orbit = { yaw: 0, pitch: 0 };
  var selected = 0;

  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function colour(i, tier) {
    var c = Math.max(0, Math.min(2, tier)), lo = Math.floor(c), hi = Math.min(2, lo + 1), f = c - lo;
    var a = rgb(PALETTES[lo][i % 5]), b = rgb(PALETTES[hi][i % 5]);
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * f) + ", " + Math.round(a[1] + (b[1] - a[1]) * f) + ", " + Math.round(a[2] + (b[2] - a[2]) * f) + ")";
  }
  function spin(tier) {
    var c = Math.max(0, Math.min(2, tier)), lo = Math.floor(c), hi = Math.min(2, lo + 1);
    return SPIN[lo] + (SPIN[hi] - SPIN[lo]) * (c - lo);
  }
  function offset(i, t, amount) {
    if (amount <= 0) return { dx: 0, dy: 0, dz: 0 };
    var s = seeds[i], p = s * TAU;
    function drift(fa, fb, ph) { return 0.62 * Math.sin(t * fa + p + ph) + 0.38 * Math.sin(t * fb + p * 1.7 + ph); }
    var cycle = 5200 + s * 6800, phase = ((t + s * 9000) % cycle) / cycle;
    var ease = phase > 0.82 ? Math.sin(((phase - 0.82) / 0.18) * Math.PI) : 0;
    var a = amount * (1 + ease * ease * 1.7);
    return { dx: drift(0.00061, 0.00097, 0) * a, dy: drift(0.00073, 0.00041, 2.1) * a, dz: drift(0.00052, 0.00088, 4.3) * a };
  }
  function activity(i, t) {
    var s = seeds[i];
    var wander = 0.5 + 0.30 * Math.sin(t * 0.00085 + s * TAU) + 0.20 * Math.sin(t * 0.00053 + s * 7.7);
    var heat = Math.min(1, mood.prods / 8) * 0.6 + 0.12; // ambient here; session streak in the app
    return Math.max(0, Math.min(1, DATA[i].e * (0.55 + 0.45 * wander) + heat * 0.35 * (0.6 + 0.4 * s)));
  }

  function css(name, fb) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fb;
  }
  function firefly(x, y, r, color, energy, seed, depth) {
    var bloomR = r * (1.8 + seed) * (0.7 + 0.5 * energy);
    var fade = color.replace("rgb(", "rgba(").replace(")", ", 0)");
    var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(0.01, bloomR));
    g.addColorStop(0, color); g.addColorStop(0.28, color); g.addColorStop(1, fade);
    ctx.globalAlpha = (0.16 + 0.30 * energy) * depth; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, bloomR, 0, TAU); ctx.fill();
    if (!still) {
      var reach = r * (1.5 + seed * 1.6) * (0.5 + 0.9 * energy), rot = seed * Math.PI;
      ctx.globalAlpha = (0.30 + 0.45 * energy) * depth; ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.35, r * 0.30); ctx.beginPath();
      for (var k = 0; k < 4; k++) {
        var a = rot + (k * Math.PI) / 2, len = k % 2 === 0 ? reach : reach * 0.55;
        ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, 0.55 + 0.45 * energy) * depth; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.4, r * (0.62 + 0.28 * energy)), 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  var hits = [];
  function draw(t) {
    var rect = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    var gold = css("--gold-hi", "#f6d378");
    var now = performance.now();
    if (mood.prods > 0 && now - mood.lastAt > 18000) { mood.prods -= 1; mood.lastAt += 9000; }
    var targetTier = mood.prods >= 4 ? 2 : mood.prods >= 2 ? 1 : 0;
    mood.tier += (targetTier - mood.tier) * 0.02;
    mood.flee *= 0.965;
    if (!still) orbit.yaw += spin(mood.tier);
    var yaw = orbit.yaw + (still ? 0 : mood.flee);
    var pitch = -0.24 + (still ? 0 : 0.14 * Math.sin(t * 0.00028)) - 0.32 * (mood.tier / 2) + orbit.pitch;
    var R = Math.min(w, h) * (0.5 / 1.91) * (1 - 0.05 * mood.tier), scale = R / 28.8;
    var cy = Math.cos(pitch), sy = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
    function project(p) {
      var x1 = p.x * cyw - p.z * syw, z1 = p.x * syw + p.z * cyw;
      var y2 = p.y * cy - z1 * sy, z2 = p.y * sy + z1 * cy, k = 1 / (2.4 + z2 * 0.55);
      return { x: w / 2 + x1 * R * 2.4 * k, y: h / 2 + y2 * R * 2.4 * k, k: k, z: z2 };
    }
    var swarm = still ? 0 : 0.035 + 0.03 * (mood.tier / 2);
    var pts = base.map(function (p, i) { var o = offset(i, t, swarm); return project({ x: p.x + o.dx, y: p.y + o.dy, z: p.z + o.dz }); });
    hits = pts.map(function (p, i) { return { i: i, x: p.x, y: p.y, r: Math.max(10, 16 * p.k * 2) }; });

    var halo = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R * 1.9);
    halo.addColorStop(0, gold + "2e"); halo.addColorStop(0.5, gold + "14"); halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 0.0009); ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;

    var tint = colour(3, mood.tier), agit = mood.tier / 2;
    var breath = still ? 1 : 1 + 0.014 * Math.sin(t * 0.0016) + 0.012 * agit * Math.sin(t * 0.009), Rb = R * breath;
    var body = ctx.createRadialGradient(w / 2 - Rb * 0.28, h / 2 - Rb * 0.34, Rb * 0.05, w / 2, h / 2, Rb * 1.04);
    body.addColorStop(0, "rgba(255,255,255,0.11)"); body.addColorStop(0.55, "rgba(255,255,255,0.025)"); body.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(w / 2, h / 2, Rb * 1.04, 0, TAU); ctx.fill();
    ctx.strokeStyle = tint; ctx.globalAlpha = 0.2 + 0.14 * agit; ctx.lineWidth = 1.2 * scale; ctx.shadowBlur = 10 * scale; ctx.shadowColor = tint;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, Rb, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;

    edges.map(function (e) { return { e: e, z: (pts[e[0]].z + pts[e[1]].z) / 2 }; })
      .sort(function (a, b) { return b.z - a.z; })
      .forEach(function (o) {
        var e = o.e, pa = pts[e[0]], pb = pts[e[1]], depth = Math.max(0.08, Math.min(1, (pa.k + pb.k) * 1.1));
        var col = colour(e[0], mood.tier);
        ctx.strokeStyle = col; ctx.globalAlpha = (0.18 + 0.1 * agit) * depth; ctx.lineWidth = 0.9 * scale; ctx.shadowBlur = 3 * scale; ctx.shadowColor = col;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); ctx.shadowBlur = 0;
        var u = (((t * 0.00016 + e[2]) % 1) + 1) % 1, px = pa.x + (pb.x - pa.x) * u, py = pa.y + (pb.y - pa.y) * u;
        var pc = mood.tier > 0.6 ? tint : gold;
        ctx.globalAlpha = 0.8 * depth; ctx.fillStyle = pc; ctx.shadowBlur = 9 * scale; ctx.shadowColor = pc;
        ctx.beginPath(); ctx.arc(px, py, (1.3 * depth + 0.5) * scale, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      });

    pts.map(function (p, i) { return { p: p, i: i }; })
      .sort(function (a, b) { return b.p.z - a.p.z; })
      .forEach(function (o) {
        var p = o.p, i = o.i, seed = seeds[i], energy = still ? 0.55 : activity(i, t), sel = i === selected;
        var r = (sel ? 4.4 : 3.1) * (0.78 + seed * 0.62) * scale * Math.max(0.45, p.k * 2.3);
        firefly(p.x, p.y, r, colour(i, mood.tier), energy, seed, Math.max(0.3, Math.min(1, p.k * 2.4)));
        if (sel) {
          ctx.strokeStyle = gold; ctx.lineWidth = 1.2 * scale; ctx.beginPath();
          ctx.arc(p.x, p.y, r + (5 + Math.sin(t * 0.004) * 1.6) * scale, 0, TAU); ctx.stroke();
        }
        if (sel || p.k > 0.47) {
          ctx.globalAlpha = sel ? 1 : Math.min(1, (p.k - 0.44) * 12);
          ctx.font = "800 " + Math.max(8, Math.min(11, 7.5 * scale)) + "px ui-monospace, Menlo, Consolas, monospace";
          ctx.fillStyle = sel ? gold : "#9aa3b7"; ctx.textAlign = "center";
          ctx.fillText(DATA[i].b, p.x, p.y - r - 5 * scale); ctx.globalAlpha = 1;
        }
      });
  }

  // Loop runs only while the section is on screen and the tab is visible.
  var raf = 0, onScreen = false;
  function frame(t) { draw(t); raf = requestAnimationFrame(frame); }
  function sync() {
    var want = onScreen && !document.hidden;
    if (want && !raf) raf = requestAnimationFrame(frame);
    if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(cv);
  } else { onScreen = true; }
  document.addEventListener("visibilitychange", sync);
  sync();
  draw(performance.now());

  // Reading panel and the keyboard-reachable node list.
  var info = document.getElementById("mesh-info");
  var list = document.getElementById("mesh-nodes");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function render() {
    var d = DATA[selected];
    info.textContent = "";
    info.appendChild(el("span", "mb", d.b));
    info.appendChild(el("h3", "", d.h));
    if (d.s) info.appendChild(el("p", "ms", d.s));
    var chip = d.soon ? el("span", "chip s-plan", "Planned") : el("span", "chip s-impl", "In the app");
    var row = el("div", "mesh-chip"); row.appendChild(chip); info.appendChild(row);
    var step = el("div", "mesh-step");
    var prev = el("button", "btn sm", "‹ Previous"), next = el("button", "btn sm", "Next ›");
    prev.type = next.type = "button";
    prev.addEventListener("click", function () { select((selected + N - 1) % N); });
    next.addEventListener("click", function () { select((selected + 1) % N); });
    step.appendChild(prev); step.appendChild(next); info.appendChild(step);
    Array.prototype.forEach.call(list.children, function (li, i) {
      li.firstChild.setAttribute("aria-pressed", i === selected ? "true" : "false");
    });
  }
  function select(i) { selected = i; render(); if (still) draw(performance.now()); }
  DATA.forEach(function (d, i) {
    var li = document.createElement("li"), b = el("button", "", d.b);
    b.type = "button"; b.title = d.h; b.addEventListener("click", function () { select(i); });
    li.appendChild(b); list.appendChild(li);
  });
  render();

  // Pointer: drag turns, tap selects, every completed gesture is a poke. Vertical swipes scroll the page.
  var drag = null;
  cv.addEventListener("pointerdown", function (e) {
    cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.style.cursor = "grabbing";
  });
  cv.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    orbit.yaw += dx * 0.004; orbit.pitch = Math.max(-1.2, Math.min(1.2, orbit.pitch + dy * 0.004));
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (still) draw(performance.now());
  });
  function end(e, cancelled) {
    if (!drag) return;
    var d = drag; drag = null; cv.style.cursor = "grab";
    if (cancelled) return;
    if (d.moved < 6) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = -1, bd = Infinity;
      hits.forEach(function (n) { var dd = Math.hypot(n.x - x, n.y - y); if (dd < n.r && dd < bd) { bd = dd; best = n.i; } });
      if (best >= 0) select(best);
    }
    mood.prods = Math.min(mood.prods + 1, 8); mood.lastAt = performance.now(); mood.flee += Math.PI / 3;
  }
  cv.addEventListener("pointerup", function (e) { end(e, false); });
  cv.addEventListener("pointercancel", function (e) { end(e, true); });
})();
