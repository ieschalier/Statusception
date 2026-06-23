// Production: Vercel Edge Config (free on Hobby plan).
//   Reads  → @vercel/edge-config package (fast, CDN-backed).
//   Writes → Vercel REST API (requires VERCEL_API_TOKEN env var).
//
// Local dev: JSON file on disk (.local-store.json), shared by all API routes.
//   vercel dev isolates each route in its own module, so in-memory Maps are
//   not shared — the file is.

const fs   = require('fs');
const path = require('path');

const STORE_FILE = path.join(process.cwd(), '.local-store.json');

function isEdgeConfigured() {
  return !!(process.env.EDGE_CONFIG && process.env.VERCEL_API_TOKEN);
}

// Extract the Edge Config ID from the connection string.
// Format: https://edge-config.vercel.com/{ecId}?token=...
function getEdgeConfigId() {
  const match = (process.env.EDGE_CONFIG || '').match(/\/([^/?]+)\?/);
  return match ? match[1] : null;
}

// Edge Config keys cannot contain ':' — replace with '__'.
function safeKey(key) {
  return key.replace(/:/g, '__');
}

// ── Local file store ──────────────────────────────────────────────────────────

function fileRead() {
  try { return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')); }
  catch { return {}; }
}

function fileWrite(data) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(data), 'utf8');
}

// ── Public API ────────────────────────────────────────────────────────────────

async function get(key) {
  if (!isEdgeConfigured()) return fileRead()[key] ?? null;

  const { get: ecGet } = require('@vercel/edge-config');
  return await ecGet(safeKey(key)) ?? null;
}

async function set(key, value) {
  if (!isEdgeConfigured()) {
    const data = fileRead();
    data[key] = value;
    fileWrite(data);
    return;
  }

  const ecId = getEdgeConfigId();
  const res = await fetch(`https://api.vercel.com/v1/edge-config/${ecId}/items`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [{ operation: 'upsert', key: safeKey(key), value }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Edge Config write failed (${res.status}): ${text}`);
  }
}

module.exports = { get, set, isEdgeConfigured };
