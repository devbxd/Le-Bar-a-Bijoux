import { put } from '@vercel/blob';
import { isAdmin, blobReady, send, useOidc } from './_lib.js';


export default async function handler(req, res) {
  useOidc(req);
  try {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password' });
    if (!blobReady()) return send(res, 503, { error: 'Storage not connected. In Vercel: Storage → Create → Blob (Public) → Connect to this project, then redeploy.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const m = /^data:(image\/(webp|jpeg|png));base64,(.+)$/.exec(body?.dataUrl || '');
    if (!m) return send(res, 400, { error: 'Invalid image' });
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const name = String(body.name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'product';
    const blob = await put(`products/${name}.${ext}`, Buffer.from(m[3], 'base64'), {
      access: 'public',
      addRandomSuffix: true,
      contentType: m[1],
      cacheControlMaxAge: 31536000,
    });
    return send(res, 200, { url: blob.url });
  } catch (e) {
    return send(res, 500, { error: e.message || 'Upload failed' });
  }
}
