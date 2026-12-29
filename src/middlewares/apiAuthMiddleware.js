function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

export const apiAuthenticated = (req, res, next) => {
  if (req.session?.user) return next();
  return apiError(res, 401, 'UNAUTHENTICATED', 'Autenticação necessária.');
};

export const apiRole = (...roles) => (req, res, next) => {
  if (!req.session?.user) return apiError(res, 401, 'UNAUTHENTICATED', 'Autenticação necessária.');
  if (!roles.includes(req.session.user.role)) return apiError(res, 403, 'FORBIDDEN', 'Permissão insuficiente.');
  return next();
};
