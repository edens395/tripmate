import { Request, Response } from 'express';
import { User, UserDocument } from '../models/user';
import { generateTokens, verifyRefreshToken } from '../services/tokens';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

async function issueTokens(user: UserDocument) {
  const tokens = generateTokens(user._id.toString());
  user.refreshTokens.push(tokens.refreshToken);
  await user.save();
  return { ...tokens, _id: user._id };
}

export async function signup(req: Request, res: Response) {
  const { email, password, username } = req.body ?? {};

  if (!isNonEmptyString(email) || !isNonEmptyString(password) || !isNonEmptyString(username)) {
    return res.status(400).json({ message: 'email, password and username are required' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Invalid email' });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }

  const exists = await User.findOne({ email: email.toLowerCase().trim() });
  if (exists) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const user = await User.create({ email, password, username });
  return res.status(201).json(user);
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body ?? {};

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }

  return res.status(200).json(await issueTokens(user));
}

/**
 * Checks a refresh token against the DB.
 * If the token is signed correctly but is not in the user's list, it was
 * already used, so someone may have stolen it: all of the user's tokens are
 * revoked and the user must log in again.
 */
async function findUserByRefreshToken(token: unknown): Promise<UserDocument | null> {
  if (!isNonEmptyString(token)) return null;

  let userId: string;
  try {
    userId = verifyRefreshToken(token)._id;
  } catch {
    return null;
  }

  const user = await User.findById(userId);
  if (!user) return null;

  if (!user.refreshTokens.includes(token)) {
    user.refreshTokens = [];
    await user.save();
    return null;
  }
  return user;
}

export async function refresh(req: Request, res: Response) {
  const token = req.body?.refreshToken;
  const user = await findUserByRefreshToken(token);
  if (!user) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }

  // Rotation: the used token is removed and a new pair is issued.
  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  return res.status(200).json(await issueTokens(user));
}

export async function logout(req: Request, res: Response) {
  const token = req.body?.refreshToken;
  const user = await findUserByRefreshToken(token);
  if (!user) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }

  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  await user.save();
  return res.status(200).json({ message: 'Logged out' });
}
