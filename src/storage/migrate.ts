import type { SqlDatabase } from './sqlDatabase';

/**
 * Brings the database up to date. Each migration runs once, in order.
 * Only ever add to the end of the list: released migrations must not change.
 */
export function migrate(db: SqlDatabase, migrations: string[]): void {
  const [{ user_version: version }] = db.getAllSync<{ user_version: number }>(
    'PRAGMA user_version',
    [],
  );
  if (version > migrations.length) {
    throw new Error('These trips were saved by a newer version of the app. Please update the app.');
  }

  migrations.slice(version).forEach((sql, index) => {
    db.execSync('BEGIN');
    try {
      db.execSync(sql);
      db.execSync(`PRAGMA user_version = ${version + index + 1}`);
      db.execSync('COMMIT');
    } catch (error) {
      db.execSync('ROLLBACK');
      throw error;
    }
  });
}
