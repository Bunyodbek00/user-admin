require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const session = require('express-session');
const { Pool } = require('pg');
const PgSession = require('connect-pg-simple')(session);
const flash = require('connect-flash');
const { sequelize } = require('./db');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);

app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => { req.body = req.body || {}; next(); });
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/vendor/bootstrap', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap', 'dist')));
app.use('/vendor/bootstrap-icons', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap-icons', 'font')));

const sessionPool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres@localhost:5432/useradmin',
  ssl: sequelize.options.dialectOptions.ssl,
  max: 5,
  idleTimeoutMillis: 10000,
  keepAlive: true,
});
sessionPool.on('error', err => console.error('Session database connection error:', err.message));

app.use(session({
  store: new PgSession({ pool: sessionPool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProduction },
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.messages = ['success', 'warning', 'danger']
    .flatMap(type => req.flash(type).map(text => ({ type, text })));
  res.locals.currentUser = null;
  next();
});

app.use(authRoutes);
app.use(userRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  if (req.method === 'POST' && req.session && req.session.userId) {
    req.flash('danger', 'The operation failed. Please try again.');
    return res.redirect('/');
  }
  res.status(500).send('Something went wrong. Please reload the page.');
});

const port = process.env.PORT || 3000;

sequelize.sync()
  .then(() => app.listen(port, () => console.log(`User admin is running on port ${port}`)))
  .catch(err => {
    console.error('Could not connect to the database:', err.message);
    process.exit(1);
  });
