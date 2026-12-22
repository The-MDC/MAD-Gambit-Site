# MAD Gambit Site

The static site for www.madgambit.io. No build step: the repository root is what gets served.

| Path | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js`, `calc.js`, `mesh.js`, `assets/` | The website: engine, formats, the live fee calculator (`calc.js`, kept identical to the app's `splitFee`), the live mesh (`mesh.js`, a port of the app's Octavian creature), ecosystem and data room. |
| `dataroom/`, `middleware.js` | The investor data room at madg.fun/dataroom, behind a login. `middleware.js` gates every `/dataroom` path before the CDN; `dataroom/manifest.json` lists the documents, which live in `dataroom/docs/`. Needs `DATAROOM_USER`, `DATAROOM_PASSWORD` and `DATAROOM_SESSION_SECRET` set in Vercel; without them the room returns 503. |
| `presentations/` | The Investor Data House viewer and its four HTML decks (`presentations/decks/`). These are public: they show maths only in its general textbook form. MAD Gambit's own formulas, parameters, bounds and reserve rules belong in the data room only. |
| `vercel.json` | Clean URLs, redirects from the old `/decks/*` and `/site` paths, and security headers (currently `noindex`). |
| `docs/` | Internal only, not served (`.vercelignore`): the fact ledger, the asset catalogue and the `calc.js` type file. |

Source of the numbers: `The-MDC/MAD-MPP-2.23`, `verify/lib/gambit-game-math.ts`. The site's calculator test lives in that repo (`verify/lib/site-fee-calc.test.ts`).

Deploys to the Vercel project `mad-gambit-datahouse` (team `MAD-MPP`).
