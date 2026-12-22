const express = require('express');
const { Op } = require('sequelize');
const dayjs = require('dayjs');
const relativeTime = require('dayjs/plugin/relativeTime');
const { sequelize, User } = require('../db');
const { requireActiveUser } = require('../middleware/auth');

dayjs.extend(relativeTime);

const router = express.Router();
router.use(requireActiveUser);

router.get('/', async (req, res) => {
  const users = await User.findAll({
    order: [[sequelize.literal('last_login_at'), 'DESC NULLS LAST'], ['createdAt', 'DESC']],
  });

  const rows = users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    status: u.status,
    isCurrent: u.id === req.user.id,
    lastLoginRelative: u.lastLoginAt ? dayjs(u.lastLoginAt).fromNow() : 'never',
    lastLoginExact: u.lastLoginAt ? dayjs(u.lastLoginAt).format('YYYY-MM-DD HH:mm:ss') : 'Never signed in',
    registeredExact: dayjs(u.createdAt).format('YYYY-MM-DD HH:mm:ss'),
  }));

  res.render('users', { rows });
});

function selectedIds(body) {
  const raw = [].concat(body.ids || []);
  return raw.map(Number).filter(Number.isInteger);
}

router.post('/users/block', async (req, res) => {
  const ids = selectedIds(req.body);
  if (!ids.length) return noSelection(req, res);
  const [count] = await User.update({ status: 'blocked' }, { where: { id: ids } });
  req.flash('success', `Blocked ${plural(count)}.`);
  res.redirect('/');
});

router.post('/users/unblock', async (req, res) => {
  const ids = selectedIds(req.body);
  if (!ids.length) return noSelection(req, res);
  const count = await sequelize.transaction(async transaction => {
    const [toActive] = await User.update(
      { status: 'active' },
      { where: { id: ids, status: 'blocked', verifiedAt: { [Op.ne]: null } }, transaction },
    );
    const [toUnverified] = await User.update(
      { status: 'unverified' },
      { where: { id: ids, status: 'blocked', verifiedAt: null }, transaction },
    );
    return toActive + toUnverified;
  });
  req.flash('success', `Unblocked ${plural(count)}.`);
  res.redirect('/');
});

router.post('/users/delete', async (req, res) => {
  const ids = selectedIds(req.body);
  if (!ids.length) return noSelection(req, res);
  const count = await User.destroy({ where: { id: ids } });
  req.flash('success', `Deleted ${plural(count)}.`);
  res.redirect('/');
});

router.post('/users/delete-unverified', async (req, res) => {
  const count = await User.destroy({ where: { status: 'unverified' } });
  req.flash('success', count ? `Deleted ${plural(count, 'unverified user')}.` : 'There are no unverified users.');
  res.redirect('/');
});

function noSelection(req, res) {
  req.flash('warning', 'Select at least one user first.');
  res.redirect('/');
}

function plural(count, word = 'user') {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

module.exports = router;
