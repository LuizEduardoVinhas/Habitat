import crypto from 'crypto';
import fs from 'fs';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SAFE_TOKEN = /^[a-f0-9]{64}$/;

function sameToken(expected, supplied) {
  if (!SAFE_TOKEN.test(expected || '') || !SAFE_TOKEN.test(supplied || '')) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(supplied, 'hex'));
}

export function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken = req.session.csrfToken;

  if (!MUTATING_METHODS.has(req.method)) return next();
  if (req.is('multipart/form-data')) return next();

  const supplied = req.get('x-csrf-token') || req.body?._csrf;
  if (!sameToken(req.session.csrfToken, supplied)) {
    return res.status(403).json({ error: 'Token CSRF inválido ou ausente.' });
  }
  return next();
}

export function csrfMultipartProtection(req, res, next) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  const supplied = req.body?._csrf || req.get('x-csrf-token');
  if (!sameToken(req.session.csrfToken, supplied)) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    return res.status(403).json({ error: 'Token CSRF inválido ou ausente.' });
  }
  return next();
}
