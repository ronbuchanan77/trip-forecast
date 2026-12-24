export type SqlValue = string | number | null;

/** The part of expo-sqlite's database that storage uses. */
export interface SqlDatabase {
  execSync(sql: string): void;
  runSync(sql: string, params: SqlValue[]): { lastInsertRowId: number; changes: number };
  getAllSync<T>(sql: string, params: SqlValue[]): T[];
}
