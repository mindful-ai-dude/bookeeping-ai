import { useState, useEffect, useCallback } from 'react';
import { Shield, Check, X, Upload, FileText, AlertCircle } from 'lucide-react';

interface KeyStatus {
    anthropic: boolean;
    google: boolean;
    openai: boolean;
    openrouter: boolean;
}

export default function Settings() {
    const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
    const [dragActive, setDragActive] = useState(false);

    useEffect(() => {
        fetchKeyStatus();
    }, []);

    async function fetchKeyStatus() {
        try {
            const res = await fetch('/api/settings/keys');
            const data = await res.json();
            setKeyStatus(data);
        } catch (error) {
            console.error('Failed to fetch key status:', error);
        } finally {
            setLoading(false);
        }
    }

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const files = e.dataTransfer.files;
        if (files && files[0]) {
            handleFile(files[0]);
        }
    }, []);

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files[0]) {
            handleFile(files[0]);
        }
    };

    async function handleFile(file: File) {
        if (!file.name.endsWith('.csv')) {
            setImportResult({ success: false, message: 'Please upload a CSV file' });
            return;
        }

        setImporting(true);
        setImportResult(null);

        try {
            const text = await file.text();
            const lines = text.split('\n').filter(line => line.trim());
            const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

            // Parse CSV
            const transactions = lines.slice(1).map(line => {
                const values = line.split(',').map(v => v.trim());
                const obj: Record<string, string> = {};
                headers.forEach((header, i) => {
                    obj[header] = values[i];
                });
                return {
                    date: obj.date || new Date().toISOString().split('T')[0],
                    description: obj.description || 'Imported transaction',
                    category: obj.category || 'Other',
                    amount: parseFloat(obj.amount) || 0,
                    type: obj.type?.toLowerCase() === 'expense' ? 'expense' : 'income'
                };
            }).filter(t => t.amount > 0);

            // Send to API
            const res = await fetch('/api/transactions/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ transactions })
            });

            const result = await res.json();
            setImportResult({
                success: true,
                message: `Successfully imported ${result.imported} transactions`
            });
        } catch (error) {
            console.error('Import error:', error);
            setImportResult({
                success: false,
                message: 'Failed to import CSV. Please check the file format.'
            });
        } finally {
            setImporting(false);
        }
    }

    const apiKeys = [
        {
            key: 'anthropic',
            name: 'Anthropic',
            model: 'Claude Opus 4.5',
            color: 'var(--neon-purple)'
        },
        {
            key: 'google',
            name: 'Google AI',
            model: 'Gemini 3 Pro',
            color: 'var(--neon-blue)'
        },
        {
            key: 'openai',
            name: 'OpenAI',
            model: 'GPT-5.2',
            color: 'var(--neon-green)'
        },
        {
            key: 'openrouter',
            name: 'OpenRouter',
            model: 'Multiple Models',
            color: 'var(--neon-orange)'
        },
    ];

    if (loading) {
        return (
            <div className="animate-pulse">
                <div className="h-8 w-48 bg-[var(--bg-card)] rounded mb-8"></div>
                <div className="grid grid-cols-2 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-24 bg-[var(--bg-card)] rounded-2xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Settings</h1>
                <p className="text-[var(--text-secondary)]">
                    Configure your API keys and import data
                </p>
            </div>

            {/* API Keys Section */}
            <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[var(--neon-purple)]" />
                    API Key Status
                </h2>
                <p className="text-sm text-[var(--text-muted)] mb-6">
                    API keys are read from the .env file. Edit the file and restart the server to update.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {apiKeys.map(({ key, name, model, color }) => (
                        <div key={key} className="card p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                                    style={{ background: `${color}20` }}
                                >
                                    <Shield className="w-5 h-5" style={{ color }} />
                                </div>
                                <div>
                                    <p className="font-medium">{name}</p>
                                    <p className="text-xs text-[var(--text-muted)]">{model}</p>
                                </div>
                            </div>
                            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${keyStatus?.[key as keyof KeyStatus]
                                ? 'bg-[rgba(16,185,129,0.15)] text-[var(--neon-green)]'
                                : 'bg-[rgba(239,68,68,0.15)] text-[var(--neon-red)]'
                                }`}>
                                {keyStatus?.[key as keyof KeyStatus] ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        Configured
                                    </>
                                ) : (
                                    <>
                                        <X className="w-4 h-4" />
                                        Not Set
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* CSV Import Section */}
            <div>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <Upload className="w-5 h-5 text-[var(--neon-cyan)]" />
                    Import Transactions
                </h2>
                <p className="text-sm text-[var(--text-muted)] mb-6">
                    Upload a CSV file with columns: date, description, category, amount, type (income/expense)
                </p>

                <div
                    className={`card p-8 border-2 border-dashed transition-colors cursor-pointer ${dragActive
                        ? 'border-[var(--neon-purple)] bg-[var(--neon-purple-glow)]'
                        : 'border-[var(--border-accent)]'
                        }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('fileInput')?.click()}
                >
                    <input
                        id="fileInput"
                        type="file"
                        accept=".csv"
                        onChange={handleFileInput}
                        className="hidden"
                    />
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                            style={{ background: 'var(--neon-cyan-glow)' }}>
                            <FileText className="w-8 h-8 text-[var(--neon-cyan)]" />
                        </div>
                        <div className="text-center">
                            <p className="font-medium mb-1">
                                {importing ? 'Importing...' : 'Drop your CSV file here'}
                            </p>
                            <p className="text-sm text-[var(--text-muted)]">
                                or click to browse
                            </p>
                        </div>
                    </div>
                </div>

                {importResult && (
                    <div className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${importResult.success
                        ? 'bg-[rgba(16,185,129,0.15)] text-[var(--neon-green)]'
                        : 'bg-[rgba(239,68,68,0.15)] text-[var(--neon-red)]'
                        }`}>
                        {importResult.success ? (
                            <Check className="w-5 h-5" />
                        ) : (
                            <AlertCircle className="w-5 h-5" />
                        )}
                        <span>{importResult.message}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
