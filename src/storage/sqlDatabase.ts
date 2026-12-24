/** The part of expo-sqlite's database that storage uses. */
export interface SqlDatabase {
  execSync(sql: string): void;
  runSync(sql: string, params: (string | number)[]): { lastInsertRowId: number; changes: number };
  getAllSync<T>(sql: string, params: (string | number)[]): T[];
}
