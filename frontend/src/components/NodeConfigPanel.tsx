import React, { useState, useEffect } from 'react';
import { X, Save, Copy, Check } from 'lucide-react';

interface NodeConfigPanelProps {
  node: any;
  onClose: () => void;
  onUpdate: (id: string, configuration: any, label?: string) => void;
}

export const NodeConfigPanel: React.FC<NodeConfigPanelProps> = ({ node, onClose, onUpdate }) => {
  const [label, setLabel] = useState(node.data?.label || node.label || '');
  const [config, setConfig] = useState<any>(node.data?.configuration || node.configuration || {});
  const [copied, setCopied] = useState(false);

  // Sync state when active node selection transitions
  useEffect(() => {
    setLabel(node.data?.label || node.label || '');
    setConfig(node.data?.configuration || node.configuration || {});
  }, [node]);

  const handleChange = (key: string, value: any) => {
    setConfig((prev: any) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(node.id, config, label);
  };

  const copyWebhookUrl = () => {
    const url = `http://localhost:8000/api/executions/trigger-webhook?node_id=${node.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderFormFields = () => {
    const nodeType = node.type;

    switch (nodeType) {
      case 'email_trigger':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Gmail Inbox Folder</label>
              <input
                type="text"
                value={config.inbox || 'Inbox'}
                onChange={(e) => handleChange('inbox', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Polling Rate (minutes)</label>
              <input
                type="number"
                value={config.poll_rate || 5}
                onChange={(e) => handleChange('poll_rate', parseInt(e.target.value) || 5)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        );

      case 'schedule_trigger':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Cron Expression</label>
              <input
                type="text"
                value={config.cron || '*/5 * * * *'}
                onChange={(e) => handleChange('cron', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                placeholder="*/5 * * * *"
              />
              <span className="text-[10px] text-zinc-500 block mt-1">Default runs every 5 minutes.</span>
            </div>
          </div>
        );

      case 'webhook_trigger':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Webhook Address</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={`http://localhost:8000/api/executions/${node.id}`}
                  className="flex-1 bg-[#1c1c21]/60 border border-zinc-800/80 rounded-lg px-3 py-2 text-[10px] font-mono text-indigo-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyWebhookUrl}
                  className="px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <span className="text-[9px] text-zinc-500 block mt-1.5">Submit HTTP POST requests directly to start executions.</span>
            </div>
          </div>
        );

      case 'send_email':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Recipient Address</label>
              <input
                type="text"
                value={config.to_email || ''}
                onChange={(e) => handleChange('to_email', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="customer@inquiry.com or {{trigger.email}}"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Subject Header</label>
              <input
                type="text"
                value={config.subject || ''}
                onChange={(e) => handleChange('subject', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Automated FollowMind Reply"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Body Text Template</label>
              <textarea
                rows={4}
                value={config.body_template || ''}
                onChange={(e) => handleChange('body_template', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                placeholder="Hi {{trigger.name}}, thanks for reaching out!"
              />
            </div>
          </div>
        );

      case 'save_to_database':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Workspace Table Name</label>
              <input
                type="text"
                value={config.table || 'leads_inbox'}
                onChange={(e) => handleChange('table', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Row Payload Template (JSON)</label>
              <textarea
                rows={4}
                value={config.row_data ? (typeof config.row_data === 'object' ? JSON.stringify(config.row_data, null, 2) : config.row_data) : '{\n  "email": "{{trigger.email}}",\n  "sentiment": "{{nodes.sentiment_node.output}}"\n}'}
                onChange={(e) => {
                  try {
                    // Try parsing JSON or store raw string, parse during execute
                    const parsed = JSON.parse(e.target.value);
                    handleChange('row_data', parsed);
                  } catch (err) {
                    handleChange('row_data', e.target.value);
                  }
                }}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        );

      case 'send_notification':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Notification Service</label>
              <select
                value={config.channel_type || 'slack'}
                onChange={(e) => handleChange('channel_type', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="slack">Slack Notification</option>
                <option value="telegram">Telegram Bot Chat</option>
              </select>
            </div>
            {config.channel_type === 'telegram' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Telegram Bot Token</label>
                  <input
                    type="password"
                    value={config.bot_token || ''}
                    onChange={(e) => handleChange('bot_token', e.target.value)}
                    className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    placeholder="YOUR_BOT_TOKEN"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Chat ID</label>
                  <input
                    type="text"
                    value={config.chat_id || ''}
                    onChange={(e) => handleChange('chat_id', e.target.value)}
                    className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    placeholder="e.g. 54321098"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Slack Webhook URL</label>
                  <input
                    type="password"
                    value={config.webhook_url || ''}
                    onChange={(e) => handleChange('webhook_url', e.target.value)}
                    className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    placeholder="https://hooks.slack.com/services/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Slack Channel Name</label>
                  <input
                    type="text"
                    value={config.channel || 'general'}
                    onChange={(e) => handleChange('channel', e.target.value)}
                    className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Message Text Template</label>
              <textarea
                rows={3}
                value={config.message_template || ''}
                onChange={(e) => handleChange('message_template', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Alert! New High-Priority Lead detected from {{trigger.email}}."
              />
            </div>
          </div>
        );

      case 'create_task':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Task Card Title</label>
              <input
                type="text"
                value={config.title || ''}
                onChange={(e) => handleChange('title', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Follow up with {{trigger.name}}"
              />
            </div>
          </div>
        );

      case 'ai_summarizer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Content to Summarize</label>
              <textarea
                rows={4}
                value={config.content || ''}
                onChange={(e) => handleChange('content', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="{{trigger.body}} or {{trigger.message}}"
              />
            </div>
          </div>
        );

      case 'ai_lead_scorer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Lead Context String</label>
              <textarea
                rows={4}
                value={config.lead_details || ''}
                onChange={(e) => handleChange('lead_details', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Name: {{trigger.name}}\nMessage: {{trigger.body}}"
              />
            </div>
          </div>
        );

      case 'ai_sentiment_analyzer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Evaluate Target Text</label>
              <textarea
                rows={4}
                value={config.text || ''}
                onChange={(e) => handleChange('text', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Analyzing: {{trigger.body}}"
              />
            </div>
          </div>
        );

      case 'ai_content_generator':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">AI Context / Prompt Instruction</label>
              <textarea
                rows={4}
                value={config.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="Draft a professional response to customer message: {{trigger.body}} showing high priority support."
              />
            </div>
          </div>
        );

      case 'if_else':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Left Value (Subject)</label>
              <input
                type="text"
                value={config.left_value || ''}
                onChange={(e) => handleChange('left_value', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. {{nodes.lead_scorer.output}}"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Logical Operator</label>
              <select
                value={config.operator || 'equals'}
                onChange={(e) => handleChange('operator', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="equals">Equals (case insensitive)</option>
                <option value="contains">Contains (sub-string match)</option>
                <option value="greater_than">Greater Than (&gt;)</option>
                <option value="less_than">Less Than (&lt;)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Right Value (Object)</label>
              <input
                type="text"
                value={config.right_value || ''}
                onChange={(e) => handleChange('right_value', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. High Priority"
              />
            </div>
          </div>
        );

      case 'filter':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Array (JSON Reference)</label>
              <input
                type="text"
                value={config.items || ''}
                onChange={(e) => handleChange('items', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. {{nodes.sheets_read.output.rows}}"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Match Key Name</label>
              <input
                type="text"
                value={config.key || ''}
                onChange={(e) => handleChange('key', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. Status"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Key Value</label>
              <input
                type="text"
                value={config.value || ''}
                onChange={(e) => handleChange('value', e.target.value)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. Completed"
              />
            </div>
          </div>
        );

      case 'delay':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Delay Duration (seconds)</label>
              <input
                type="number"
                value={config.seconds || 2}
                onChange={(e) => handleChange('seconds', parseInt(e.target.value) || 2)}
                className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                min={1}
                max={10}
              />
              <span className="text-[10px] text-zinc-500 block mt-1">Maximum delayed execution is capped at 10s for developer safety.</span>
            </div>
          </div>
        );

      default:
        return (
          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-500 text-center text-xs">
            No dynamic configuration parameters available for this node class.
          </div>
        );
    }
  };

  return (
    <div className="w-80 border-l border-[#1f1f23] bg-[#09090b] flex flex-col justify-between select-none">
      {/* Panel Top */}
      <div>
        <div className="p-4 border-b border-[#1f1f23] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white truncate">Configure Node</h2>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{node.id}</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-4 space-y-5">
          {/* Label Field */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Display Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full bg-[#1c1c21] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <hr className="border-zinc-900" />

          {/* Type-Specific Fields */}
          <div>
            <h4 className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-3">Parameters Settings</h4>
            {renderFormFields()}
          </div>
        </form>
      </div>

      {/* Save Button */}
      <div className="p-4 border-t border-[#1f1f23] bg-zinc-950/40">
        <button
          onClick={handleApply}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-500/10"
        >
          <Save className="w-4 h-4" />
          Apply Configuration
        </button>
      </div>
    </div>
  );
};
