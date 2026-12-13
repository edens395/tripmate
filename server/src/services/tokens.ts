import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';

export interface TokenPayload {
  _id: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

function getSecret(name: 'ACCESS_TOKEN_SECRET' | 'REFRESH_TOKEN_SECRET'): string {
  const secret = process.env[name];
  if (!secret) throw new Error(`${name} is not set`);
  return secret;
}

export function generateTokens(userId: string): Tokens {
  const payload: TokenPayload = { _id: userId };
  const accessToken = jwt.sign(payload, getSecret('ACCESS_TOKEN_SECRET'), {
    expiresIn: (process.env.ACCESS_TOKEN_EXPIRES_IN || '15m') as SignOptions['expiresIn'],
  });
  // jti makes every refresh token unique, even two issued in the same second.
  const refreshToken = jwt.sign(payload, getSecret('REFRESH_TOKEN_SECRET'), {
    expiresIn: (process.env.REFRESH_TOKEN_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
    jwtid: crypto.randomUUID(),
  });
  return { accessToken, refreshToken };
}

// Both throw if the token is invalid or expired.
export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, getSecret('ACCESS_TOKEN_SECRET')) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, getSecret('REFRESH_TOKEN_SECRET')) as TokenPayload;
}
