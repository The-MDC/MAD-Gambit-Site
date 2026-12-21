// Login gate for the investor data room (/dataroom on madg.fun).
//
// Vercel Routing Middleware runs before the CDN and the static files, so nothing under
// /dataroom is served until this file says so. No package is needed: returning nothing lets
// the request through to the static file.
//
// Configuration lives only in Vercel environment variables, never in this repository:
//   DATAROOM_USER            the username investors type
//   DATAROOM_PASSWORD        the password investors type
//   DATAROOM_SESSION_SECRET  a long random string (32+ characters) that signs the session cookie
// If any of the three is missing, the room fails closed with a 503.
// Changing the password or the secret signs everyone out.

export const config = {
  matcher: ['/dataroom', '/dataroom/:path*'],
};

const COOKIE = '__Host-mg_dataroom';
const SESSION_SECONDS = 8 * 60 * 60; // 8 hours
const ROOM_HOST = 'madg.fun';
const OTHER_HOSTS = new Set(['getmadg.com', 'www.getmadg.com', 'www.madg.fun']);

const enc = new TextEncoder();

const SECURITY_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

export default async function middleware(request) {
  const url = new URL(request.url);

  // One host for the room, so the session cookie lives in one place.
  if (OTHER_HOSTS.has(url.hostname)) {
    return redirect(`https://${ROOM_HOST}${url.pathname}${url.search}`, 308);
  }

  const user = env('DATAROOM_USER');
  const password = env('DATAROOM_PASSWORD');
  const secret = env('DATAROOM_SESSION_SECRET');
  if (!user || !password || !secret || secret.length < 32) {
    return html(page('The data room is not open yet.', ''), 503);
  }
  const signingKey = await hmacKey(`${secret}\n${password}`);

  if (url.pathname === '/dataroom/logout') {
    return redirect('/dataroom', 303, clearCookie());
  }

  if (url.pathname === '/dataroom/login') {
    if (request.method !== 'POST') return redirect('/dataroom', 303);
    if (!sameOrigin(request, url)) return html(loginPage('', 'Please try again.'), 403);
    let form;
    try {
      form = await request.formData();
    } catch {
      return html(loginPage('', 'Please try again.'), 400);
    }
    const next = safeNext(String(form.get('next') || ''));
    const okUser = await equal(String(form.get('username') || ''), user);
    const okPass = await equal(String(form.get('password') || ''), password);
    if (!(okUser && okPass)) {
      await new Promise((r) => setTimeout(r, 600)); // slow down guessing
      return html(loginPage(next, 'That username and password did not match.'), 401);
    }
    const token = await sign(signingKey, { exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS });
    return redirect(next, 303, setCookie(token));
  }

  if (await validSession(signingKey, cookieValue(request, COOKIE))) {
    return; // signed in: serve the static file
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return html(loginPage('/dataroom', ''), 401);
  }
  return html(loginPage(safeNext(url.pathname + url.search), ''), 401);
}

// ---------- session ----------

async function hmacKey(material) {
  return crypto.subtle.importKey('raw', enc.encode(material), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

async function sign(key, payload) {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  return `${body}.${b64url(mac)}`;
}

async function validSession(key, token) {
  if (!token || token.length > 512) return false;
  const [body, mac] = token.split('.');
  if (!body || !mac) return false;
  let macBytes;
  try {
    macBytes = fromB64url(mac);
  } catch {
    return false;
  }
  const ok = await crypto.subtle.verify('HMAC', key, macBytes, enc.encode(body));
  if (!ok) return false;
  try {
    const { exp } = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    return typeof exp === 'number' && exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

// Constant-time comparison: compare HMACs of both strings under a fresh random key.
async function equal(a, b) {
  const key = await crypto.subtle.importKey(
    'raw',
    crypto.getRandomValues(new Uint8Array(32)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const [x, y] = await Promise.all([
    crypto.subtle.sign('HMAC', key, enc.encode(a)),
    crypto.subtle.sign('HMAC', key, enc.encode(b)),
  ]);
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

// ---------- helpers ----------

function env(name) {
  const v = typeof process !== 'undefined' && process.env ? process.env[name] : undefined;
  return v && String(v).length ? String(v) : '';
}

function sameOrigin(request, url) {
  const origin = request.headers.get('origin');
  if (origin) return origin === url.origin;
  const site = request.headers.get('sec-fetch-site');
  return !site || site === 'same-origin';
}

function safeNext(path) {
  if (!path.startsWith('/dataroom') || path.startsWith('//') || path.includes('\\')) return '/dataroom';
  if (path.startsWith('/dataroom/login') || path.startsWith('/dataroom/logout')) return '/dataroom';
  return path;
}

function cookieValue(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

function setCookie(token) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
}

function clearCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

function redirect(location, status, cookie) {
  const headers = new Headers({ Location: location, ...SECURITY_HEADERS });
  if (cookie) headers.append('Set-Cookie', cookie);
  return new Response(null, { status, headers });
}

function html(body, status) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      ...SECURITY_HEADERS,
    },
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function loginPage(next, error) {
  const form = `
    <form method="post" action="/dataroom/login" autocomplete="on">
      <input type="hidden" name="next" value="${escapeHtml(next || '/dataroom')}">
      <label>Username<input name="username" autocomplete="username" required autofocus></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
      ${error ? `<p class="err" role="alert">${escapeHtml(error)}</p>` : ''}
      <button type="submit">Enter the data room</button>
    </form>`;
  return page('Investor data room', form);
}

function page(title, inner) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>MΛĐ Gambit · ${escapeHtml(title)}</title>
<style>
  :root{--bg:#05070c;--ink:#f2efe6;--mute:#a8b0c6;--gold:#e8c66a;--gold-lo:#9c7a24;--line:rgba(232,198,106,.28)}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:
    radial-gradient(800px 460px at 12% -10%,rgba(124,92,255,.16),transparent 60%),
    radial-gradient(700px 420px at 95% 5%,rgba(34,211,238,.10),transparent 60%),var(--bg);
    color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Helvetica,Arial,sans-serif}
  main{width:min(380px,92vw);padding:32px 28px;border:1px solid var(--line);border-radius:14px;background:rgba(10,13,22,.85)}
  .logo{font-size:28px;font-weight:800;letter-spacing:-.02em;background:linear-gradient(96deg,#f7ecc4,var(--gold),var(--gold-lo));
    -webkit-background-clip:text;background-clip:text;color:transparent}
  h1{font-size:12px;letter-spacing:.28em;text-transform:uppercase;color:var(--mute);font-weight:600;margin:6px 0 22px}
  label{display:block;font-size:13px;color:var(--mute);margin-bottom:14px}
  input{display:block;width:100%;margin-top:6px;padding:11px 12px;border-radius:8px;border:1px solid var(--line);
    background:#0a0d16;color:var(--ink);font:inherit}
  input:focus{outline:2px solid var(--gold);outline-offset:1px}
  button{width:100%;margin-top:6px;padding:12px;border:0;border-radius:8px;font:600 15px/1 inherit;cursor:pointer;
    background:linear-gradient(96deg,#f7ecc4,var(--gold));color:#05070c}
  .err{color:#ff8a8a;font-size:13px;margin:0 0 10px}
  .note{color:var(--mute);font-size:12px;margin-top:18px}
</style></head>
<body><main>
  <div class="logo">MΛĐ Gambit</div>
  <h1>${escapeHtml(title)}</h1>
  ${inner}
  <p class="note">Confidential. Access is for invited investors only.</p>
</main></body></html>`;
}
