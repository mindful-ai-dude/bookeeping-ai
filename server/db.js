import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize database
const db = new Database(join(__dirname, 'bookai.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create transactions table
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create index for faster queries
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
  CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
  CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
`);

// Insert sample data if table is empty
const count = db.prepare('SELECT COUNT(*) as count FROM transactions').get();
if (count.count === 0) {
    const insert = db.prepare(`
    INSERT INTO transactions (date, description, category, amount, type)
    VALUES (?, ?, ?, ?, ?)
  `);

    const sampleData = [
        // Income
        ['2025-12-01', 'Client Payment - Acme Corp', 'Sales', 15000, 'income'],
        ['2025-12-03', 'Consulting Services', 'Services', 4500, 'income'],
        ['2025-12-05', 'Product Sales', 'Sales', 8200, 'income'],
        ['2025-12-08', 'Subscription Revenue', 'Recurring', 3200, 'income'],
        ['2025-12-10', 'Freelance Project', 'Services', 2800, 'income'],
        ['2025-12-12', 'Affiliate Commission', 'Commission', 1500, 'income'],
        // Expenses
        ['2025-12-02', 'Office Rent', 'Rent', 2500, 'expense'],
        ['2025-12-04', 'Software Subscriptions', 'Software', 450, 'expense'],
        ['2025-12-06', 'Marketing Campaign', 'Marketing', 1200, 'expense'],
        ['2025-12-07', 'Employee Salaries', 'Payroll', 8500, 'expense'],
        ['2025-12-09', 'Office Supplies', 'Supplies', 320, 'expense'],
        ['2025-12-11', 'Cloud Hosting', 'Technology', 680, 'expense'],
        ['2025-12-13', 'Professional Services', 'Legal', 1500, 'expense'],
    ];

    const insertMany = db.transaction(() => {
        for (const row of sampleData) {
            insert.run(...row);
        }
    });

    insertMany();
    console.log('📊 Sample transaction data inserted');
}

// Database helper functions
export const dbHelpers = {
    // Get all transactions
    getAll: () => {
        return db.prepare('SELECT * FROM transactions ORDER BY date DESC').all();
    },

    // Get transaction by ID
    getById: (id) => {
        return db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    },

    // Create transaction
    create: (data) => {
        const stmt = db.prepare(`
      INSERT INTO transactions (date, description, category, amount, type)
      VALUES (?, ?, ?, ?, ?)
    `);
        const result = stmt.run(data.date, data.description, data.category, data.amount, data.type);
        return { id: result.lastInsertRowid, ...data };
    },

    // Update transaction
    update: (id, data) => {
        const stmt = db.prepare(`
      UPDATE transactions 
      SET date = ?, description = ?, category = ?, amount = ?, type = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
        stmt.run(data.date, data.description, data.category, data.amount, data.type, id);
        return dbHelpers.getById(id);
    },

    // Delete transaction
    delete: (id) => {
        const stmt = db.prepare('DELETE FROM transactions WHERE id = ?');
        return stmt.run(id);
    },

    // Get summary stats
    getSummary: () => {
        const totalIncome = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'income'
    `).get();

        const totalExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'expense'
    `).get();

        const categoryBreakdown = db.prepare(`
      SELECT category, SUM(amount) as total, type
      FROM transactions
      GROUP BY category, type
      ORDER BY total DESC
    `).all();

        const monthlyData = db.prepare(`
      SELECT 
        strftime('%Y-%m', date) as month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
      FROM transactions
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `).all();

        return {
            totalIncome: totalIncome.total,
            totalExpenses: totalExpenses.total,
            netIncome: totalIncome.total - totalExpenses.total,
            profitMargin: totalIncome.total > 0
                ? ((totalIncome.total - totalExpenses.total) / totalIncome.total * 100).toFixed(1)
                : 0,
            categoryBreakdown,
            monthlyData: monthlyData.reverse()
        };
    },

    // Bulk import from CSV
    bulkImport: (transactions) => {
        const insert = db.prepare(`
      INSERT INTO transactions (date, description, category, amount, type)
      VALUES (?, ?, ?, ?, ?)
    `);

        const insertMany = db.transaction((items) => {
            for (const item of items) {
                insert.run(item.date, item.description, item.category, item.amount, item.type);
            }
        });

        insertMany(transactions);
        return { imported: transactions.length };
    },

    // Get financial context for AI
    getFinancialContext: () => {
        const summary = dbHelpers.getSummary();
        const recentTransactions = db.prepare(`
      SELECT * FROM transactions ORDER BY date DESC LIMIT 20
    `).all();

        return {
            summary,
            recentTransactions
        };
    }
};

export default db;
