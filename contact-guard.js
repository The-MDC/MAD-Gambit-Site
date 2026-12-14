/*
 * Protected contact links: Nick's email and LinkedIn (founder ask, 2026-12-14).
 *
 * Neither the address nor the profile URL is in any page's HTML or in this file as text.
 * Each value is stored as reversed, XOR-masked character codes and only assembled after a
 * human signal (pointer, touch, key, wheel or focus). Raw-HTML harvesters and AI crawlers
 * that do not run scripts see only "Email Nick" and "LinkedIn" pointing at /founder/.
 * A crawler that runs scripts and fakes input can still read them; this raises the cost,
 * it does not make them secret.
 *
 * Markup:  <a class="cg" data-cg="mail|li" href="/founder/#contact">Email Nick</a>
 * Options: data-cg-text="addr"   show the address as the link text once revealed
 *          data-cg-subject="..." mail subject line
 * ES5, no dependencies, safe to load twice.
 */
(function () {
  "use strict";
  if (window.__mgContactGuard) return;
  window.__mgContactGuard = true;

  var V = {
    mail: [0x5a, [55, 53, 57, 116, 61, 62, 59, 55, 46, 63, 61, 26, 49, 57, 51, 52]],
    show: [0x33, [94, 92, 80, 29, 116, 87, 82, 126, 71, 86, 84, 115, 88, 80, 90, 125]],
    li: [0x6c, [2, 9, 11, 9, 8, 1, 7, 15, 5, 2, 67, 2, 5, 67, 1, 3, 15, 66, 2, 5, 8, 9, 7,
      2, 5, 0, 66, 27, 27, 27, 67, 67, 86, 31, 28, 24, 24, 4]]
  };

  function dec(name) {
    var k = V[name][0], a = V[name][1], s = "", i;
    for (i = a.length - 1; i >= 0; i--) s += String.fromCharCode(a[i] ^ k);
    return s;
  }

  function hrefFor(el) {
    var kind = el.getAttribute("data-cg");
    if (kind === "li") return dec("li");
    if (kind === "mail") {
      var subj = el.getAttribute("data-cg-subject");
      return "mai" + "lto:" + dec("mail") + (subj ? "?subject=" + encodeURIComponent(subj) : "");
    }
    return null;
  }

  function links() {
    return document.querySelectorAll ? document.querySelectorAll("a[data-cg]") : [];
  }

  var revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    var list = links(), i, el, h;
    for (i = 0; i < list.length; i++) {
      el = list[i];
      h = hrefFor(el);
      if (!h) continue;
      el.setAttribute("href", h);
      el.setAttribute("data-cg-on", "1");
      if (el.getAttribute("data-cg") === "li") el.setAttribute("rel", "noopener nofollow");
      if (el.getAttribute("data-cg") === "mail" && el.getAttribute("data-cg-text") === "addr") {
        el.textContent = dec("show");
      }
    }
    unbind();
  }

  var EVENTS = ["pointerdown", "pointermove", "mousemove", "touchstart", "keydown", "wheel", "focusin"];
  function bind() {
    for (var i = 0; i < EVENTS.length; i++) {
      document.addEventListener(EVENTS[i], reveal, { passive: true, capture: true });
    }
  }
  function unbind() {
    for (var i = 0; i < EVENTS.length; i++) {
      document.removeEventListener(EVENTS[i], reveal, { passive: true, capture: true });
    }
  }

  /* A click on a link that is not revealed yet (keyboard Enter, assistive tech) still works. */
  document.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== document && !(el.getAttribute && el.getAttribute("data-cg"))) el = el.parentNode;
    if (!el || el === document || el.getAttribute("data-cg-on") === "1") return;
    var h = hrefFor(el);
    if (!h) return;
    e.preventDefault();
    reveal();
    window.location.href = h;
  }, true);

  bind();
})();
