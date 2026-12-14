import { isAdmin, blobReady, send, useOidc } from './_lib.js';

export default function handler(req, res) {
  useOidc(req);
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password' });
  return send(res, 200, { ok: true, storage: blobReady() });
}
