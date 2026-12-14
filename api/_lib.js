import crypto from 'node:crypto';
import { put, list, del } from '@vercel/blob';

// SHA-256 of the admin password. Override with the ADMIN_PASSWORD env var on Vercel if you want to change it.
const ADMIN_HASH = 'ccfe2da7530732116dc1b1e91cc9fa1b6a8da095b44a3a0078b71ab512100992';

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

export function isAdmin(req) {
  const given = String(req.headers['x-admin-password'] || '');
  if (!given) return false;
  const expected = process.env.ADMIN_PASSWORD ? sha(process.env.ADMIN_PASSWORD) : ADMIN_HASH;
  return crypto.timingSafeEqual(Buffer.from(sha(given)), Buffer.from(expected));
}

// Storage works with either a read-write token or Vercel OIDC (BLOB_STORE_ID + per-request OIDC token).
export function useOidc(req) {
  const t = req.headers['x-vercel-oidc-token'];
  if (!process.env.BLOB_READ_WRITE_TOKEN && t) process.env.VERCEL_OIDC_TOKEN = String(t);
}
export const blobReady = () =>
  !!process.env.BLOB_READ_WRITE_TOKEN || !!(process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN);

const PREFIX = 'store/';

export async function readStore() {
  const { blobs } = await list({ prefix: PREFIX });
  if (!blobs.length) return null;
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const r = await fetch(blobs[0].url, { cache: 'no-store' });
  if (!r.ok) throw new Error('Cannot read store: ' + r.status);
  return r.json();
}

export async function writeStore(data) {
  const before = await list({ prefix: PREFIX });
  const saved = await put(PREFIX + 'store.json', JSON.stringify(data), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
  // keep the 5 most recent versions as backups
  const old = before.blobs
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
    .slice(4)
    .map((b) => b.url);
  if (old.length) await del(old);
  return saved;
}

export function send(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}
