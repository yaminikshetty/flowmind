import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { 
  GitBranch, 
  Activity, 
  CheckCircle, 
  TrendingUp, 
  Cpu, 
  FileSpreadsheet, 
  Clock, 
  ArrowRight, 
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface DashboardProps {
  onSelectWorkflow: (id: number) => void;
  onNewWorkflow: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectWorkflow, onNewWorkflow }) => {
  const [summary, setSummary] = useState<any>({
    total_workflows: 0,
    active_workflows: 0,
    executions_today: 0,
    success_rate: 100,
    recent_activity: []
  });
  const [charts, setCharts] = useState<any>({
    execution_by_flow: [],
    execution_trend: [],
    ai_usage: [],
    success_rate_pie: []
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [sumRes, chartRes] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/analytics/charts')
      ]);
      setSummary(sumRes.data);
      setCharts(chartRes.data);
    } catch (err) {
      console.error("Error loading dashboard indicators: ", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0b0b0f] select-none text-zinc-400">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
        <span className="text-xs">Loading analytics suite...</span>
      </div>
    );
  }

  // Helper metrics definitions
  const metrics = [
    { title: 'Total Workflows', value: summary.total_workflows, icon: GitBranch, border: 'border-t-indigo-500', color: 'text-indigo-400 bg-indigo-500/10' },
    { title: 'Active Automations', value: summary.active_workflows, icon: CheckCircle, border: 'border-t-emerald-500', color: 'text-emerald-400 bg-emerald-500/10' },
    { title: 'Executions (24h)', value: summary.executions_today, icon: Activity, border: 'border-t-violet-500', color: 'text-violet-400 bg-violet-500/10' },
    { title: 'Success Ratio', value: `${summary.success_rate}%`, icon: TrendingUp, border: 'border-t-pink-500', color: 'text-pink-400 bg-pink-500/10' },
  ];

  // Estimated max tokens to map percentage
  const maxTokenBudget = 8000;

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0b0f] p-8 select-none font-sans">
      {/* Top Welcome Title */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            System Operations Dashboard
          </h1>
          <p className="text-xs text-zinc-500 mt-1">Real-time execution aggregates, AI consumption budgets, and visual nodes statuses.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={fetchDashboardData}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onNewWorkflow}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white shadow-lg shadow-indigo-500/10 transition-all flex items-center gap-1.5"
          >
            + Create New Pipeline
          </button>
        </div>
      </div>

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metrics.map((card, i) => {
          const Icon = card.icon;
          return (
            <div 
              key={i} 
              className={`bg-[#121215] border border-zinc-850 border-t-4 ${card.border} rounded-xl p-5 shadow-lg relative overflow-hidden group`}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -z-10 group-hover:bg-white/10 transition-all"></div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-zinc-400">{card.title}</span>
                <div className={`p-1.5 rounded ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-white">{card.value}</span>
                <span className="text-[10px] text-zinc-500 font-medium">live telemetry</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Trend Bar Chart */}
        <div className="lg:col-span-2 bg-[#121215] border border-zinc-850 rounded-xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Workflow Executions Trend</h3>
                <p className="text-[10px] text-zinc-500">Pipeline triggers & traversals over past 7 calendar days.</p>
              </div>
              <span className="text-[10px] bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-indigo-400 font-mono">Past 7 Days</span>
            </div>
            
            {/* Visual Custom Chart Canvas */}
            <div className="h-48 w-full flex items-end justify-between px-2 pt-4 border-b border-zinc-800">
              {charts.execution_trend?.map((item: any, idx: number) => {
                const maxVal = Math.max(...charts.execution_trend.map((t: any) => t.executions), 1);
                // Calculate scale height
                const percentage = (item.executions / maxVal) * 80; // keep max at 80% of canvas height
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center group relative max-w-[50px] mx-1">
                    {/* Tooltip on Hover */}
                    <div className="absolute -top-12 scale-0 group-hover:scale-100 transition-transform bg-zinc-950 border border-zinc-850 px-2 py-1 rounded text-[10px] text-white z-10 whitespace-nowrap shadow-xl">
                      <p className="font-bold text-indigo-400">{item.executions} Executions</p>
                      <p className="text-[9px] text-emerald-400">{item.success} Succeeded</p>
                    </div>

                    {/* Column Pillar */}
                    <div className="w-full flex items-end justify-center h-40">
                      <div 
                        style={{ height: `${percentage}%` }}
                        className="w-4 rounded-t bg-gradient-to-t from-indigo-500/30 to-indigo-500 relative transition-all duration-500 group-hover:from-indigo-400 group-hover:to-indigo-300"
                      >
                        <div className="absolute top-0 inset-x-0 h-1 bg-white/20 rounded-t"></div>
                      </div>
                    </div>

                    {/* Label Date */}
                    <span className="text-[9px] text-zinc-500 font-medium mt-2">{item.date}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* AI Agent Token Consumptions */}
        <div className="bg-[#121215] border border-zinc-850 rounded-xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">AI Agent Token Budgets</h3>
                <p className="text-[10px] text-zinc-500">Token usage weights per modular agent node.</p>
              </div>
              <Sparkles className="w-4 h-4 text-violet-400 animate-pulse" />
            </div>

            {/* List of custom CSS Progress bars */}
            <div className="space-y-4 pt-2">
              {charts.ai_usage?.map((module: any, idx: number) => {
                const percentage = Math.min((module.tokens / maxTokenBudget) * 100, 100);
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-zinc-300 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-zinc-500" />
                        {module.module}
                      </span>
                      <span className="text-zinc-500 font-mono text-[10px]">{module.tokens} tkn ({module.calls} calls)</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-900 border border-zinc-850/80 rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${percentage}%` }}
                        className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500"
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-900 text-center">
            <span className="text-[9px] text-zinc-500 block">System Monthly Allocation: 24,670 / 100,000 tokens remaining</span>
          </div>
        </div>
      </div>

      {/* Recent Activity Table and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table List of Recent Activity */}
        <div className="lg:col-span-2 bg-[#121215] border border-zinc-850 rounded-xl p-6 shadow-md">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-5">Recent Execution Activity</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 font-medium pb-2 text-[10px]">
                  <th className="pb-3">Workflow Name</th>
                  <th className="pb-3">Trigger Mode</th>
                  <th className="pb-3">Started Time</th>
                  <th className="pb-3">Duration</th>
                  <th className="pb-3 text-right">Run Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 text-zinc-300">
                {summary.recent_activity?.map((activity: any, idx: number) => {
                  return (
                    <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                      <td className="py-3 font-semibold text-zinc-200">{activity.workflow_name}</td>
                      <td className="py-3">
                        <span className="text-[10px] bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850 text-zinc-400 font-mono">
                          {activity.id === 999 ? 'system' : 'telemetry'}
                        </span>
                      </td>
                      <td className="py-3 text-[10px] text-zinc-500">
                        {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(activity.timestamp).toLocaleDateString()})
                      </td>
                      <td className="py-3 text-zinc-400 font-mono text-[10px]">
                        {activity.duration_seconds}s
                      </td>
                      <td className="py-3 text-right">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          activity.status === 'SUCCESS'
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                            : activity.status === 'RUNNING'
                            ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 animate-pulse'
                            : 'bg-red-500/10 border border-red-500/20 text-red-400'
                        }`}>
                          {activity.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Operational System Checklist */}
        <div className="bg-[#121215] border border-zinc-850 rounded-xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-5">Quick-Access Triggers</h3>
            
            <div className="space-y-3.5">
              <div className="p-3 bg-zinc-900/30 border border-zinc-800/80 rounded-lg flex items-center justify-between group hover:border-zinc-700 transition-all">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded bg-indigo-500/10 text-indigo-400 shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-200 leading-tight">FastAPI Documentation</h4>
                    <span className="text-[9px] text-zinc-500">Interactive Swagger testing sandbox.</span>
                  </div>
                </div>
                <a 
                  href="http://localhost:8000/docs" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-zinc-500 hover:text-indigo-400 transition-colors"
                >
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>

              <div className="p-3 bg-zinc-900/30 border border-zinc-800/80 rounded-lg flex items-center justify-between group hover:border-zinc-700 transition-all">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded bg-emerald-500/10 text-emerald-400 shrink-0">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-200 leading-tight">Database Logs</h4>
                    <span className="text-[9px] text-zinc-500">Auditable SQLite log trace directory.</span>
                  </div>
                </div>
                <button 
                  onClick={() => alert("The sqlite file is saved at backend/flowmind.db inside this workspace.")}
                  className="text-zinc-500 hover:text-emerald-400 transition-colors"
                >
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-3 bg-zinc-900/20 border border-zinc-850 rounded-lg text-[10px] text-zinc-500 mt-6 leading-relaxed">
            <span className="font-semibold text-zinc-300 block mb-1">Sandbox System Environment:</span>
            Outbound webhooks and simulated API engines are operational. Check standard CLI server outputs for complete log triggers.
          </div>
        </div>
      </div>
    </div>
  );
};
