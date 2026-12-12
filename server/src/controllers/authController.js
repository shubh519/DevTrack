const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { COOKIE_NAME } = require('../middleware/requireAuth');

const TOKEN_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: TOKEN_LIFETIME_MS,
  };
}

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: '7d',
  });
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

async function register(req, res, next) {
  try {
    const email = req.body.email.toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = new User({
      name: req.body.name.trim(),
      email,
      password: req.body.password,
    });
    await user.save();

    res.cookie(COOKIE_NAME, createToken(user._id), cookieOptions());
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(req.body.password))) {
      return res.status(401).json({ message: 'Email or password is incorrect' });
    }

    res.cookie(COOKIE_NAME, createToken(user._id), cookieOptions());
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
  return res.status(200).json({ message: 'Logged out' });
}

function currentUser(req, res) {
  return res.status(200).json({ user: publicUser(req.user) });
}

module.exports = { cookieOptions, currentUser, login, logout, register };
