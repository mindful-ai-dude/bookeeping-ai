import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, ChevronDown } from 'lucide-react';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

type AIModel = 'claude' | 'gemini' | 'openai' | 'openrouter';

const models: { value: AIModel; label: string; icon: string }[] = [
    { value: 'claude', label: 'Claude Opus 4.5', icon: '🟣' },
    { value: 'gemini', label: 'Gemini 3 Pro', icon: '🔵' },
    { value: 'openai', label: 'GPT-5.2', icon: '🟢' },
    { value: 'openrouter', label: 'OpenRouter', icon: '🟠' },
];

export default function AIChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'assistant', content: 'Hi! I\'m BookAI, your financial assistant. I can help you understand your finances, analyze spending patterns, and answer questions about your transactions. How can I help you today?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedModel, setSelectedModel] = useState<AIModel>('claude');
    const [showModelDropdown, setShowModelDropdown] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    async function sendMessage(e: React.FormEvent) {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMessage, model: selectedModel })
            });

            if (!response.ok) {
                throw new Error('Failed to get response');
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let assistantMessage = '';

            // Add empty assistant message that we'll update
            setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

            while (reader) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;
                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.content) {
                                assistantMessage += parsed.content;
                                setMessages(prev => {
                                    const updated = [...prev];
                                    updated[updated.length - 1] = { role: 'assistant', content: assistantMessage };
                                    return updated;
                                });
                            }
                            if (parsed.error) {
                                assistantMessage = `Error: ${parsed.error}`;
                                setMessages(prev => {
                                    const updated = [...prev];
                                    updated[updated.length - 1] = { role: 'assistant', content: assistantMessage };
                                    return updated;
                                });
                            }
                        } catch {
                            // Skip non-JSON lines
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Chat error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please make sure you have configured your API keys in the Settings page.'
            }]);
        } finally {
            setIsLoading(false);
        }
    }

    const currentModel = models.find(m => m.value === selectedModel);

    return (
        <>
            {/* Floating Action Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="chat-fab"
                title="Chat with BookAI"
            >
                {isOpen ? (
                    <X className="w-6 h-6 text-white" />
                ) : (
                    <MessageCircle className="w-6 h-6 text-white" />
                )}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="chat-window animate-fade-in">
                    {/* Header */}
                    <div className="chat-header">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center"
                                style={{ background: 'var(--gradient-purple)' }}>
                                <Bot className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="font-semibold">BookAI Assistant</h3>
                                <p className="text-xs text-[var(--text-muted)]">Powered by AI</p>
                            </div>
                        </div>

                        {/* Model Selector */}
                        <div className="relative">
                            <button
                                onClick={() => setShowModelDropdown(!showModelDropdown)}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] text-sm"
                            >
                                <span>{currentModel?.icon}</span>
                                <span className="text-[var(--text-secondary)]">{currentModel?.label.split(' ')[0]}</span>
                                <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                            </button>

                            {showModelDropdown && (
                                <div className="absolute right-0 top-full mt-2 w-48 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg shadow-xl z-10">
                                    {models.map(model => (
                                        <button
                                            key={model.value}
                                            onClick={() => {
                                                setSelectedModel(model.value);
                                                setShowModelDropdown(false);
                                            }}
                                            className={`w-full flex items-center gap-2 px-4 py-2 text-sm text-left hover:bg-[var(--bg-card-hover)] ${selectedModel === model.value ? 'text-[var(--neon-purple)]' : 'text-[var(--text-secondary)]'
                                                }`}
                                        >
                                            <span>{model.icon}</span>
                                            <span>{model.label}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="chat-messages">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                            >
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user'
                                    ? 'bg-[var(--neon-cyan)]'
                                    : 'bg-[var(--neon-purple)]'
                                    }`}>
                                    {msg.role === 'user' ? (
                                        <User className="w-4 h-4 text-white" />
                                    ) : (
                                        <Bot className="w-4 h-4 text-white" />
                                    )}
                                </div>
                                <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user'
                                    ? 'bg-[var(--neon-cyan)] text-white'
                                    : 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                                    }`}>
                                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--neon-purple)]">
                                    <Bot className="w-4 h-4 text-white" />
                                </div>
                                <div className="bg-[var(--bg-card)] p-3 rounded-lg">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 bg-[var(--neon-purple)] rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                                        <span className="w-2 h-2 bg-[var(--neon-purple)] rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                                        <span className="w-2 h-2 bg-[var(--neon-purple)] rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <form onSubmit={sendMessage} className="chat-input-container">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about your finances..."
                            className="input-field flex-1"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="btn-primary px-4 disabled:opacity-50"
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}
