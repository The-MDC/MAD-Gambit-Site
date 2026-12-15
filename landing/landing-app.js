/* getmadg.com — the interactive panels. The fee split imports the site's shared calc.js,
   a line-for-line port of splitFee in the engine; a test in MAD-MPP-2.23 keeps them identical. */
import { splitFee, CREATOR_RUNGS } from "/calc.js";

const $ = (s, r = document) => r.querySelector(s);
const usd = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Fee waterfall */
{
  const vol = $("#vol"), rung = $("#rung");
  for (const r of CREATOR_RUNGS) {
    const o = document.createElement("option");
    o.value = String(r.bps);
    o.textContent = r.bps ? `${r.label} (${(r.bps / 100).toFixed(1)}%)` : r.label;
    rung.append(o);
  }
  rung.value = "4000";
  const parts = [...document.querySelectorAll("#bar i")];
  const render = () => {
    const v = Math.max(0, Number(vol.value) || 0);
    const s = splitFee(v, Number(rung.value));
    $("#out-gross").textContent = usd(s.grossFee);
    $("#out-vol").textContent = usd(v).replace(/\.00$/, "");
    $("#out-creator").textContent = usd(s.creatorCut);
    $("#out-community").textContent = usd(s.communityCut);
    $("#out-protocol").textContent = usd(s.protocolCut);
    const g = s.grossFee || 1;
    [s.creatorCut, s.communityCut, s.protocolCut].forEach((x, i) => { parts[i].style.width = `${(x / g) * 100}%`; });
  };
  vol.addEventListener("input", render);
  rung.addEventListener("change", render);
  render();
}

/* Profit share: 28.8% for everyone, 40% at a 25K+ following (CREATOR_LADDER in the engine; founder 2026-12-15) */
{
  const NEXT = 25_000;
  const tm = $("#tm"), cv = $("#cv"), bar = $("#rung-bar");
  const render = () => {
    const n = Number(tm.value), top = n >= NEXT, bps = top ? 4000 : 2880;
    $("#tm-out").textContent = n.toLocaleString("en-US");
    $("#rung-name").textContent = top ? "Creator, 25K+ following" : "Everyone";
    $("#rung-share").textContent = `${(bps / 100).toFixed(1)}%`;
    bar.style.width = `${Math.min(1, n / NEXT) * 100}%`;
    bar.parentElement.setAttribute("aria-valuenow", String(Math.min(n, NEXT)));
    $("#rung-next").textContent = top
      ? "You're on the 40% share. VIP seats and Triple 8 Golden Ticket holders take 60%."
      : `${(NEXT - n).toLocaleString("en-US")} more followers to the 40% share`;
    const s = splitFee(Math.max(0, Number(cv.value) || 0), bps);
    $("#c-gross").textContent = usd(s.grossFee);
    $("#c-you").textContent = usd(s.creatorCut);
  };
  tm.addEventListener("input", render);
  cv.addEventListener("input", render);
  render();
}

/* $MADx design allocation */
{
  const ALLOC = [
    { n: "Community & Gameplay", p: 45, note: "60-month release", c: "#e8c66a" },
    { n: "DAO Treasury", p: 15, note: "6-month cliff, 36 months", c: "#00e5ff" },
    { n: "Liquidity", p: 15, note: "48 months", c: "#ff5a8a" },
    { n: "Team & Advisors", p: 15, note: "12-month cliff, 36 months", c: "#6ff0b4" },
    { n: "Seed & Private", p: 10, note: "6-month cliff, 24 months", c: "#f5a524" },
  ];
  const svg = $("#donut"), R = 80, C = 2 * Math.PI * R;
  let off = 0;
  for (const a of ALLOC) {
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("class", "ring");
    ring.setAttribute("cx", "100"); ring.setAttribute("cy", "100"); ring.setAttribute("r", String(R));
    ring.setAttribute("stroke", a.c);
    const len = (a.p / 100) * C;
    ring.setAttribute("stroke-dasharray", `${len - 1.5} ${C - len + 1.5}`);
    ring.setAttribute("stroke-dashoffset", String(-off));
    svg.insertBefore(ring, svg.firstChild);
    off += len;
  }
  $("#alloc").innerHTML = ALLOC.map((a) => `<li><span><i class="sw" style="background:${a.c}"></i>${a.n} <em>· ${a.note}</em></span><b>${a.p}%</b></li>`).join("");
}

/* IP register */
{
  const IP = [
    { n: 14, label: "Implemented in code", c: "#6ff0b4" },
    { n: 2, label: "Verified / canon", c: "#00e5ff" },
    { n: 1, label: "New, in design", c: "#f5a524" },
    { n: 5, label: "Conceptual / planned", c: "#7d8296" },
    { n: 1, label: "Retired at surface", c: "#ff5a8a" },
  ];
  const total = IP.reduce((s, x) => s + x.n, 0);
  $("#ip").innerHTML = IP.map((x) => `<i style="width:${(x.n / total) * 100}%;background:${x.c}">${x.n}</i>`).join("");
  $("#ip-legend").innerHTML = IP.map((x) => `<li><span><i class="sw" style="background:${x.c}"></i>${x.label}</span><b>${x.n} of ${total}</b></li>`).join("");
}
