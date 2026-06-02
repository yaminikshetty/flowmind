import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  GitBranch, 
  User, 
  LogOut, 
  Layers, 
  Settings,
  HelpCircle
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'builder', label: 'Workflows', icon: GitBranch },
  ];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'business':
        return 'from-violet-500 to-fuchsia-500 text-white';
      case 'pro':
        return 'from-indigo-500 to-purple-500 text-white';
      default:
        return 'bg-zinc-800 text-zinc-400';
    }
  };

  return (
    <aside className="w-64 bg-[#09090b] border-r border-[#1f1f23] flex flex-col justify-between select-none">
      {/* Top Header */}
      <div>
        <div className="p-6 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center glass-glow shadow-md">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-semibold text-lg tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent font-sans">
              FlowMind
            </span>
            <span className="text-[10px] text-zinc-500 block -mt-1 font-mono uppercase font-bold tracking-widest">
              Platform
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="px-4 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (item.id === 'builder' && activeTab === 'editor');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-zinc-900 text-white border border-[#2d2d34]'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Area */}
      <div className="p-4 border-t border-[#1f1f23] bg-zinc-950/40">
        <div className="flex items-center gap-3 p-2">
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-400 text-sm">
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-semibold text-zinc-200 truncate">{user?.name}</h4>
            <p className="text-[10px] text-zinc-500 truncate">{user?.email}</p>
          </div>
        </div>

        {/* Plan Status */}
        <div className="mt-3 p-2 bg-zinc-900/50 border border-zinc-800/80 rounded-lg flex items-center justify-between">
          <span className="text-[10px] text-zinc-500 font-medium">Active Plan</span>
          <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-gradient-to-r ${getTierColor(user?.subscription_tier || 'free')}`}>
            {user?.subscription_tier || 'Free'}
          </span>
        </div>

        <button
          onClick={logout}
          className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/20 border border-transparent hover:border-red-950/30 transition-all duration-200"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout Account
        </button>
      </div>
    </aside>
  );
};
