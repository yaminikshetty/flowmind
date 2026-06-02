import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { 
  GitBranch, 
  Trash2, 
  Play, 
  Eye, 
  Plus, 
  Search, 
  Clock, 
  FolderGit, 
  AlertCircle,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';

interface WorkflowsListProps {
  onSelectWorkflow: (id: number) => void;
  onNewWorkflowTrigger: () => void;
}

export const WorkflowsList: React.FC<WorkflowsListProps> = ({ onSelectWorkflow, onNewWorkflowTrigger }) => {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Create state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const res = await api.get('/workflows');
      setWorkflows(res.data);
    } catch (err) {
      console.error("Failed to load workflows: ", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/workflows', {
        name: newName,
        description: newDesc,
        is_active: true,
        // Standard initial template nodes (Manual Trigger -> AI Lead Scorer -> Slack Alert)
        nodes: [
          {
            node_id: 'manual-trigger',
            type: 'manual_trigger',
            label: 'Manual Trigger',
            configuration: {},
            x: 250,
            y: 50
          },
          {
            node_id: 'ai-scorer',
            type: 'ai_lead_scorer',
            label: 'AI Lead Scorer',
            configuration: {
              lead_details: "Lead name: {{trigger.name}}\nMessage: {{trigger.body}}"
            },
            x: 250,
            y: 200
          },
          {
            node_id: 'slack-notification',
            type: 'send_notification',
            label: 'Slack Notification',
            configuration: {
              channel_type: "slack",
              channel: "leads-inbox",
              message_template: "🚨 New high priority lead identified!\nContext: {{nodes.ai_scorer.output}}"
            },
            x: 250,
            y: 350
          }
        ],
        connections: [
          {
            connection_id: 'edge-trigger-scorer',
            source_node: 'manual-trigger',
            target_node: 'ai-scorer',
            source_handle: 'output',
            target_handle: 'input'
          },
          {
            connection_id: 'edge-scorer-slack',
            source_node: 'ai-scorer',
            target_node: 'slack-notification',
            source_handle: 'output',
            target_handle: 'input'
          }
        ]
      });

      setShowCreateModal(false);
      setNewName('');
      setNewDesc('');
      
      // Open editor directly for the newly created workflow
      onSelectWorkflow(res.data.id);
    } catch (err: any) {
      alert(err.response?.data?.detail || "Could not register workflow. Account limits might have been reached.");
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to permanently delete this workflow layout?")) return;
    try {
      await api.delete(`/workflows/${id}`);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      alert("Delete operation aborted. Verify backend is active.");
    }
  };

  const handleToggleActive = async (flow: any, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = !flow.is_active;
      await api.put(`/workflows/${flow.id}`, {
        is_active: updated
      });
      setWorkflows((prev) =>
        prev.map((w) => (w.id === flow.id ? { ...w, is_active: updated } : w))
      );
    } catch (err) {
      alert("Failed to toggle status.");
    }
  };

  const filteredWorkflows = workflows.filter((w) =>
    w.name.toLowerCase().includes(search.toLowerCase()) ||
    (w.description && w.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0b0f] p-8 select-none font-sans">
      {/* List Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            Workspace Automation Pipelines
          </h1>
          <p className="text-xs text-zinc-500 mt-1">Design triggers, map conditional routing, and audit log telemetry.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 shadow-sm transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Create New Pipeline
        </button>
      </div>

      {/* Filter and Search */}
      <div className="mb-6 relative max-w-md">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#121215] border border-zinc-850 focus:border-indigo-500 rounded-lg pl-10 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none transition-all"
          placeholder="Search active pipelines..."
        />
      </div>

      {/* Grid of Workflows */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500 text-xs">
          Loading active automation pipelines...
        </div>
      ) : filteredWorkflows.length === 0 ? (
        <div className="border border-dashed border-zinc-800 rounded-2xl py-16 px-6 text-center max-w-xl mx-auto mt-6 bg-[#121215]/20">
          <FolderGit className="w-10 h-10 text-zinc-650 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No automation layouts found</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">Create a workflow to map triggers to AI agents scorers, sheets logs, or outbound Slacks.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-6 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
          >
            Deploy First Pipeline
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredWorkflows.map((flow) => (
            <div
              key={flow.id}
              onClick={() => onSelectWorkflow(flow.id)}
              className="bg-[#121215] border border-zinc-850 hover:border-zinc-700/80 rounded-xl p-5 shadow-lg flex flex-col justify-between cursor-pointer group hover:bg-[#15151a] transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/2 rounded-full blur-xl -z-10"></div>
              
              <div>
                {/* Header */}
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-indigo-400 group-hover:border-indigo-500/30 transition-all shrink-0">
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors truncate max-w-[150px]">{flow.name}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleToggleActive(flow, e)}
                      className="text-zinc-500 hover:text-zinc-300 transition-colors"
                      title={flow.is_active ? "Pause Workflow" : "Activate Workflow"}
                    >
                      {flow.is_active ? (
                        <ToggleRight className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-6 h-6" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-4 min-h-[32px]">{flow.description || 'No description recorded.'}</p>
              </div>

              {/* Footer Details */}
              <div className="pt-4 border-t border-zinc-900 flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(flow.created_at).toLocaleDateString()}
                </span>
                
                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={(e) => handleDelete(flow.id, e)}
                    className="p-1.5 rounded bg-zinc-900 hover:bg-red-950/20 border border-zinc-850 hover:border-red-950/30 text-zinc-500 hover:text-red-400 transition-all"
                    title="Delete workflow"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    className="p-1.5 rounded bg-zinc-100 group-hover:bg-indigo-500 border border-transparent text-zinc-950 group-hover:text-white transition-all font-semibold flex items-center gap-1 px-3 py-1 text-[9px] uppercase"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Edit Layout
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Creation Popup Dialog */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-[#09090b]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121215] border border-zinc-800 rounded-xl p-6 glass shadow-2xl relative select-none">
            <h2 className="text-base font-bold text-white mb-4">Initialize Automation Pipeline</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-1">Pipeline Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#1c1c21] border border-zinc-850 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  placeholder="e.g. Lead scoring response flow"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-1">Pipeline Description</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-[#1c1c21] border border-zinc-850 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  placeholder="Explain what this automation accomplishes..."
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewName('');
                    setNewDesc('');
                  }}
                  className="px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/10 transition-colors"
                >
                  Initialize Canvas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
