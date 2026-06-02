import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { WorkflowsList } from './pages/WorkflowsList';
import { WorkflowEditor } from './pages/WorkflowEditor';
import { Layers } from 'lucide-react';

const FlowMindApp: React.FC = () => {
  const { token, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeWorkflowId, setActiveWorkflowId] = useState<number | null>(null);

  // App initialization guard
  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center select-none text-zinc-400">
        <Layers className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <span className="text-xs font-mono tracking-widest uppercase">FlowMind Starting...</span>
      </div>
    );
  }

  // Auth pages router
  if (!token) {
    if (authView === 'register') {
      return <Register onNavigateToLogin={() => setAuthView('login')} />;
    }
    return <Login onNavigateToRegister={() => setAuthView('register')} />;
  }

  // Main Core SaaS Workspace dashboard
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b]">
      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={(tab) => {
        setActiveTab(tab);
        setActiveWorkflowId(null);
      }} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Navbar Header */}
        <Navbar 
          onNewWorkflow={
            activeTab === 'dashboard' 
              ? () => setActiveTab('builder') 
              : undefined
          } 
        />

        {/* Dynamic Route Body */}
        <main className="flex-1 flex overflow-hidden">
          {activeTab === 'dashboard' && (
            <Dashboard 
              onSelectWorkflow={(id) => {
                setActiveWorkflowId(id);
                setActiveTab('editor');
              }}
              onNewWorkflow={() => setActiveTab('builder')}
            />
          )}

          {activeTab === 'builder' && (
            <WorkflowsList 
              onSelectWorkflow={(id) => {
                setActiveWorkflowId(id);
                setActiveTab('editor');
              }}
              onNewWorkflowTrigger={() => {}}
            />
          )}

          {activeTab === 'editor' && activeWorkflowId !== null && (
            <WorkflowEditor 
              workflowId={activeWorkflowId} 
              onBack={() => setActiveTab('builder')}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <FlowMindApp />
    </AuthProvider>
  );
}
