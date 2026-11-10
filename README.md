# MAD Gambit Site

The static site for www.madgambit.io. No build step: the repository root is what gets served.

| Path | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js`, `calc.js`, `mesh.js`, `assets/` | The website: engine, formats, the live fee calculator (`calc.js`, kept identical to the app's `splitFee`), the live mesh (`mesh.js`, a port of the app's Octavian creature), ecosystem and data room. |
| `presentations/` | The Investor Data House viewer and its four HTML decks (`presentations/decks/`). |
| `vercel.json` | Clean URLs, redirects from the old `/decks/*` and `/site` paths, and security headers (currently `noindex`). |
| `docs/` | Internal only, not served (`.vercelignore`): the fact ledger, the asset catalogue and the `calc.js` type file. |

Source of the numbers: `The-MDC/MAD-MPP-2.23`, `verify/lib/gambit-game-math.ts`. The site's calculator test lives in that repo (`verify/lib/site-fee-calc.test.ts`).

Deploys to the Vercel project `mad-gambit-datahouse` (team `MAD-MPP`).
