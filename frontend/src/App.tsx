import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import SavesPage from "./pages/SavesPage";
import ChatPage from "./pages/ChatPage";

function NavItem({
  to,
  icon,
  label,
  id,
}: {
  to: string;
  icon: string;
  label: string;
  id: string;
}) {
  return (
    <NavLink
      id={id}
      to={to}
      end
      className={({ isActive }) =>
        `flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
          isActive
            ? "bg-violet-600/80 text-white shadow-lg shadow-violet-500/20"
            : "text-white/50 hover:text-white hover:bg-white/10"
        }`
      }
    >
      <span className="text-base">{icon}</span>
      {label}
    </NavLink>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0a0a14] text-white flex flex-col">
        {/* Header */}
        <header className="border-b border-white/5 bg-black/30 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-sm font-bold shadow-lg shadow-violet-500/30">
                F
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
                Fateely
              </span>
            </div>

            <nav className="flex items-center gap-1">
              <NavItem to="/" icon="📚" label="Sauvegardes" id="nav-saves" />
              <NavItem to="/chat" icon="💬" label="Chat IA" id="nav-chat" />
            </nav>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 flex flex-col">
          <Routes>
            <Route path="/" element={<SavesPage />} />
            <Route path="/chat" element={<ChatPage />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/5 py-4 text-center text-white/20 text-xs">
          Fateely — Assistant documentaire IA · Groq × Supabase × HuggingFace
        </footer>
      </div>
    </BrowserRouter>
  );
}
