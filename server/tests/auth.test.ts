import request from 'supertest';
import { createApp } from '../src/app';
import { User } from '../src/models/user';
import { connectTestDb, clearTestDb, closeTestDb } from './helpers/db';

const app = createApp();

const testUser = {
  email: 'eden@example.com',
  password: 'secret123',
  username: 'eden',
};

beforeAll(async () => {
  await connectTestDb();
  await clearTestDb();
});

afterAll(async () => {
  await clearTestDb();
  await closeTestDb();
});

async function signupAndLogin() {
  await request(app).post('/api/auth/signup').send(testUser);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: testUser.email, password: testUser.password });
  return res.body as { accessToken: string; refreshToken: string; _id: string };
}

describe('POST /api/auth/signup', () => {
  beforeEach(clearTestDb);

  it('creates a user and hides the password', async () => {
    const res = await request(app).post('/api/auth/signup').send(testUser);

    expect(res.status).toBe(201);
    expect(res.body._id).toBeDefined();
    expect(res.body.email).toBe(testUser.email);
    expect(res.body.username).toBe(testUser.username);
    expect(res.body.password).toBeUndefined();
    expect(res.body.refreshTokens).toBeUndefined();
  });

  it('stores the password hashed with bcrypt', async () => {
    await request(app).post('/api/auth/signup').send(testUser);
    const user = await User.findOne({ email: testUser.email });

    expect(user!.password).not.toBe(testUser.password);
    expect(user!.password.startsWith('$2')).toBe(true);
  });

  it('rejects an email that is already registered', async () => {
    await request(app).post('/api/auth/signup').send(testUser);
    const res = await request(app).post('/api/auth/signup').send(testUser);

    expect(res.status).toBe(409);
  });

  it('treats emails case-insensitively', async () => {
    await request(app).post('/api/auth/signup').send(testUser);
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ ...testUser, email: 'EDEN@example.com' });

    expect(res.status).toBe(409);
  });

  it.each([
    ['missing email', { password: 'secret123', username: 'eden' }],
    ['missing password', { email: 'eden@example.com', username: 'eden' }],
    ['missing username', { email: 'eden@example.com', password: 'secret123' }],
    ['invalid email', { ...testUser, email: 'not-an-email' }],
    ['short password', { ...testUser, password: '12345' }],
  ])('returns 400 for %s', async (_name, body) => {
    const res = await request(app).post('/api/auth/signup').send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });
});

describe('POST /api/auth/login', () => {
  beforeAll(async () => {
    await clearTestDb();
    await request(app).post('/api/auth/signup').send(testUser);
  });

  it('returns an access token, a refresh token and the user id', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body._id).toBeDefined();
  });

  it('keeps one refresh token per login (multiple devices)', async () => {
    await clearTestDb();
    await request(app).post('/api/auth/signup').send(testUser);
    const creds = { email: testUser.email, password: testUser.password };
    await request(app).post('/api/auth/login').send(creds);
    await request(app).post('/api/auth/login').send(creds);

    const user = await User.findOne({ email: testUser.email });
    expect(user!.refreshTokens).toHaveLength(2);
  });

  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('rejects an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: testUser.password });

    expect(res.status).toBe(401);
  });

  it('returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: testUser.email });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/refresh', () => {
  beforeEach(clearTestDb);

  it('returns a new token pair and invalidates the old refresh token', async () => {
    const { refreshToken } = await signupAndLogin();

    const res = await request(app).post('/api/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.refreshToken).not.toBe(refreshToken);

    const user = await User.findById(res.body._id);
    expect(user!.refreshTokens).toEqual([res.body.refreshToken]);
  });

  it('revokes all tokens when an old refresh token is reused', async () => {
    const { refreshToken: oldToken } = await signupAndLogin();
    const first = await request(app).post('/api/auth/refresh').send({ refreshToken: oldToken });
    const newToken = first.body.refreshToken;

    // Someone uses the old token again: blocked.
    const reuse = await request(app).post('/api/auth/refresh').send({ refreshToken: oldToken });
    expect(reuse.status).toBe(401);

    // And the new token no longer works either.
    const afterReuse = await request(app).post('/api/auth/refresh').send({ refreshToken: newToken });
    expect(afterReuse.status).toBe(401);

    const user = await User.findOne({ email: testUser.email });
    expect(user!.refreshTokens).toHaveLength(0);
  });

  it('rejects an access token used as a refresh token', async () => {
    const { accessToken } = await signupAndLogin();
    const res = await request(app).post('/api/auth/refresh').send({ refreshToken: accessToken });

    expect(res.status).toBe(401);
  });

  it('rejects a missing or garbage refresh token', async () => {
    const missing = await request(app).post('/api/auth/refresh').send({});
    const garbage = await request(app).post('/api/auth/refresh').send({ refreshToken: 'abc' });

    expect(missing.status).toBe(401);
    expect(garbage.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  beforeEach(clearTestDb);

  it('removes the refresh token so it cannot be used again', async () => {
    const { refreshToken } = await signupAndLogin();

    const res = await request(app).post('/api/auth/logout').send({ refreshToken });
    expect(res.status).toBe(200);

    const refreshRes = await request(app).post('/api/auth/refresh').send({ refreshToken });
    expect(refreshRes.status).toBe(401);
  });

  it('only logs out the device that sent the token', async () => {
    const device1 = await signupAndLogin();
    const device2 = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: testUser.email, password: testUser.password })
    ).body;

    await request(app).post('/api/auth/logout').send({ refreshToken: device1.refreshToken });

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: device2.refreshToken });
    expect(res.status).toBe(200);
  });

  it('revokes all tokens when logging out with an already used token', async () => {
    const { refreshToken: oldToken } = await signupAndLogin();
    await request(app).post('/api/auth/refresh').send({ refreshToken: oldToken });

    const res = await request(app).post('/api/auth/logout').send({ refreshToken: oldToken });
    expect(res.status).toBe(401);

    const user = await User.findOne({ email: testUser.email });
    expect(user!.refreshTokens).toHaveLength(0);
  });

  it('rejects a missing refresh token', async () => {
    const res = await request(app).post('/api/auth/logout').send({});

    expect(res.status).toBe(401);
  });
});
