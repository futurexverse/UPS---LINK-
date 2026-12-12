'use strict';

/**
 * UPS Delivery Experience - zero-dependency Node.js web server.
 *
 * - Serves the static front end from /public
 * - Real cookie sessions + scrypt password hashing
 * - JSON file persistence for users and saved shipments
 * - Simulated tracking API powered by ./tracking.js
 *
 * Run with: npm start   (then open http://localhost:3000)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  FEATURED_NUMBER,
  normalizeTrackingNumber,
  isValidTrackingNumber,
  isValidReference,
  seedForReference,
  generateTracking,
  trackingSummary
} = require('./tracking');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const NEWSLETTER_FILE = path.join(DATA_DIR, 'newsletter.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');
const SESSION_COOKIE = 'ups_session';

const ACCOUNT_EMAIL = 'Malakhijordan74@gmail.com';
const ACCOUNT_PASSWORD = 'Tesla247';
const ACCOUNT_FIRST_NAME = 'Malakhi';
const ACCOUNT_LAST_NAME = 'Jordan';

/* ------------------------------------------------------------------ */
/* Data helpers                                                        */
/* ------------------------------------------------------------------ */

function ensureFile(file, fallback) {
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
  }
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}

function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (fs.existsSync(SECRET_FILE)) {
    const value = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (value.length >= 32) return value;
  }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 });
  return secret;
}

function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  try {
    const { hash } = hashPassword(password, salt);
    const actual = Buffer.from(hash, 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function loadUsers() {
  const users = readJson(USERS_FILE, []);
  return Array.isArray(users) ? users : [];
}

function saveUsers(users) {
  writeJson(USERS_FILE, users);
}

function publicUser(user, includeSaved) {
  const base = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    initials: `${(user.firstName || '')[0] || ''}${(user.lastName || '')[0] || ''}`.toUpperCase(),
    createdAt: user.createdAt
  };
  if (includeSaved) {
    base.savedShipments = Array.isArray(user.savedShipments) ? user.savedShipments : [];
  }
  return base;
}

/* ------------------------------------------------------------------ */
/* Boot data                                                           */
/* ------------------------------------------------------------------ */

fs.mkdirSync(DATA_DIR, { recursive: true });
ensureFile(USERS_FILE, []);
ensureFile(NEWSLETTER_FILE, []);
const SESSION_SECRET = loadSecret();

(function seedAccount() {
  const users = loadUsers();
  const existing = users.find((user) => user.email.toLowerCase() === ACCOUNT_EMAIL.toLowerCase());
  const { salt, hash } = hashPassword(ACCOUNT_PASSWORD);
  const savedAt = existing?.savedShipments?.find((entry) => entry.number === FEATURED_NUMBER)?.savedAt
    || new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString();

  const account = {
    id: existing?.id || crypto.randomUUID(),
    firstName: ACCOUNT_FIRST_NAME,
    lastName: ACCOUNT_LAST_NAME,
    email: ACCOUNT_EMAIL,
    salt,
    passwordHash: hash,
    createdAt: existing?.createdAt || new Date(Date.now() - 1000 * 60 * 60 * 24 * 184).toISOString(),
    savedShipments: [{ number: FEATURED_NUMBER, savedAt }]
  };

  // Only the configured account can exist in this deployment.
  saveUsers([account]);
})();

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${signature}`;
}

function verifySession(token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.uid || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((pair) => {
    const index = pair.indexOf('=');
    if (index > -1) {
      const key = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (key) cookies[key] = decodeURIComponent(value);
    }
  });
  return cookies;
}

function sessionCookie(userId, remember) {
  const maxAgeMs = remember ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 60 * 8;
  const token = signSession({
    uid: userId,
    exp: Date.now() + maxAgeMs,
    iat: Date.now()
  });
  const maxAge = Math.floor(maxAgeMs / 1000);
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

function currentUser(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  const payload = verifySession(token);
  if (!payload) return null;
  const users = loadUsers();
  return users.find((user) => user.id === payload.uid) || null;
}

/* ------------------------------------------------------------------ */
/* HTTP helpers                                                        */
/* ------------------------------------------------------------------ */

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "script-src 'self'",
    "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ')
};

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

function sendRedirect(res, location, extraHeaders = {}) {
  res.writeHead(302, {
    ...SECURITY_HEADERS,
    Location: location,
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 64 * 1024) {
        const error = new Error('Request body too large');
        error.status = 413;
        req.destroy();
        reject(error);
        return;
      }
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        const error = new Error('Invalid JSON body');
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function cleanString(value, maxLength) {
  return String(value == null ? '' : value).trim().slice(0, maxLength);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

/* ------------------------------------------------------------------ */
/* Rate limiting                                                       */
/* ------------------------------------------------------------------ */

const loginAttempts = new Map();
const ATTEMPT_WINDOW = 10 * 60 * 1000;
const ATTEMPT_LIMIT = 8;

function clientIp(req) {
  return req.socket.remoteAddress || 'unknown';
}

function tooManyAttempts(req) {
  const entry = loginAttempts.get(clientIp(req));
  if (!entry) return false;
  const recent = entry.filter((time) => Date.now() - time < ATTEMPT_WINDOW);
  loginAttempts.set(clientIp(req), recent);
  return recent.length >= ATTEMPT_LIMIT;
}

function recordFailedAttempt(req) {
  const ip = clientIp(req);
  const entry = loginAttempts.get(ip) || [];
  entry.push(Date.now());
  loginAttempts.set(ip, entry);
}

function clearAttempts(req) {
  loginAttempts.delete(clientIp(req));
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of loginAttempts.entries()) {
    const recent = times.filter((time) => now - time < ATTEMPT_WINDOW);
    if (recent.length) loginAttempts.set(ip, recent);
    else loginAttempts.delete(ip);
  }
}, 5 * 60 * 1000).unref();

/* ------------------------------------------------------------------ */
/* API handlers                                                        */
/* ------------------------------------------------------------------ */

async function handleLogin(req, res) {
  if (tooManyAttempts(req)) {
    return sendJson(res, 429, { error: 'Too many login attempts. Please wait about 10 minutes and try again.' });
  }

  const body = await readBody(req);
  const email = cleanString(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = Boolean(body.remember);

  if (!validEmail(email) || !password) {
    recordFailedAttempt(req);
    return sendJson(res, 400, { error: 'Enter your email address and password to continue.' });
  }

  const users = loadUsers();
  const accountKey = ACCOUNT_EMAIL.toLowerCase();
  const user = email.toLowerCase() === accountKey
    ? users.find((candidate) => candidate.email.toLowerCase() === accountKey)
    : null;
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    recordFailedAttempt(req);
    return sendJson(res, 401, { error: 'Email or password is incorrect. Please try again.' });
  }

  clearAttempts(req);
  sendJson(res, 200, { user: publicUser(user, true) }, {
    'Set-Cookie': sessionCookie(user.id, remember)
  });
}

async function handleLogout(req, res) {
  sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
}

function handleMe(req, res) {
  const user = currentUser(req);
  sendJson(res, 200, { user: user ? publicUser(user, true) : null });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function handleTrack(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const mode = (url.searchParams.get('mode') || 'number').toLowerCase();
  const raw = (url.searchParams.get('number') || '').trim();
  const date = (url.searchParams.get('date') || '').trim();

  if (!raw) {
    return sendJson(res, 400, {
      error: 'Enter a tracking number to see the latest status.',
      code: 'MISSING_NUMBER'
    });
  }

  let shipment;

  if (mode === 'reference') {
    if (!isValidReference(raw)) {
      return sendJson(res, 400, {
        error: 'Enter a valid reference number (6-30 letters or numbers).',
        code: 'INVALID_REFERENCE'
      });
    }
    let number;
    try {
      number = seedForReference(raw);
    } catch (error) {
      return sendJson(res, error.status || 404, {
        error: error.message,
        code: error.code || 'NOT_FOUND',
        hint: error.hint
      });
    }
    shipment = generateTracking(number);
    shipment.reference = raw.toUpperCase();
    shipment.referenceSearch = true;
  } else if (mode === 'pod') {
    if (!isValidTrackingNumber(raw)) {
      return sendJson(res, 400, {
        error: 'Enter a valid tracking number to view proof of delivery.',
        code: 'INVALID_TRACKING_NUMBER',
        hint: 'Tracking numbers are 18 characters starting with 1Z, or 9–30 digits.'
      });
    }
    if (normalizeTrackingNumber(raw) !== FEATURED_NUMBER) {
      return sendJson(res, 404, {
        error: "We couldn't find that shipment.",
        code: 'NOT_FOUND',
        hint: 'Check the tracking number and try again.'
      });
    }
    const parsed = date ? new Date(`${date}T12:00:00`) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) {
      return sendJson(res, 400, {
        error: 'Choose the delivery date you want proof for.',
        code: 'INVALID_DATE'
      });
    }
    if (parsed.getTime() > Date.now()) {
      return sendJson(res, 400, {
        error: 'Delivery date cannot be in the future.',
        code: 'FUTURE_DATE'
      });
    }
    return sendJson(res, 409, {
      error: "Proof of delivery isn't available yet. This shipment is scheduled to arrive on December 15, 2026.",
      code: 'POD_PENDING'
    });
  } else {
    if (!isValidTrackingNumber(raw)) {
      return sendJson(res, 400, {
        error: "We couldn't recognize that tracking number.",
        code: 'INVALID_TRACKING_NUMBER',
        hint: 'Tracking numbers are 18 characters starting with 1Z, or 9–30 digits.'
      });
    }
    if (normalizeTrackingNumber(raw) !== FEATURED_NUMBER) {
      return sendJson(res, 404, {
        error: "We couldn't find that shipment.",
        code: 'NOT_FOUND',
        hint: 'Check the tracking number and try again.'
      });
    }
    shipment = generateTracking(raw);
  }

  // Small artificial delay so the client loading state feels realistic.
  await sleep(250 + Math.random() * 250);
  sendJson(res, 200, { shipment });
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Please log in to continue.', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

function handleListShipments(req, res) {
  const user = requireUser(req, res);
  if (!user) return;

  const saved = Array.isArray(user.savedShipments) ? user.savedShipments : [];
  const shipments = saved
    .map((entry) => {
      try {
        return {
          ...trackingSummary(entry.number),
          savedAt: entry.savedAt
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));

  sendJson(res, 200, { shipments });
}

async function handleSaveShipment(req, res) {
  const user = requireUser(req, res);
  if (!user) return;

  const body = await readBody(req);
  const number = normalizeTrackingNumber(body.number);
  if (!isValidTrackingNumber(number)) {
    return sendJson(res, 400, { error: 'Enter a valid tracking number to save this shipment.' });
  }

  const users = loadUsers();
  const stored = users.find((candidate) => candidate.id === user.id);
  if (!stored) return sendJson(res, 401, { error: 'Please log in again.' });

  stored.savedShipments = Array.isArray(stored.savedShipments) ? stored.savedShipments : [];
  if (stored.savedShipments.length >= 25) {
    return sendJson(res, 400, { error: 'You can save up to 25 shipments. Remove one to add another.' });
  }
  if (stored.savedShipments.some((entry) => entry.number === number)) {
    return sendJson(res, 200, { saved: false, message: 'This shipment is already in My UPS.' });
  }

  stored.savedShipments.push({ number, savedAt: new Date().toISOString() });
  saveUsers(users);
  sendJson(res, 201, { saved: true, message: 'Shipment saved to My UPS.' });
}

function handleDeleteShipment(req, res) {
  const user = requireUser(req, res);
  if (!user) return;

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const number = normalizeTrackingNumber(url.searchParams.get('number'));
  const users = loadUsers();
  const stored = users.find((candidate) => candidate.id === user.id);
  if (!stored) return sendJson(res, 401, { error: 'Please log in again.' });

  const before = stored.savedShipments?.length || 0;
  stored.savedShipments = (stored.savedShipments || []).filter((entry) => entry.number !== number);
  if (stored.savedShipments.length === before) {
    return sendJson(res, 404, { error: 'That shipment is not saved to your account.' });
  }
  saveUsers(users);
  sendJson(res, 200, { ok: true, message: 'Shipment removed.' });
}

async function handleNewsletter(req, res) {
  const body = await readBody(req);
  const email = cleanString(body.email, 254).toLowerCase();
  if (!validEmail(email)) {
    return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  }
  const subscriptions = readJson(NEWSLETTER_FILE, []);
  const list = Array.isArray(subscriptions) ? subscriptions : [];
  if (!list.some((entry) => entry.email === email)) {
    list.push({ email, subscribedAt: new Date().toISOString() });
    writeJson(NEWSLETTER_FILE, list);
  }
  sendJson(res, 200, { ok: true, message: "You're on the list. Watch your inbox for delivery updates." });
}

/* ------------------------------------------------------------------ */
/* Static files                                                        */
/* ------------------------------------------------------------------ */

const PAGE_ROUTES = {
  '/': 'index.html',
  '/login': 'login.html',
  '/track': 'tracking.html',
  '/my-ups': 'account.html'
};

function renderHtml(filePath) {
  let html = fs.readFileSync(filePath, 'utf8');
  html = html.replace(/<!--\s*include:([a-z0-9_-]+)\s*-->/gi, (match, name) => {
    const partialPath = path.join(PUBLIC_DIR, 'partials', `${name}.html`);
    if (!fs.existsSync(partialPath)) return match;
    return fs.readFileSync(partialPath, 'utf8');
  });
  return html;
}

function serveStatic(req, res, pathname) {
  let target = null;
  let isPage = false;

  if (Object.prototype.hasOwnProperty.call(PAGE_ROUTES, pathname)) {
    target = path.join(PUBLIC_DIR, PAGE_ROUTES[pathname]);
    isPage = true;
  } else {
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    target = path.join(PUBLIC_DIR, safePath);
  }

  if (!target.startsWith(PUBLIC_DIR)) {
    return sendNotFound(req, res);
  }

  fs.stat(target, (err, stat) => {
    if (err || !stat.isFile()) {
      if (isPage) return sendNotFound(req, res);
      return sendNotFound(req, res);
    }

    const extension = path.extname(target).toLowerCase();
    const type = MIME_TYPES[extension] || 'application/octet-stream';

    if (extension === '.html') {
      const html = renderHtml(target);
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'Content-Length': Buffer.byteLength(html)
      });
      if (req.method === 'HEAD') return res.end();
      return res.end(html);
    }

    const cacheable = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.ico', '.woff2'].includes(extension);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': type,
      'Cache-Control': cacheable ? 'public, max-age=3600' : 'no-cache',
      'Content-Length': stat.size
    });
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(target);
    stream.on('error', () => res.end());
    stream.pipe(res);
  });
}

function sendNotFound(req, res) {
  const filePath = path.join(PUBLIC_DIR, '404.html');
  if (fs.existsSync(filePath)) {
    const html = renderHtml(filePath);
    res.writeHead(404, {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(html)
    });
    return res.end(html);
  }
  res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Not Found');
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */

const server = http.createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname);
  } catch {
    res.writeHead(400, SECURITY_HEADERS);
    return res.end('Bad request');
  }

  try {
    if (pathname.startsWith('/api/')) {
      const method = req.method || 'GET';

      if (pathname === '/api/auth/signup' && method === 'POST') {
        return sendJson(res, 403, { error: 'Account creation is disabled. Use the account provided for this project.' });
      }
      if (pathname === '/api/auth/login' && method === 'POST') return await handleLogin(req, res);
      if (pathname === '/api/auth/logout' && method === 'POST') return await handleLogout(req, res);
      if (pathname === '/api/auth/me' && method === 'GET') return handleMe(req, res);
      if (pathname === '/api/track' && method === 'GET') return await handleTrack(req, res);
      if (pathname === '/api/shipments' && method === 'GET') return handleListShipments(req, res);
      if (pathname === '/api/shipments' && method === 'POST') return await handleSaveShipment(req, res);
      if (pathname === '/api/shipments' && method === 'DELETE') return handleDeleteShipment(req, res);
      if (pathname === '/api/newsletter' && method === 'POST') return await handleNewsletter(req, res);

      return sendJson(res, 404, { error: 'API endpoint not found.' });
    }

    if (pathname === '/favicon.ico') {
      return serveStatic(req, res, '/assets/favicon.svg');
    }

    if (pathname === '/signup') {
      return sendRedirect(res, '/login');
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      return serveStatic(req, res, pathname);
    }

    res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
  } catch (error) {
    if (error.status) {
      return sendJson(res, error.status, { error: error.message });
    }
    console.error('[server error]', error);
    sendJson(res, 500, { error: 'Something went wrong on our side. Please try again.' });
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n  Port ${PORT} is already in use.`);
    console.error('  Stop the other server, or run with a different port:');
    console.error(`     set PORT=3001 && node server.js\n`);
    process.exit(1);
  }
  throw error;
});

server.listen(PORT, HOST, () => {
  const line = '='.repeat(58);
  console.log(`\n${line}`);
  console.log('  UPS DELIVERY EXPERIENCE - server is running');
  console.log(`  Home:  http://localhost:${PORT}`);
  console.log(`  Track: http://localhost:${PORT}/track`);
  console.log(`  Login: http://localhost:${PORT}/login`);
  console.log(`  Account: ${ACCOUNT_EMAIL}`);
  console.log(`${line}\n`);
});
