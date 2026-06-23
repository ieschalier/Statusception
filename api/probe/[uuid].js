const store = require('../../lib/store');

module.exports = async function handler(req, res) {
  const { uuid } = req.query;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('X-Probe-UUID', uuid || '');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  let statusCode = 200;
  try {
    const stored = await store.get(`probe:${uuid}`);
    if (stored !== null && stored !== undefined) {
      statusCode = parseInt(stored, 10);
    }
  } catch {}

  try {
    await store.set(`probe:${uuid}:lastHit`, new Date().toISOString());
  } catch {}

  if (statusCode === 204 || statusCode === 304) {
    return res.status(statusCode).end();
  }

  return res.status(statusCode).json({
    uuid,
    status: statusCode,
    method: req.method,
    timestamp: new Date().toISOString(),
  });
};
