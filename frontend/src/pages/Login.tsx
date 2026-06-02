import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layers, Mail, Lock, ShieldAlert, ArrowRight } from 'lucide-react';

interface LoginProps {
  onNavigateToRegister: () => void;
}

export const Login: React.FC<LoginProps> = ({ onNavigateToRegister }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 
        'Could not complete login checkout. Check network or credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSetSampleCredentials = () => {
    setEmail('admin@flowmind.co');
    setPassword('admin1234');
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Dynamic glow design backgrounds */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -z-10"></div>

      <div className="w-full max-w-md bg-[#121215] border border-zinc-800/80 rounded-2xl p-8 glass shadow-2xl relative">
        {/* Logo Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center glass-glow shadow-lg mb-3">
            <Layers className="w-6 h-6 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-bold bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent font-sans">
            Welcome to FlowMind
          </h2>
          <p className="text-xs text-zinc-400 mt-1">Design, execute and monitor AI workflows visually.</p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-950/20 border border-red-950/30 flex items-start gap-2.5 text-xs text-red-400">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-1.5">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-850 focus:border-indigo-500 rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition-all"
                placeholder="you@domain.com"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Secure Password</label>
              <button 
                type="button" 
                className="text-[10px] text-zinc-400 hover:text-indigo-400 font-medium"
                onClick={() => alert("Simulated Reset: Since this is local dev SQLite database, please sign up as a new user or login with developer credentials.")}
              >
                Forgot?
              </button>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-850 focus:border-indigo-500 rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white font-semibold text-xs shadow-lg shadow-indigo-500/10 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {loading ? "Authorizing Token..." : "Sign In Workspace"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Credentials quick login */}
        <div className="mt-6 pt-5 border-t border-zinc-900 text-center">
          <p className="text-[10px] text-zinc-500">Need immediate sandbox entry? Click below.</p>
          <button 
            type="button" 
            onClick={handleSetSampleCredentials}
            className="mt-2 text-xs font-semibold px-4 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            Use Demo Admin Creds
          </button>
        </div>

        {/* Redirect */}
        <div className="mt-6 text-center text-xs text-zinc-400">
          New to FlowMind?{' '}
          <button
            type="button"
            onClick={onNavigateToRegister}
            className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline"
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
};
