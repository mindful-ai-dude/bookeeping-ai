import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, Receipt, PieChart, Settings, Sparkles } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Reports from './components/Reports';
import SettingsPage from './components/Settings';
import AIChat from './components/AIChat';
import './index.css';

function App() {
  return (
    <Router>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="sidebar">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--gradient-purple)' }}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">BookAI</span>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-2 flex-1">
            <NavLink
              to="/"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard className="w-5 h-5" />
              Dashboard
            </NavLink>
            <NavLink
              to="/transactions"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Receipt className="w-5 h-5" />
              Transactions
            </NavLink>
            <NavLink
              to="/reports"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <PieChart className="w-5 h-5" />
              Reports
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Settings className="w-5 h-5" />
              Settings
            </NavLink>
          </nav>

          {/* Footer */}
          <div className="pt-4 border-t border-[var(--border-primary)]">
            <p className="text-xs text-[var(--text-muted)]">
              BookAI v1.0.0
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>

        {/* AI Chat Floating Button */}
        <AIChat />
      </div>
    </Router>
  );
}

export default App;
