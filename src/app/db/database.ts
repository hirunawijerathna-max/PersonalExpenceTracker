import { type SQLiteDatabase } from 'expo-sqlite';

export interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
}

// 1. Initialize database and create the expenses table
export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

// 2. CREATE: Insert a new expense
export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string
): Promise<number> {
  const date = new Date().toISOString().split('T')[0];
  const result = await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    [title, amount, category, date]
  );
  return result.lastInsertRowId;
}

// 3. READ: Fetch filtered and searched expenses (newest first)
export async function getFilteredExpenses(
  db: SQLiteDatabase,
  categoryFilter: string,
  searchQuery: string
): Promise<Expense[]> {
  const searchPattern = `%${searchQuery.trim()}%`;

  if (categoryFilter === 'All') {
    return await db.getAllAsync<Expense>(
      'SELECT * FROM expenses WHERE title LIKE ? ORDER BY id DESC',
      [searchPattern]
    );
  } else {
    return await db.getAllAsync<Expense>(
      'SELECT * FROM expenses WHERE category = ? AND title LIKE ? ORDER BY id DESC',
      [categoryFilter, searchPattern]
    );
  }
}

// 4. AGGREGATE: Compute total sum for active filter and search
export async function getFilteredTotal(
  db: SQLiteDatabase,
  categoryFilter: string,
  searchQuery: string
): Promise<number> {
  const searchPattern = `%${searchQuery.trim()}%`;
  let row: { total: number | null } | null;

  if (categoryFilter === 'All') {
    row = await db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(amount) as total FROM expenses WHERE title LIKE ?',
      [searchPattern]
    );
  } else {
    row = await db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(amount) as total FROM expenses WHERE category = ? AND title LIKE ?',
      [categoryFilter, searchPattern]
    );
  }

  return row?.total ?? 0;
}

// 5. UPDATE: Edit an existing expense by ID
export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string
): Promise<void> {
  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    [title, amount, category, id]
  );
}

// 6. DELETE: Remove an expense by ID
export async function deleteExpense(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}
