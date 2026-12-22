const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const { UniqueConstraintError } = require('sequelize');
const { User, EMAIL_INDEX_NAME } = require('../db');
const { sendVerificationEmail } = require('../mail');
const { redirectIfSignedIn } = require('../middleware/auth');

const router = express.Router();
const REMEMBER_ME_MS = 30 * 24 * 60 * 60 * 1000;

function baseUrl(req) {
  return process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
}

router.get('/register', redirectIfSignedIn, (req, res) => {
  res.render('register', { values: {} });
});

router.post('/register', redirectIfSignedIn, async (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const password = req.body.password || '';
  const values = { name, email };

  if (!name || !email || !password) {
    return res.status(400).render('register', { values, error: 'Please fill in the name, e-mail and password.' });
  }
  if (name.length > 100 || email.length > 255) {
    return res.status(400).render('register', { values, error: 'The name can be at most 100 characters and the e-mail at most 255.' });
  }
  if (!validator.isEmail(email)) {
    return res.status(400).render('register', { values, error: 'Please enter a valid e-mail address, e.g. name@example.com.' });
  }

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      verificationToken: crypto.randomBytes(32).toString('hex'),
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError && isEmailIndexError(err)) {
      return res.status(409).render('register', { values, error: 'A user with this e-mail is already registered.' });
    }
    console.error(err);
    return res.status(500).render('register', { values, error: 'Registration failed. Please try again.' });
  }

  const verifyUrl = `${baseUrl(req)}/verify/${user.verificationToken}`;
  sendVerificationEmail(user, verifyUrl).catch(err => console.error('[mail] Could not send e-mail:', err.message));

  req.flash('success', `Registration complete. A confirmation link has been sent to ${user.email}. You can sign in now.`);
  res.redirect('/login');
});

function isEmailIndexError(err) {
  const constraint = err.parent && err.parent.constraint;
  return constraint === EMAIL_INDEX_NAME || err.fields && 'email' in err.fields;
}

router.get('/verify/:token', async (req, res) => {
  const user = await User.findOne({ where: { verificationToken: req.params.token } });
  if (!user) {
    req.flash('danger', 'This confirmation link is invalid or has already been used.');
    return res.redirect('/login');
  }

  if (user.status === 'unverified') user.status = 'active';
  user.verifiedAt = new Date();
  user.verificationToken = null;
  await user.save();

  req.flash('success', 'Your e-mail has been confirmed.');
  res.redirect(req.session.userId ? '/' : '/login');
});

router.get('/login', redirectIfSignedIn, (req, res) => {
  res.render('login', { values: {} });
});

router.post('/login', redirectIfSignedIn, async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const values = { email };

  const user = email ? await User.findOne({ where: { email } }) : null;
  const passwordOk = user && await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) {
    return res.status(401).render('login', { values, error: 'Wrong e-mail or password.' });
  }
  if (user.status === 'blocked') {
    return res.status(403).render('login', { values, error: 'Your account is blocked.' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  req.session.regenerate(err => {
    if (err) return res.status(500).render('login', { values, error: 'Could not sign in. Please try again.' });
    req.session.userId = user.id;
    req.session.cookie.maxAge = req.body.remember ? REMEMBER_ME_MS : null;
    res.redirect('/');
  });
});

router.post('/logout', (req, res) => {
  req.session.regenerate(() => {
    req.flash('success', 'You have signed out.');
    res.redirect('/login');
  });
});

module.exports = router;
