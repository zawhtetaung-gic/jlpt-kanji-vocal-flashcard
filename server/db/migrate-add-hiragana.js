// Non-destructive migration: adds a `hiragana` column to vocab2 for existing
// databases (fresh installs get it via schema.sql / setup-table.js).
// Safe to run multiple times.
require('dotenv').config();
const pool = require('../src/db');

async function columnExists(table, column) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].cnt > 0;
}

(async () => {
  try {
    if (!(await columnExists('vocab2', 'hiragana'))) {
      console.log('Adding hiragana column to vocab2...');
      await pool.query(`ALTER TABLE vocab2 ADD COLUMN hiragana VARCHAR(255) NULL AFTER jp`);
      console.log('hiragana column added to vocab2.');
    } else {
      console.log('hiragana column already exists on vocab2.');
    }
    console.log('Migration complete.');
    await pool.end();
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
})();
