/*
 * The MADHAT'r concierge, on every page of getmadg.com and madg.fun (founder ask, 2026-12-14).
 *
 * A floating MADHAT'r that can be dragged anywhere with a finger, a pen or a mouse, and that opens the real
 * concierge from the app (madg.markets/embed/concierge) in a panel. Written in plain ES5 with Pointer Events, touch
 * and mouse fallbacks so it runs on devices back to about 2016 (iOS 12, Android 7, old desktops).
 * The app only lets getmadg.com and madg.fun frame that path. The panel is created on the first tap, so the
 * iframe costs nothing until someone wants him.
 */
(function () {
  "use strict";
  if (window.__madhatr || window.self !== window.top) return; // once per page, never inside the deck iframes
  window.__madhatr = true;

  var APP = "https://madg.markets";
  var SRC = APP + "/embed/concierge";
  var KEY = "madhatr-pos-v1";
  var SIZE = 64;              // button: 64px, above the 44px minimum touch target
  var MARGIN = 10;
  var doc = document, win = window;
  var reduce = win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = [
    ".mh-fab{position:fixed;left:0;top:0;z-index:2147483000;width:" + SIZE + "px;height:" + (SIZE + 6) + "px;padding:0;margin:0;border:0;background:transparent;cursor:grab;",
    "-webkit-tap-highlight-color:transparent;touch-action:none;-ms-touch-action:none;-webkit-user-select:none;user-select:none;will-change:transform}",
    ".mh-fab:active{cursor:grabbing}",
    ".mh-fab img{display:block;width:100%;height:100%;-webkit-filter:drop-shadow(0 6px 12px rgba(0,0,0,.6));filter:drop-shadow(0 6px 12px rgba(0,0,0,.6));pointer-events:none}",
    ".mh-fab:focus{outline:2px solid #f6d378;outline-offset:3px;border-radius:12px}",
    ".mh-fab.mh-bob img{-webkit-animation:mh-bob 3.2s ease-in-out infinite;animation:mh-bob 3.2s ease-in-out infinite}",
    "@-webkit-keyframes mh-bob{0%,100%{-webkit-transform:translateY(0)}50%{-webkit-transform:translateY(-4px)}}",
    "@keyframes mh-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}",
    ".mh-tip{position:absolute;right:" + (SIZE - 6) + "px;top:6px;white-space:nowrap;font:600 12px/1.2 Archivo,system-ui,-apple-system,'Segoe UI',sans-serif;color:#1a1205;",
    "background:#f6d378;border-radius:10px;padding:6px 9px;box-shadow:0 6px 16px rgba(0,0,0,.45);opacity:0;-webkit-transition:opacity .3s;transition:opacity .3s;pointer-events:none}",
    ".mh-fab.mh-hint .mh-tip{opacity:1}",
    ".mh-panel{position:fixed;z-index:2147483001;right:12px;bottom:12px;width:380px;height:600px;max-width:94%;max-height:86%;",
    "background:#080a12;border:1px solid rgba(214,157,65,.55);border-radius:16px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.65);display:none}",
    ".mh-panel.mh-open{display:block}",
    ".mh-panel iframe{display:block;width:100%;height:100%;border:0;background:#080a12}",
    ".mh-x{position:absolute;top:8px;right:8px;z-index:2;width:36px;height:36px;border-radius:50%;border:1px solid rgba(246,211,120,.6);",
    "background:rgba(8,10,18,.85);color:#f6d378;font:700 18px/1 system-ui,sans-serif;cursor:pointer}",
    ".mh-x:focus{outline:2px solid #f6d378;outline-offset:2px}",
    ".mh-fallback{display:none;padding:64px 22px 22px;color:#f2efe9;font:15px/1.5 Archivo,system-ui,sans-serif}",
    ".mh-fallback a{color:#f6d378}",
    "@media (max-width:520px){.mh-panel{left:0;right:0;bottom:0;top:auto;width:100%;max-width:100%;height:82%;max-height:82%;border-radius:16px 16px 0 0}}"
  ].join("");
  var st = doc.createElement("style"); st.appendChild(doc.createTextNode(css)); (doc.head || doc.documentElement).appendChild(st);

  // ---------- the button ----------
  var fab = doc.createElement("button");
  fab.type = "button";
  fab.className = "mh-fab" + (reduce ? "" : " mh-bob");
  fab.setAttribute("aria-label", "Ask the MADHAT'r, the MAD Gambit concierge. Drag to move.");
  fab.setAttribute("aria-haspopup", "dialog");
  fab.setAttribute("aria-expanded", "false");
  var webp = (function () { try { return doc.createElement("canvas").toDataURL("image/webp").indexOf("data:image/webp") === 0; } catch (e) { return false; } })();
  fab.innerHTML = '<img alt="" width="' + SIZE + '" height="' + (SIZE + 6) + '" draggable="false" src="/landing/assets/madhatr-fab.' + (webp ? "webp" : "png") + '"><span class="mh-tip">Ask the MADHAT’r</span>';

  // ---------- position: transform only (smooth, no layout), clamped to the viewport, remembered ----------
  var x = 0, y = 0;
  function vw() { return win.innerWidth || doc.documentElement.clientWidth; }
  function vh() { return win.innerHeight || doc.documentElement.clientHeight; }
  function clampPos() {
    x = Math.max(MARGIN, Math.min(x, vw() - SIZE - MARGIN));
    y = Math.max(MARGIN, Math.min(y, vh() - SIZE - 6 - MARGIN));
  }
  function paint() {
    var t = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
    fab.style.webkitTransform = t; fab.style.transform = t;
  }
  function home() { x = vw() - SIZE - 16; y = vh() - SIZE - 6 - 96; }
  try { var saved = JSON.parse(win.localStorage.getItem(KEY) || "null"); } catch (e) { saved = null; }
  if (saved && typeof saved.fx === "number") { x = saved.fx * vw(); y = saved.fy * vh(); } else home();
  clampPos(); paint();
  function save() { try { win.localStorage.setItem(KEY, JSON.stringify({ fx: x / vw(), fy: y / vh() })); } catch (e) {} }

  // ---------- drag: Pointer Events, else touch + mouse. A move under 6px is a tap. ----------
  var drag = null, raf = 0, moved = false, lastToggle = 0;
  var rAF = win.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  function start(cx, cy) { drag = { sx: cx, sy: cy, ox: x, oy: y }; moved = false; fab.classList.remove("mh-bob"); }
  function move(cx, cy) {
    if (!drag) return;
    var dx = cx - drag.sx, dy = cy - drag.sy;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    moved = true; x = drag.ox + dx; y = drag.oy + dy; clampPos();
    if (!raf) raf = rAF(function () { raf = 0; paint(); });
  }
  function end() {
    if (!drag) return;
    drag = null;
    if (moved) { save(); } else { lastToggle = Date.now(); toggle(); }
    if (!reduce) fab.classList.add("mh-bob");
  }
  if (win.PointerEvent) {
    fab.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      try { fab.setPointerCapture(e.pointerId); } catch (err) {}
      start(e.clientX, e.clientY);
    });
    fab.addEventListener("pointermove", function (e) { if (drag) { e.preventDefault(); move(e.clientX, e.clientY); } });
    fab.addEventListener("pointerup", end);
    fab.addEventListener("pointercancel", function () { drag = null; });
  } else {
    fab.addEventListener("touchstart", function (e) { var t = e.touches[0]; start(t.clientX, t.clientY); }, { passive: true });
    fab.addEventListener("touchmove", function (e) { var t = e.touches[0]; if (drag) { e.preventDefault(); move(t.clientX, t.clientY); } }, { passive: false });
    fab.addEventListener("touchend", function (e) { e.preventDefault(); end(); }, { passive: false });
    fab.addEventListener("mousedown", function (e) {
      start(e.clientX, e.clientY);
      function mm(ev) { move(ev.clientX, ev.clientY); }
      function mu() { doc.removeEventListener("mousemove", mm); doc.removeEventListener("mouseup", mu); end(); }
      doc.addEventListener("mousemove", mm); doc.addEventListener("mouseup", mu);
    });
  }
  // Screen readers and switch controls send a plain click: honour it unless a tap just handled the same press.
  fab.addEventListener("click", function (e) { e.preventDefault(); if (Date.now() - lastToggle > 600 && !moved) { lastToggle = Date.now(); toggle(); } });
  // Keyboard: Enter / Space open; arrow keys nudge him 16px.
  fab.addEventListener("keydown", function (e) {
    var k = e.key || e.keyCode;
    if (k === "Enter" || k === " " || k === 13 || k === 32) { e.preventDefault(); lastToggle = Date.now(); toggle(); return; }
    var d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[k];
    if (d) { e.preventDefault(); x += d[0]; y += d[1]; clampPos(); paint(); save(); }
  });
  win.addEventListener("resize", function () { clampPos(); paint(); });
  win.addEventListener("orientationchange", function () { setTimeout(function () { clampPos(); paint(); }, 250); });

  // ---------- the panel ----------
  var panel = null, frame = null, fallback = null, loaded = false;
  function build() {
    panel = doc.createElement("div");
    panel.className = "mh-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "The MADHAT'r concierge");
    panel.innerHTML = '<button type="button" class="mh-x" aria-label="Close the MADHAT’r">×</button>' +
      '<div class="mh-fallback">The MADHAT’r is taking five. Find him in the app at <a href="' + APP + '" rel="noopener">madg.markets</a>.</div>';
    frame = doc.createElement("iframe");
    frame.title = "The MADHAT'r concierge";
    frame.setAttribute("allow", "clipboard-write");
    frame.setAttribute("referrerpolicy", "strict-origin");
    frame.onload = function () { loaded = true; };
    frame.src = SRC;
    panel.appendChild(frame);
    fallback = panel.querySelector(".mh-fallback");
    panel.querySelector(".mh-x").addEventListener("click", close);
    doc.body.appendChild(panel);
    // If the frame never loads (app offline, old browser blocks it), say so instead of a blank box.
    setTimeout(function () { if (!loaded) { frame.style.display = "none"; fallback.style.display = "block"; } }, 9000);
  }
  function open() {
    if (!panel) build();
    panel.className = "mh-panel mh-open";
    fab.setAttribute("aria-expanded", "true");
    fab.style.visibility = "hidden";
    var x2 = panel.querySelector(".mh-x"); if (x2) x2.focus();
  }
  function close() {
    if (!panel) return;
    panel.className = "mh-panel";
    fab.setAttribute("aria-expanded", "false");
    fab.style.visibility = "";
    try { fab.focus(); } catch (e) {}
  }
  function toggle() { if (panel && /mh-open/.test(panel.className)) close(); else open(); }
  doc.addEventListener("keydown", function (e) { if ((e.key === "Escape" || e.keyCode === 27) && panel && /mh-open/.test(panel.className)) close(); });
  win.addEventListener("message", function (e) {
    if (e.origin !== APP || !e.data || e.data.type !== "madhatr:close") return;
    close();
  });

  function mount() {
    doc.body.appendChild(fab);
    // A one-time hint so first-time visitors know he talks and moves.
    try {
      if (!win.localStorage.getItem("madhatr-hinted")) {
        setTimeout(function () { fab.className += " mh-hint"; }, 2500);
        setTimeout(function () { fab.className = fab.className.replace(" mh-hint", ""); }, 8000);
        win.localStorage.setItem("madhatr-hinted", "1");
      }
    } catch (e) {}
  }
  if (doc.body) mount(); else doc.addEventListener("DOMContentLoaded", mount);
})();
