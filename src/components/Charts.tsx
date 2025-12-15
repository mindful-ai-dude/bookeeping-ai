import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface RevenueData {
    month: string;
    income: number;
    expenses: number;
}

interface CategoryData {
    category: string;
    total: number;
}

const COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#EC4899'];

// Custom tooltip for area chart
const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number; dataKey?: string }>; label?: string }) => {
    if (active && payload && payload.length) {
        return (
            <div style={{
                background: '#1A1A2E',
                border: '1px solid #2D2D4A',
                borderRadius: '12px',
                padding: '16px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                zIndex: 1000
            }}>
                <p style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', color: '#FFFFFF' }}>{label}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <p style={{ fontSize: '13px', color: '#10B981' }}>
                        Income: ${payload[0]?.value?.toLocaleString()}
                    </p>
                    <p style={{ fontSize: '13px', color: '#EF4444' }}>
                        Expenses: ${payload[1]?.value?.toLocaleString()}
                    </p>
                </div>
            </div>
        );
    }
    return null;
};

export function RevenueChart({ data }: { data: RevenueData[] }) {
    const [chartHeight, setChartHeight] = useState(280);

    useEffect(() => {
        const updateHeight = () => {
            const width = window.innerWidth;
            if (width >= 1920) {
                setChartHeight(380);
            } else if (width >= 1440) {
                setChartHeight(320);
            } else {
                setChartHeight(280);
            }
        };
        updateHeight();
        window.addEventListener('resize', updateHeight);
        return () => window.removeEventListener('resize', updateHeight);
    }, []);

    // Format month labels
    const formattedData = data.map(d => ({
        ...d,
        month: new Date(d.month + '-01').toLocaleDateString('en-US', { month: 'short' })
    }));

    return (
        <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis
                    dataKey="month"
                    stroke="var(--text-muted)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={{ stroke: 'var(--border-primary)' }}
                />
                <YAxis
                    stroke="var(--text-muted)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={{ stroke: 'var(--border-primary)' }}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorIncome)"
                />
                <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke="#EF4444"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorExpenses)"
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

export function CategoryChart({ data }: { data: CategoryData[] }) {
    const total = data.reduce((sum, item) => sum + item.total, 0);
    const [chartSize, setChartSize] = useState({ height: 200, inner: 50, outer: 80 });

    useEffect(() => {
        const updateSize = () => {
            const width = window.innerWidth;
            if (width >= 1920) {
                setChartSize({ height: 280, inner: 70, outer: 110 });
            } else if (width >= 1440) {
                setChartSize({ height: 240, inner: 60, outer: 95 });
            } else {
                setChartSize({ height: 200, inner: 50, outer: 80 });
            }
        };
        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    return (
        <div className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={chartSize.height}>
                <PieChart>
                    <Pie
                        data={data as unknown as Array<{ [key: string]: unknown }>}
                        cx="50%"
                        cy="50%"
                        innerRadius={chartSize.inner}
                        outerRadius={chartSize.outer}
                        paddingAngle={2}
                        dataKey="total"
                        nameKey="category"
                    >
                        {data.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip
                        formatter={(value: number, name: string) => [
                            `$${value.toLocaleString()}`,
                            name === 'total' ? 'Amount' : name
                        ]}
                        contentStyle={{
                            background: '#1A1A2E',
                            border: '1px solid #2D2D4A',
                            borderRadius: '12px',
                            padding: '12px 16px',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                            color: '#FFFFFF'
                        }}
                        labelStyle={{ color: '#FFFFFF', fontWeight: 600 }}
                        itemStyle={{ color: '#94A3B8' }}
                        cursor={{ fill: 'rgba(139, 92, 246, 0.1)' }}
                    />
                </PieChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="w-full space-y-2 mt-4">
                {data.slice(0, 5).map((item, index) => (
                    <div key={item.category} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-[var(--text-secondary)]">{item.category}</span>
                        </div>
                        <span className="font-medium">
                            {((item.total / total) * 100).toFixed(1)}%
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
