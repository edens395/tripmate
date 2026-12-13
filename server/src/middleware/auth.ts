import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../services/tokens';

declare global {
  namespace Express {
    interface Request {
      user?: { _id: string };
    }
  }
}

/**
 * Protects a route. Expects "Authorization: Bearer <accessToken>".
 * On success sets req.user._id to the logged-in user's id.
 * Document protected routes in Swagger with `security: [{ bearerAuth: [] }]`.
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const [scheme, token] = header?.split(' ') ?? [];

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Missing access token' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { _id: payload._id };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired access token' });
  }
}
