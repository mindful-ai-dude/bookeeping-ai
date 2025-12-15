import { useState, useEffect } from 'react';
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

export default function Reports() {
    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const res = await fetch('/api/summary');
                const data = await res.json();
                setSummary(data);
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
                <div className="h-96 bg-[var(--bg-card)] rounded-2xl"></div>
            </div>
        );
    }

    const incomeCategories = summary?.categoryBreakdown.filter(c => c.type === 'income') || [];
    const expenseCategories = summary?.categoryBreakdown.filter(c => c.type === 'expense') || [];

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Reports</h1>
                <p className="text-[var(--text-secondary)]">
                    Detailed financial analytics and insights
                </p>
            </div>

            {/* Revenue Trend */}
            <div className="card p-6 mb-6">
                <h3 className="text-lg font-semibold mb-4">Revenue vs Expenses Trend</h3>
                <RevenueChart data={summary?.monthlyData || []} />
            </div>

            {/* Category Breakdowns */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="card p-6">
                    <h3 className="text-lg font-semibold mb-4 text-[var(--neon-green)]">Income by Category</h3>
                    <CategoryChart data={incomeCategories} />
                </div>
                <div className="card p-6">
                    <h3 className="text-lg font-semibold mb-4 text-[var(--neon-red)]">Expenses by Category</h3>
                    <CategoryChart data={expenseCategories} />
                </div>
            </div>

            {/* Summary Stats */}
            <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Financial Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div>
                        <p className="text-sm text-[var(--text-muted)] mb-1">Total Income</p>
                        <p className="text-2xl font-bold text-[var(--neon-green)]">
                            ${summary?.totalIncome.toLocaleString()}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-[var(--text-muted)] mb-1">Total Expenses</p>
                        <p className="text-2xl font-bold text-[var(--neon-red)]">
                            ${summary?.totalExpenses.toLocaleString()}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-[var(--text-muted)] mb-1">Net Income</p>
                        <p className="text-2xl font-bold text-[var(--neon-cyan)]">
                            ${summary?.netIncome.toLocaleString()}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-[var(--text-muted)] mb-1">Profit Margin</p>
                        <p className="text-2xl font-bold text-[var(--neon-purple)]">
                            {summary?.profitMargin}%
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
