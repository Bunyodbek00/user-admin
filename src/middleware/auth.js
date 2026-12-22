const { User } = require('../db');

async function requireActiveUser(req, res, next) {
  const userId = req.session.userId;
  if (!userId) {
    return res.redirect('/login');
  }

  const user = await User.findByPk(userId);
  if (!user || user.status === 'blocked') {
    const message = user ? 'Your account has been blocked.' : 'Your account no longer exists.';
    return req.session.regenerate(() => {
      req.flash('danger', message);
      res.redirect('/login');
    });
  }

  req.user = user;
  res.locals.currentUser = user;
  next();
}

function redirectIfSignedIn(req, res, next) {
  if (req.session.userId) return res.redirect('/');
  next();
}

module.exports = { requireActiveUser, redirectIfSignedIn };
