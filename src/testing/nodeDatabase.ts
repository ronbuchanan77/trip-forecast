import BetterSqlite3 from 'better-sqlite3';

import type { SqlDatabase, SqlValue } from '@/storage/sqlDatabase';

/** A real SQLite database for tests, with the same methods the app uses from expo-sqlite. */
export function openNodeDatabase(path: string): SqlDatabase & { closeSync(): void } {
  const db = new BetterSqlite3(path);
  return {
    execSync: (sql) => void db.exec(sql),
    runSync: (sql, params) => {
      const result = db.prepare(sql).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: result.changes };
    },
    getAllSync: <T>(sql: string, params: SqlValue[]) => db.prepare(sql).all(...params) as T[],
    closeSync: () => void db.close(),
  };
}
