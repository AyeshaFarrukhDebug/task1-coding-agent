function decodeToken(token) {
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    if (!payload.userId || !payload.username || !payload.role) {
      return null;
    }
    return payload;
  } catch (_err) {
    return null;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authorization token required' });
  }

  const user = decodeToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid authorization token' });
  }

  req.user = user;
  next();
}

module.exports = {
  decodeToken,
  requireAuth
};
