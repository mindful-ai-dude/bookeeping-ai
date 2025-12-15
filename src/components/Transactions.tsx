import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Filter, X, Save } from 'lucide-react';

interface Transaction {
    id: number;
    date: string;
    description: string;
    category: string;
    amount: number;
    type: 'income' | 'expense';
}

const categories = ['Sales', 'Services', 'Recurring', 'Commission', 'Rent', 'Software', 'Marketing', 'Payroll', 'Supplies', 'Technology', 'Legal', 'Other'];

export default function Transactions() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        description: '',
        category: 'Sales',
        amount: '',
        type: 'income' as 'income' | 'expense'
    });

    useEffect(() => {
        fetchTransactions();
    }, []);

    async function fetchTransactions() {
        try {
            const res = await fetch('/api/transactions');
            const data = await res.json();
            setTransactions(data);
        } catch (error) {
            console.error('Failed to fetch transactions:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const payload = {
            ...formData,
            amount: parseFloat(formData.amount)
        };

        try {
            if (editingId) {
                await fetch(`/api/transactions/${editingId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            } else {
                await fetch('/api/transactions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }

            fetchTransactions();
            closeModal();
        } catch (error) {
            console.error('Failed to save transaction:', error);
        }
    }

    async function handleDelete(id: number) {
        if (!confirm('Are you sure you want to delete this transaction?')) return;

        try {
            await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
            fetchTransactions();
        } catch (error) {
            console.error('Failed to delete transaction:', error);
        }
    }

    function openEditModal(tx: Transaction) {
        setEditingId(tx.id);
        setFormData({
            date: tx.date,
            description: tx.description,
            category: tx.category,
            amount: tx.amount.toString(),
            type: tx.type
        });
        setShowModal(true);
    }

    function closeModal() {
        setShowModal(false);
        setEditingId(null);
        setFormData({
            date: new Date().toISOString().split('T')[0],
            description: '',
            category: 'Sales',
            amount: '',
            type: 'income'
        });
    }

    const filtered = transactions.filter(tx => {
        const matchesSearch = tx.description.toLowerCase().includes(search.toLowerCase()) ||
            tx.category.toLowerCase().includes(search.toLowerCase());
        const matchesType = filterType === 'all' || tx.type === filterType;
        return matchesSearch && matchesType;
    });

    if (loading) {
        return (
            <div className="animate-pulse">
                <div className="h-8 w-48 bg-[var(--bg-card)] rounded mb-8"></div>
                <div className="h-96 bg-[var(--bg-card)] rounded-2xl"></div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Transactions</h1>
                    <p className="text-[var(--text-secondary)]">
                        Manage your income and expenses
                    </p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Add Transaction
                </button>
            </div>

            {/* Filters */}
            <div className="card p-4 mb-6 flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                    <input
                        type="text"
                        placeholder="Search transactions..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input-field pl-10"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="w-5 h-5 text-[var(--text-muted)]" />
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value as 'all' | 'income' | 'expense')}
                        className="input-field w-auto"
                    >
                        <option value="all">All Types</option>
                        <option value="income">Income</option>
                        <option value="expense">Expense</option>
                    </select>
                </div>
            </div>

            {/* Transactions Table */}
            <div className="card p-6">
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Type</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(tx => (
                                <tr key={tx.id}>
                                    <td className="text-[var(--text-secondary)]">{tx.date}</td>
                                    <td>{tx.description}</td>
                                    <td className="text-[var(--text-secondary)]">{tx.category}</td>
                                    <td className={tx.type === 'income' ? 'text-[var(--neon-green)]' : 'text-[var(--neon-red)]'}>
                                        {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString()}
                                    </td>
                                    <td>
                                        <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                                            {tx.type}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => openEditModal(tx)}
                                                className="p-2 rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors"
                                            >
                                                <Edit2 className="w-4 h-4 text-[var(--text-secondary)]" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(tx.id)}
                                                className="p-2 rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4 text-[var(--neon-red)]" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-[var(--text-muted)]">
                                        No transactions found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="card p-6 w-full max-w-md animate-fade-in">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-semibold">
                                {editingId ? 'Edit Transaction' : 'Add Transaction'}
                            </h2>
                            <button onClick={closeModal} className="p-2 hover:bg-[var(--bg-card-hover)] rounded-lg">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Date</label>
                                <input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="input-field"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Description</label>
                                <input
                                    type="text"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Enter description"
                                    className="input-field"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Category</label>
                                <select
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="input-field"
                                >
                                    {categories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Amount</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    placeholder="0.00"
                                    className="input-field"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Type</label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="type"
                                            value="income"
                                            checked={formData.type === 'income'}
                                            onChange={() => setFormData({ ...formData, type: 'income' })}
                                            className="text-[var(--neon-green)]"
                                        />
                                        <span className="text-[var(--neon-green)]">Income</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="type"
                                            value="expense"
                                            checked={formData.type === 'expense'}
                                            onChange={() => setFormData({ ...formData, type: 'expense' })}
                                        />
                                        <span className="text-[var(--neon-red)]">Expense</span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-[var(--border-primary)] rounded-lg hover:bg-[var(--bg-card-hover)]">
                                    Cancel
                                </button>
                                <button type="submit" className="flex-1 btn-primary flex items-center justify-center gap-2">
                                    <Save className="w-4 h-4" />
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
