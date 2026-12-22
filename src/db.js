const { Sequelize, DataTypes } = require('sequelize');

const databaseUrl = process.env.DATABASE_URL || 'postgres://postgres@localhost:5432/useradmin';
const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(databaseUrl);

const sequelize = new Sequelize(databaseUrl, {
  dialect: 'postgres',
  logging: false,
  dialectOptions: isLocal ? { keepAlive: true } : { keepAlive: true, ssl: { require: true, rejectUnauthorized: false } },
  pool: { max: 5, min: 0, idle: 10000, evict: 10000, acquire: 30000 },
  retry: { max: 3 },
});

const EMAIL_INDEX_NAME = 'users_email_unique_idx';

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    set(value) {
      this.setDataValue('email', String(value).trim().toLowerCase());
    },
  },
  passwordHash: { type: DataTypes.STRING, allowNull: false, field: 'password_hash' },
  status: {
    type: DataTypes.ENUM('unverified', 'active', 'blocked'),
    allowNull: false,
    defaultValue: 'unverified',
  },
  verifiedAt: { type: DataTypes.DATE, field: 'verified_at' },
  verificationToken: { type: DataTypes.STRING(64), field: 'verification_token' },
  lastLoginAt: { type: DataTypes.DATE, field: 'last_login_at' },
}, {
  tableName: 'users',
  underscored: true,
  indexes: [
    { name: EMAIL_INDEX_NAME, unique: true, fields: ['email'] },
    { name: 'users_verification_token_idx', fields: ['verification_token'] },
    { name: 'users_last_login_at_idx', fields: ['last_login_at'] },
  ],
});

module.exports = { sequelize, User, EMAIL_INDEX_NAME };
