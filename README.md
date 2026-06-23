# HTTP Probe Tester

A permanent URL you control in real-time. Open the UI, pick a status code — the endpoint returns it instantly. Built for testing monitoring probes, alerting pipelines, and HTTP clients.

No login. No database setup for local dev.

---

## How it works

```
Browser (UI)                    Serverless functions       Edge Config (CDN)
     │                                  │
     │  open page → generate UUID       │
     │─── GET /api/config/{uuid} ──────>│──── ecGet() ──────────────>│
     │<── { status: 200 } ─────────────│<─── 200 ───────────────────│
     │                                  │
     │  click "503"                     │
     │─── POST /api/config/{uuid} ─────>│──── REST API write ────────>│
     │<── { status: 503 } ─────────────│
     │
     │  (probe hits the endpoint)
Probe ── GET /api/probe/{uuid} ─────>│──── ecGet() ──────────────>│
         <── HTTP 503 ───────────────│<─── 503 ───────────────────│
```

- The UUID is generated once per browser and stored in `localStorage` — it's permanent.
- The status code is stored in Edge Config, persisted indefinitely.
- The UI polls `/api/config/{uuid}` every 5 seconds to show the last-hit timestamp.

---

## Local development

No Edge Config needed locally. The app writes to `.local-store.json` on disk when the
Edge Config env vars are absent. That file is shared between all API routes, so state
is consistent across requests.

```bash
npm install
npm run local      # vercel dev → http://localhost:3000
```

---

## Production deploy

### 1. Deploy to Vercel

```bash
git init && git add . && git commit -m "init"
# push to GitHub, import at vercel.com/new
# — or deploy directly:
npm run deploy
```

### 2. Create an Edge Config store

Vercel dashboard → your project → **Storage** → **Create Database** → **Edge Config**.

Vercel automatically injects this env var:

```
EDGE_CONFIG=https://edge-config.vercel.com/ecfg_...?token=...
```

### 3. Create a Vercel API token (for writes)

Edge Config reads are handled by the SDK, but writes go through Vercel's REST API
and require an API token.

1. Go to **vercel.com/account/tokens** → **Create Token**
2. Give it a name (e.g. `http-probe-writer`), scope: **Full Account**
3. Copy the token
4. In your Vercel project → **Settings** → **Environment Variables**, add:

```
VERCEL_API_TOKEN = <your token>
```

### 4. Redeploy

```bash
npm run deploy
# or push to main if git is connected
```

---

## API

### `GET /api/probe/{uuid}`

Returns the configured status code. CORS-open, accepts any HTTP method.

```
HTTP/1.1 503 Service Unavailable
X-Probe-UUID: <uuid>

{ "uuid": "...", "status": 503, "method": "GET", "timestamp": "..." }
```

204 and 304 return no body.

---

### `GET /api/config/{uuid}`

Returns the current configuration for a UUID.

```json
{ "uuid": "...", "status": 200, "lastHit": "2025-06-23T10:00:00.000Z" }
```

---

### `POST /api/config/{uuid}`

Updates the status code.

```bash
curl -X POST https://your-app.vercel.app/api/config/<uuid> \
  -H 'Content-Type: application/json' \
  -d '{"status": 503}'
```
