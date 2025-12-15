# BookAI - Professional Bookkeeping Application

A local-first, full-stack bookkeeping application with AI-powered financial assistant featuring ultra-modern dark mode UI with neon accents.

![BookAI](https://img.shields.io/badge/BookAI-v1.0.0-purple)
![React](https://img.shields.io/badge/React-19-blue)
![Vite](https://img.shields.io/badge/Vite-7-green)
![SQLite](https://img.shields.io/badge/SQLite-local-orange)

## ✨ Features

- **📊 Dashboard** - Real-time KPI cards (Revenue, Expenses, Net Income, Profit Margin)
- **💰 Transactions** - Full CRUD with search, filter, and inline editing
- **📈 Charts** - Beautiful Recharts with neon gradients
- **🤖 AI Assistant** - Multi-provider chat (Claude, Gemini, GPT) with financial context
- **⚙️ Settings** - API key status & CSV import
- **🔒 Local-First** - All data stored locally in SQLite

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd bookai-local
pnpm install
```

### 2. Configure API Keys (Optional for AI Chat)

Copy `.env.example` to `.env` and add your API keys:

```bash
cp .env.example .env
```

Edit `.env` with at least one AI provider key:

```env
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_GENERATIVE_AI_API_KEY=...
OPENAI_API_KEY=sk-...
OPENROUTER_API_KEY=...
```

### 3. Start Development Server

```bash
pnpm run dev
```

This will start:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001

## 📂 Project Structure

```
bookai-local/
├── server/
│   ├── index.js      # Express API server
│   └── db.js         # SQLite database
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx
│   │   ├── Transactions.tsx
│   │   ├── Charts.tsx
│   │   ├── AIChat.tsx
│   │   ├── Reports.tsx
│   │   └── Settings.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css     # Design system
├── .env              # Your API keys
├── .env.example      # Template
└── package.json
```

## 🎨 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + Vite 7 |
| Styling | Tailwind CSS v4 |
| Backend | Node.js + Express |
| Database | better-sqlite3 |
| Charts | Recharts |
| AI | Direct API calls (Anthropic/Google/OpenAI) |

## 📝 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/transactions` | GET | List all transactions |
| `/api/transactions` | POST | Create transaction |
| `/api/transactions/:id` | PUT | Update transaction |
| `/api/transactions/:id` | DELETE | Delete transaction |
| `/api/summary` | GET | Dashboard statistics |
| `/api/chat` | POST | AI chat (streaming) |
| `/api/settings/keys` | GET | API key status |

## 🔧 CSV Import Format

Import transactions with a CSV file containing these columns:

```csv
date,description,category,amount,type
2025-12-01,Client Payment,Sales,5000,income
2025-12-02,Office Rent,Rent,2000,expense
```

## 📄 License

MIT
