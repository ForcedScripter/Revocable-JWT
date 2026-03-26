const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==================== CONFIGURATION ====================
const JWT_SECRET = 'super-secret-key-for-demo-2024';
const REFRESH_SECRET = 'refresh-secret-key-for-demo-2024';
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

// ==================== IN-MEMORY DATABASE ====================
const usersDB = {
  admin: {
    id: 'usr_001',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    tokenVersion: 1,
  },
  user: {
    id: 'usr_002',
    username: 'user',
    password: 'user123',
    role: 'user',
    tokenVersion: 1,
  },
};

// ==================== IN-MEMORY BLACKLIST (Simulates Redis) ====================
const tokenBlacklist = new Map(); // jti -> { revokedAt, expiresAt }

// Auto-cleanup expired blacklist entries every 60s
setInterval(() => {
  const now = Date.now();
  for (const [jti, entry] of tokenBlacklist.entries()) {
    if (now > entry.expiresAt) {
      tokenBlacklist.delete(jti);
      console.log(`🗑️  Auto-removed expired blacklist entry: ${jti.slice(0, 8)}...`);
    }
  }
}, 60000);

// ==================== VALIDATION LOG ====================
let lastValidationLog = [];

function createValidationLog() {
  return [];
}

function logStep(log, step, status, detail) {
  log.push({
    step,
    status, // 'pass' | 'fail'
    detail,
    timestamp: new Date().toISOString(),
  });
}

// ==================== EVENT LOG ====================
const eventLog = [];

function addEvent(type, message, username) {
  eventLog.push({
    id: uuidv4().slice(0, 8),
    type,
    message,
    username,
    timestamp: new Date().toISOString(),
  });
  // Keep last 50 events
  if (eventLog.length > 50) eventLog.shift();
}

// ==================== TOKEN GENERATION ====================
function generateAccessToken(user) {
  const jti = uuidv4();
  const payload = {
    sub: user.id,
    username: user.username,
    role: user.role,
    tokenVersion: user.tokenVersion,
    jti,
    type: 'access',
  };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  return { token, jti, payload };
}

function generateRefreshToken(user) {
  const jti = uuidv4();
  const payload = {
    sub: user.id,
    username: user.username,
    tokenVersion: user.tokenVersion,
    jti,
    type: 'refresh',
  };
  const token = jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
  return { token, jti };
}

// ==================== AUTH MIDDLEWARE ====================
function validateToken(req, res, next) {
  const log = createValidationLog();
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logStep(log, 'Token Present', 'fail', 'No Bearer token found in Authorization header');
    lastValidationLog = log;
    addEvent('error', 'Request rejected: No token provided', 'unknown');
    return res.status(401).json({ error: 'No token provided', validationLog: log });
  }

  const token = authHeader.split(' ')[1];

  // Step 1: Signature Verification
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });
    logStep(log, 'Signature Verification', 'pass', `Valid signature — algorithm: HS256, token ID: ${decoded.jti?.slice(0, 8)}...`);
  } catch (err) {
    logStep(log, 'Signature Verification', 'fail', `Invalid signature: ${err.message}`);
    lastValidationLog = log;
    addEvent('error', 'Request rejected: Invalid signature', 'unknown');
    return res.status(401).json({ error: 'Invalid token signature', validationLog: log });
  }

  // Step 2: Expiry Check
  const now = Math.floor(Date.now() / 1000);
  if (decoded.exp && decoded.exp < now) {
    logStep(log, 'Expiry Check', 'fail', `Token expired at ${new Date(decoded.exp * 1000).toISOString()}`);
    lastValidationLog = log;
    addEvent('warning', `Token expired for ${decoded.username}`, decoded.username);
    return res.status(401).json({ error: 'Token expired', validationLog: log });
  }
  const remainingMin = ((decoded.exp - now) / 60).toFixed(1);
  logStep(log, 'Expiry Check', 'pass', `Token valid — expires in ${remainingMin} minutes`);

  // Step 3: Token Version Validation
  const user = Object.values(usersDB).find((u) => u.id === decoded.sub);
  if (!user) {
    logStep(log, 'Token Version Check', 'fail', 'User not found in database');
    lastValidationLog = log;
    return res.status(401).json({ error: 'User not found', validationLog: log });
  }

  if (decoded.tokenVersion !== user.tokenVersion) {
    logStep(
      log,
      'Token Version Check',
      'fail',
      `Version mismatch — token has v${decoded.tokenVersion}, DB has v${user.tokenVersion}. Token was invalidated via logout/role change.`
    );
    lastValidationLog = log;
    addEvent('error', `Version mismatch for ${user.username} (v${decoded.tokenVersion} ≠ v${user.tokenVersion})`, user.username);
    return res.status(401).json({ error: 'Token version mismatch — token has been revoked', validationLog: log });
  }
  logStep(log, 'Token Version Check', 'pass', `Version match — token v${decoded.tokenVersion} == DB v${user.tokenVersion}`);

  // Step 4: Blacklist Check
  if (tokenBlacklist.has(decoded.jti)) {
    const entry = tokenBlacklist.get(decoded.jti);
    logStep(
      log,
      'Blacklist Check (Redis)',
      'fail',
      `Token JTI ${decoded.jti.slice(0, 8)}... found in blacklist — revoked at ${new Date(entry.revokedAt).toISOString()}`
    );
    lastValidationLog = log;
    addEvent('error', `Blacklisted token used by ${user.username}`, user.username);
    return res.status(401).json({ error: 'Token has been revoked (blacklisted)', validationLog: log });
  }
  logStep(log, 'Blacklist Check (Redis)', 'pass', `Token JTI ${decoded.jti.slice(0, 8)}... not in blacklist — O(1) lookup`);

  lastValidationLog = log;
  req.user = decoded;
  req.dbUser = user;
  next();
}

// ==================== ROUTES ====================

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = usersDB[username];

  if (!user || user.password !== password) {
    addEvent('error', `Failed login attempt for "${username}"`, username);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  addEvent('success', `${username} logged in — Access Token (jti: ${accessToken.jti.slice(0, 8)}...) + Refresh Token issued`, username);

  res.json({
    message: 'Login successful',
    accessToken: accessToken.token,
    refreshToken: refreshToken.token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    tokenDetails: {
      jti: accessToken.jti,
      expiresIn: ACCESS_TOKEN_EXPIRY,
      payload: accessToken.payload,
    },
  });
});

// Protected Route
app.get('/api/protected', validateToken, (req, res) => {
  addEvent('success', `${req.user.username} accessed protected resource`, req.user.username);
  res.json({
    message: '🔐 Access Granted — You have reached the protected resource!',
    user: {
      id: req.user.sub,
      username: req.user.username,
      role: req.user.role,
      tokenVersion: req.user.tokenVersion,
    },
    validationLog: lastValidationLog,
    serverTime: new Date().toISOString(),
  });
});

// Logout (bump token version)
app.post('/api/logout', (req, res) => {
  const { username } = req.body;
  const user = usersDB[username];

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const oldVersion = user.tokenVersion;
  user.tokenVersion += 1;

  addEvent(
    'warning',
    `${username} logged out — token version bumped from v${oldVersion} → v${user.tokenVersion}. All existing tokens invalidated.`,
    username
  );

  res.json({
    message: `Logged out — token version incremented from v${oldVersion} to v${user.tokenVersion}`,
    oldVersion,
    newVersion: user.tokenVersion,
    effect: 'All existing access tokens for this user are now invalid',
  });
});

// Revoke specific token (add to blacklist)
app.post('/api/revoke-token', (req, res) => {
  const { jti, expiresAt } = req.body;

  if (!jti) {
    return res.status(400).json({ error: 'jti is required' });
  }

  const expiry = expiresAt ? new Date(expiresAt).getTime() : Date.now() + 15 * 60 * 1000;

  tokenBlacklist.set(jti, {
    revokedAt: Date.now(),
    expiresAt: expiry,
  });

  addEvent('warning', `Token ${jti.slice(0, 8)}... added to blacklist (simulated Redis). Auto-expires at ${new Date(expiry).toISOString()}`, 'system');

  res.json({
    message: `Token ${jti.slice(0, 8)}... has been blacklisted`,
    jti,
    revokedAt: new Date().toISOString(),
    autoExpiresAt: new Date(expiry).toISOString(),
    blacklistSize: tokenBlacklist.size,
  });
});

// Change role
app.post('/api/change-role', (req, res) => {
  const { username, newRole } = req.body;
  const user = usersDB[username];

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const oldRole = user.role;
  const oldVersion = user.tokenVersion;
  user.role = newRole;
  user.tokenVersion += 1;

  addEvent(
    'warning',
    `${username} role changed: ${oldRole} → ${newRole}. Token version bumped v${oldVersion} → v${user.tokenVersion}. Re-authentication required.`,
    username
  );

  res.json({
    message: `Role changed from "${oldRole}" to "${newRole}"`,
    oldRole,
    newRole,
    oldVersion,
    newVersion: user.tokenVersion,
    effect: 'User must re-authenticate to get new tokens with updated role',
  });
});

// Refresh token
app.post('/api/refresh', (req, res) => {
  const { refreshToken, username } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = Object.values(usersDB).find((u) => u.id === decoded.sub);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (decoded.tokenVersion !== user.tokenVersion) {
      addEvent('error', `Refresh token rejected for ${user.username} — version mismatch`, user.username);
      return res.status(401).json({
        error: 'Refresh token version mismatch — please login again',
        tokenVersion: decoded.tokenVersion,
        dbVersion: user.tokenVersion,
      });
    }

    const newAccessToken = generateAccessToken(user);
    addEvent('success', `${user.username} refreshed access token — new jti: ${newAccessToken.jti.slice(0, 8)}...`, user.username);

    res.json({
      message: 'Token refreshed successfully',
      accessToken: newAccessToken.token,
      tokenDetails: {
        jti: newAccessToken.jti,
        expiresIn: ACCESS_TOKEN_EXPIRY,
        payload: newAccessToken.payload,
      },
    });
  } catch (err) {
    addEvent('error', 'Refresh token invalid or expired', username || 'unknown');
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

// System status
app.get('/api/status', (req, res) => {
  const users = Object.values(usersDB).map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    tokenVersion: u.tokenVersion,
  }));

  const blacklist = [];
  for (const [jti, entry] of tokenBlacklist.entries()) {
    blacklist.push({
      jti: jti.slice(0, 8) + '...',
      fullJti: jti,
      revokedAt: new Date(entry.revokedAt).toISOString(),
      expiresAt: new Date(entry.expiresAt).toISOString(),
      ttlSeconds: Math.max(0, Math.floor((entry.expiresAt - Date.now()) / 1000)),
    });
  }

  res.json({ users, blacklist, blacklistSize: tokenBlacklist.size });
});

// Validation log
app.get('/api/validation-log', (req, res) => {
  res.json({ validationLog: lastValidationLog });
});

// Event log
app.get('/api/events', (req, res) => {
  res.json({ events: eventLog.slice().reverse() });
});

// ==================== START SERVER ====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🔐 Revocable Stateless JWT Demo Server`);
  console.log(`   Running on http://localhost:${PORT}`);
  console.log(`\n   Demo Credentials:`);
  console.log(`   ├─ admin / admin123  (role: admin)`);
  console.log(`   └─ user  / user123   (role: user)\n`);
});
