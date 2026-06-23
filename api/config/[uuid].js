const store = require('../../lib/store');

module.exports = async function handler(req, res) {
  const { uuid } = req.query;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    try {
      const [stored, lastHit] = await Promise.all([
        store.get(`probe:${uuid}`),
        store.get(`probe:${uuid}:lastHit`),
      ]);
      const status = stored !== null && stored !== undefined ? parseInt(stored, 10) : 200;
      return res.json({ uuid, status, lastHit: lastHit ?? null });
    } catch {
      return res.json({ uuid, status: 200, lastHit: null });
    }
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const statusCode = parseInt(body?.status, 10);

    if (isNaN(statusCode) || statusCode < 100 || statusCode > 599) {
      return res.status(400).json({ error: 'Status code must be between 100 and 599' });
    }

    try {
      await store.set(`probe:${uuid}`, statusCode);
      return res.json({ uuid, status: statusCode });
    } catch (err) {
      return res.status(500).json({ error: 'Storage unavailable', detail: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
