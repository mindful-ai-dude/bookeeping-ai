import express from 'express';
import cors from 'cors';
import { dbHelpers } from './db.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// ==================== TRANSACTION ROUTES ====================

// Get all transactions
app.get('/api/transactions', (req, res) => {
    try {
        const transactions = dbHelpers.getAll();
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get summary/dashboard data
app.get('/api/summary', (req, res) => {
    try {
        const summary = dbHelpers.getSummary();
        res.json(summary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create transaction
app.post('/api/transactions', (req, res) => {
    try {
        const transaction = dbHelpers.create(req.body);
        res.status(201).json(transaction);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update transaction
app.put('/api/transactions/:id', (req, res) => {
    try {
        const transaction = dbHelpers.update(req.params.id, req.body);
        res.json(transaction);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete transaction
app.delete('/api/transactions/:id', (req, res) => {
    try {
        dbHelpers.delete(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk import
app.post('/api/transactions/import', (req, res) => {
    try {
        const result = dbHelpers.bulkImport(req.body.transactions);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== AI CHAT ROUTES ====================

// Check API key status
app.get('/api/settings/keys', (req, res) => {
    res.json({
        anthropic: !!process.env.ANTHROPIC_API_KEY,
        google: !!process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        openai: !!process.env.OPENAI_API_KEY,
        openrouter: !!process.env.OPENROUTER_API_KEY,
    });
});

// AI Chat endpoint with streaming
app.post('/api/chat', async (req, res) => {
    const { message, model = 'claude' } = req.body;

    // Get financial context for RAG
    const context = dbHelpers.getFinancialContext();
    const systemPrompt = buildSystemPrompt(context);

    try {
        // Set headers for streaming
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        let response;

        if (model === 'claude' || model === 'anthropic') {
            response = await streamAnthropicResponse(systemPrompt, message, res);
        } else if (model === 'gemini' || model === 'google') {
            response = await streamGoogleResponse(systemPrompt, message, res);
        } else if (model === 'openai' || model === 'gpt') {
            response = await streamOpenAIResponse(systemPrompt, message, res);
        } else if (model === 'openrouter') {
            response = await streamOpenRouterResponse(systemPrompt, message, res);
        } else {
            res.write(`data: ${JSON.stringify({ error: 'Unknown model' })}\n\n`);
        }

        res.write('data: [DONE]\n\n');
        res.end();
    } catch (error) {
        console.error('AI Chat Error:', error);
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
    }
});

// Build system prompt with financial context
function buildSystemPrompt(context) {
    return `You are BookAI, an intelligent financial assistant for a bookkeeping application. You help users understand their finances, provide insights, and answer questions about their transactions.

CURRENT FINANCIAL SUMMARY:
- Total Income: $${context.summary.totalIncome.toLocaleString()}
- Total Expenses: $${context.summary.totalExpenses.toLocaleString()}
- Net Income: $${context.summary.netIncome.toLocaleString()}
- Profit Margin: ${context.summary.profitMargin}%

CATEGORY BREAKDOWN:
${context.summary.categoryBreakdown.map(c => `- ${c.category} (${c.type}): $${c.total.toLocaleString()}`).join('\n')}

RECENT TRANSACTIONS (Last 20):
${context.recentTransactions.map(t => `- ${t.date}: ${t.description} | ${t.category} | $${t.amount} (${t.type})`).join('\n')}

Provide helpful, accurate, and concise financial advice. When discussing numbers, be specific and reference the actual data. Keep responses friendly but professional.`;
}

// Anthropic Claude streaming
async function streamAnthropicResponse(systemPrompt, message, res) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('Anthropic API key not configured');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model: 'claude-opus-4.5-20250918',
            max_tokens: 1024,
            system: systemPrompt,
            messages: [{ role: 'user', content: message }],
            stream: true
        })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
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
                    if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                        res.write(`data: ${JSON.stringify({ content: parsed.delta.text })}\n\n`);
                    }
                } catch (e) {
                    // Skip non-JSON lines
                }
            }
        }
    }
}

// Google Gemini streaming
async function streamGoogleResponse(systemPrompt, message, res) {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) throw new Error('Google API key not configured');

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [
                { role: 'user', parts: [{ text: systemPrompt + '\n\n' + message }] }
            ],
            generationConfig: {
                maxOutputTokens: 1024
            }
        })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        try {
            // Parse streaming JSON array chunks
            const jsonChunks = chunk.split('\n').filter(line => line.trim());
            for (const jsonChunk of jsonChunks) {
                const cleaned = jsonChunk.replace(/^\[|,$/g, '').trim();
                if (cleaned && cleaned !== ']') {
                    const parsed = JSON.parse(cleaned);
                    if (parsed.candidates?.[0]?.content?.parts?.[0]?.text) {
                        res.write(`data: ${JSON.stringify({ content: parsed.candidates[0].content.parts[0].text })}\n\n`);
                    }
                }
            }
        } catch (e) {
            // Skip parsing errors for incomplete chunks
        }
    }
}

// OpenAI GPT streaming
async function streamOpenAIResponse(systemPrompt, message, res) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OpenAI API key not configured');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: message }
            ],
            max_tokens: 1024,
            stream: true
        })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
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
                    if (parsed.choices?.[0]?.delta?.content) {
                        res.write(`data: ${JSON.stringify({ content: parsed.choices[0].delta.content })}\n\n`);
                    }
                } catch (e) {
                    // Skip non-JSON lines
                }
            }
        }
    }
}

// OpenRouter streaming (for multiple models)
async function streamOpenRouterResponse(systemPrompt, message, res) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error('OpenRouter API key not configured');

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'http://localhost:5173',
            'X-Title': 'BookAI'
        },
        body: JSON.stringify({
            model: 'openai/gpt-4o',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: message }
            ],
            max_tokens: 1024,
            stream: true
        })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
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
                    if (parsed.choices?.[0]?.delta?.content) {
                        res.write(`data: ${JSON.stringify({ content: parsed.choices[0].delta.content })}\n\n`);
                    }
                } catch (e) {
                    // Skip non-JSON lines
                }
            }
        }
    }
}

// Start server
app.listen(PORT, () => {
    console.log(`
  ╔════════════════════════════════════════╗
  ║        🚀 BookAI Server Running        ║
  ╠════════════════════════════════════════╣
  ║  Local:  http://localhost:${PORT}          ║
  ║  API:    http://localhost:${PORT}/api      ║
  ╚════════════════════════════════════════╝
  `);
});
