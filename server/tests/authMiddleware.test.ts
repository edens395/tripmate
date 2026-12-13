import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { authenticate } from '../src/middleware/auth';
import { generateTokens } from '../src/services/tokens';

// A small app with one protected route, so the middleware can be tested
// before the real protected routes (posts, profile) exist.
const app = express();
app.get('/protected', authenticate, (req, res) => {
  res.json({ userId: req.user!._id });
});

const userId = '6758a1f2c3d4e5f6a7b8c9d0';

describe('authenticate middleware', () => {
  it('lets a request with a valid Bearer token through and sets req.user', async () => {
    const { accessToken } = generateTokens(userId);
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.userId).toBe(userId);
  });

  it('returns 401 without an Authorization header', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
  });

  it('returns 401 for a scheme other than Bearer', async () => {
    const { accessToken } = generateTokens(userId);
    const res = await request(app).get('/protected').set('Authorization', `JWT ${accessToken}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 for a token signed with another secret', async () => {
    const fake = jwt.sign({ _id: userId }, 'not-the-real-secret');
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${fake}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 for a refresh token', async () => {
    const { refreshToken } = generateTokens(userId);
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${refreshToken}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 when the access token has expired', async () => {
    const expired = jwt.sign(
      { _id: userId, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.ACCESS_TOKEN_SECRET!,
    );
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });
});
