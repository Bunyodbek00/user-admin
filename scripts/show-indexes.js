require('dotenv').config({ quiet: true });
const { sequelize } = require('../src/db');

sequelize.query(
  `SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users' ORDER BY indexname`,
  { type: sequelize.QueryTypes.SELECT },
).then(rows => {
  console.table(rows);
  return sequelize.close();
});
