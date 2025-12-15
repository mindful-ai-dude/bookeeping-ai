import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Percent, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { RevenueChart, CategoryChart } from './Charts';

interface SummaryData {
    totalIncome: number;
    totalExpenses: number;
    netIncome: number;
    profitMargin: number;
    categoryBreakdown: Array<{
        category: string;
        total: number;
        type: string;
    }>;
    monthlyData: Array<{
        month: string;
        income: number;
        expenses: number;
    }>;
}

interface Transaction {
    id: number;
    date: string;
    description: string;
    category: string;
    amount: number;
    type: 'income' | 'expense';
}

export default function Dashboard() {
    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const [summaryRes, transactionsRes] = await Promise.all([
                    fetch('/api/summary'),
                    fetch('/api/transactions')
                ]);

                const summaryData = await summaryRes.json();
                const transactionsData = await transactionsRes.json();

                setSummary(summaryData);
                setTransactions(transactionsData.slice(0, 5)); // Get last 5
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="animate-pulse">
                <div className="h-8 w-48 bg-[var(--bg-card)] rounded mb-8"></div>
                <div className="grid grid-cols-4 gap-6 mb-8">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-32 bg-[var(--bg-card)] rounded-2xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-8">
            {/* Header */}
            <div className="pb-2">
                <h1 className="text-3xl font-bold mb-3">Dashboard</h1>
                <p className="text-[var(--text-secondary)]">
                    Your financial overview at a glance
                </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Revenue */}
                <div className="card kpi-card glow-green">
                    <div className="flex items-center justify-between">
                        <span className="kpi-label">Total Revenue</span>
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
                            <DollarSign className="w-5 h-5 text-[var(--neon-green)]" />
                        </div>
                    </div>
                    <span className="kpi-value text-[var(--neon-green)]">
                        ${summary?.totalIncome.toLocaleString() || 0}
                    </span>
                    <div className="kpi-trend positive">
                        <TrendingUp className="w-4 h-4" />
                        <span>+12.5% from last month</span>
                    </div>
                </div>

                {/* Total Expenses */}
                <div className="card kpi-card glow-red">
                    <div className="flex items-center justify-between">
                        <span className="kpi-label">Total Expenses</span>
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ background: 'rgba(239, 68, 68, 0.15)' }}>
                            <TrendingDown className="w-5 h-5 text-[var(--neon-red)]" />
                        </div>
                    </div>
                    <span className="kpi-value text-[var(--neon-red)]">
                        ${summary?.totalExpenses.toLocaleString() || 0}
                    </span>
                    <div className="kpi-trend negative">
                        <ArrowDownRight className="w-4 h-4" />
                        <span>-3.2% from last month</span>
                    </div>
                </div>

                {/* Net Income */}
                <div className="card kpi-card glow-cyan">
                    <div className="flex items-center justify-between">
                        <span className="kpi-label">Net Income</span>
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ background: 'rgba(6, 182, 212, 0.15)' }}>
                            <TrendingUp className="w-5 h-5 text-[var(--neon-cyan)]" />
                        </div>
                    </div>
                    <span className="kpi-value text-[var(--neon-cyan)]">
                        ${summary?.netIncome.toLocaleString() || 0}
                    </span>
                    <div className="kpi-trend positive">
                        <ArrowUpRight className="w-4 h-4" />
                        <span>+18.7% from last month</span>
                    </div>
                </div>

                {/* Profit Margin */}
                <div className="card kpi-card glow-purple">
                    <div className="flex items-center justify-between">
                        <span className="kpi-label">Profit Margin</span>
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ background: 'rgba(139, 92, 246, 0.15)' }}>
                            <Percent className="w-5 h-5 text-[var(--neon-purple)]" />
                        </div>
                    </div>
                    <span className="kpi-value text-[var(--neon-purple)]">
                        {summary?.profitMargin || 0}%
                    </span>
                    <div className="kpi-trend positive">
                        <ArrowUpRight className="w-4 h-4" />
                        <span>+5.3% from last month</span>
                    </div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue Chart - Takes 2 columns */}
                <div className="card p-8 lg:col-span-2">
                    <h3 className="text-lg font-semibold mb-6">Revenue Overview</h3>
                    <RevenueChart data={summary?.monthlyData || []} />
                </div>

                {/* Category Breakdown */}
                <div className="card p-8">
                    <h3 className="text-lg font-semibold mb-6">Expense Categories</h3>
                    <CategoryChart data={summary?.categoryBreakdown.filter(c => c.type === 'expense') || []} />
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="card p-8">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-lg font-semibold">Recent Transactions</h3>
                    <a href="/transactions" className="text-[var(--neon-purple)] text-sm hover:underline">
                        View All
                    </a>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Type</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(tx => (
                                <tr key={tx.id}>
                                    <td className="text-[var(--text-secondary)]">{tx.date}</td>
                                    <td>{tx.description}</td>
                                    <td>
                                        <span className="text-[var(--text-secondary)]">{tx.category}</span>
                                    </td>
                                    <td className={tx.type === 'income' ? 'text-[var(--neon-green)]' : 'text-[var(--neon-red)]'}>
                                        {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString()}
                                    </td>
                                    <td>
                                        <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                                            {tx.type}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
