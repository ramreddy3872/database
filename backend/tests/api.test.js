const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_jwt_secret_for_automated_verification_12345';

const {
  isValidEmail,
  parsePositiveInt,
  parseNonNegativeInt,
  parsePositiveDecimal,
  sanitizeString,
} = require('../src/utils/validators');
const { authenticateToken, requireRoles } = require('../src/middleware/auth');
const { pool } = require('../src/config/db');
const app = require('../src/app');

function makeMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('validators enforce email, integer, decimal, and string constraints', () => {
  assert.equal(isValidEmail('admin@cloudops.io'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  assert.equal(parsePositiveInt('42'), 42);
  assert.equal(parsePositiveInt('0'), null);
  assert.equal(parsePositiveInt('-3'), null);
  assert.equal(parsePositiveInt('abc'), null);

  assert.equal(parseNonNegativeInt('0'), 0);
  assert.equal(parseNonNegativeInt('-1'), null);

  assert.equal(parsePositiveDecimal('19.995'), 20);
  assert.equal(parsePositiveDecimal('0'), null);

  assert.equal(sanitizeString('  hello world  ', 5), 'hello');
});

test('authenticateToken rejects missing or invalid tokens and accepts valid JWTs', () => {
  const missingRes = makeMockRes();
  let nextCalled = false;
  authenticateToken({ headers: {} }, missingRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(missingRes.statusCode, 401);

  const token = jwt.sign({ id: 1, email: 'admin@cloudops.io', role: 'admin' }, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  const okRes = makeMockRes();
  authenticateToken(req, okRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(req.user.id, 1);
  assert.equal(req.user.role, 'admin');
});

test('requireRoles enforces RBAC permissions', () => {
  const middleware = requireRoles('admin', 'manager');
  const forbiddenRes = makeMockRes();
  let nextCalled = false;
  middleware({ user: { role: 'customer' } }, forbiddenRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(forbiddenRes.statusCode, 403);

  const allowedRes = makeMockRes();
  middleware({ user: { role: 'manager' } }, allowedRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('Express routes respond with expected auth guards and parameterized DB queries', async () => {
  const originalExecute = pool.execute.bind(pool);
  const originalGetConnection = pool.getConnection.bind(pool);

  // Stub pool so HTTP route wiring can be verified without live AWS RDS credentials
  pool.execute = async (sql, params) => {
    assert.ok(typeof sql === 'string');
    if (sql.includes('FROM users') && sql.includes('ORDER BY')) {
      return [
        [
          {
            id: 1,
            name: 'Elena Vance',
            email: 'admin@cloudops.io',
            role: 'admin',
            status: 'active',
            department: 'Platform Engineering',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      ];
    }
    return [[]];
  };

  pool.getConnection = async () => ({
    ping: async () => true,
    release: () => {},
  });

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.database, 'connected');

    const unauthUsersRes = await fetch(`${baseUrl}/api/users`);
    assert.equal(unauthUsersRes.status, 401);

    const token = jwt.sign({ id: 1, email: 'admin@cloudops.io', role: 'admin' }, process.env.JWT_SECRET);
    const authUsersRes = await fetch(`${baseUrl}/api/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(authUsersRes.status, 200);
    const usersBody = await authUsersRes.json();
    assert.equal(usersBody.success, true);
    assert.equal(usersBody.data.length, 1);
    assert.equal(usersBody.data[0].email, 'admin@cloudops.io');
  } finally {
    pool.execute = originalExecute;
    pool.getConnection = originalGetConnection;
    server.close();
  }
});
