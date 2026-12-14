import { isAdmin, blobReady, readStore, writeStore, send, useOidc } from './_lib.js';

export default async function handler(req, res) {
  useOidc(req);
  try {
    if (req.method === 'GET') {
      if (!blobReady()) return send(res, 200, { source: 'none' });
      const data = await readStore();
      if (!data) return send(res, 200, { source: 'none' });
      res.setHeader('Cache-Control', req.query?.fresh ? 'no-store' : 'public, s-maxage=5, stale-while-revalidate=60');
      return send(res, 200, { ...data, source: 'blob' });
    }

    if (req.method === 'PUT') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password' });
      if (!blobReady()) return send(res, 503, { error: 'Storage not connected. In Vercel: Storage → Create → Blob (Public) → Connect to this project, then redeploy.' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || !Array.isArray(body.products) || typeof body.settings !== 'object') return send(res, 400, { error: 'Invalid data' });
      const { source, ...clean } = body;
      await writeStore(clean);
      return send(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, PUT');
    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    return send(res, 500, { error: e.message || 'Server error' });
  }
}
