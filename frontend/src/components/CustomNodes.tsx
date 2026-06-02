import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { 
  Play, 
  Mail, 
  Clock, 
  Globe, 
  Send, 
  Database, 
  Bell, 
  PlusSquare, 
  Sparkles, 
  Scale, 
  Smile, 
  Cpu, 
  GitBranch, 
  Filter, 
  Hourglass
} from 'lucide-react';

// Common header wrapper to keep code clean and modular
const NodeWrapper: React.FC<{
  title: string;
  type: string;
  icon: React.ReactNode;
  headerColor: string;
  selected?: boolean;
  children?: React.ReactNode;
}> = ({ title, type, icon, headerColor, selected, children }) => {
  return (
    <div className={`w-52 rounded-xl bg-[#121215]/95 border-2 ${
      selected ? 'border-indigo-500 glass-glow' : 'border-zinc-800'
    } shadow-2xl transition-all duration-200 select-none`}>
      {/* Node Header */}
      <div className={`p-3 rounded-t-lg flex items-center gap-2 border-b border-zinc-800 ${headerColor}`}>
        <div className="p-1 rounded bg-zinc-950/40 text-zinc-100 shrink-0">
          {icon}
        </div>
        <div className="overflow-hidden">
          <h3 className="text-xs font-bold text-white leading-tight truncate">{title}</h3>
          <span className="text-[9px] text-zinc-400 block tracking-wider uppercase font-mono">{type}</span>
        </div>
      </div>
      
      {/* Node Content */}
      <div className="p-3 text-[10px] text-zinc-400 bg-zinc-950/20 rounded-b-lg space-y-1">
        {children}
      </div>
    </div>
  );
};

// --- 1. Trigger Nodes (Output handle only) ---
export const ManualTriggerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Manual Trigger" type="Trigger" icon={<Play className="w-3.5 h-3.5 fill-white/80" />} headerColor="bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border-emerald-500/30" selected={selected}>
      <p className="text-[9px] text-zinc-500">Run pipeline manually by clicking Run.</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const EmailTriggerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Email Trigger" type="Trigger" icon={<Mail className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border-emerald-500/30" selected={selected}>
      <p className="text-[9px] text-zinc-500 truncate">Polls: {data.inbox || 'Inbox (Gmail)'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const ScheduleTriggerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Schedule Trigger" type="Trigger" icon={<Clock className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border-emerald-500/30" selected={selected}>
      <p className="text-[9px] text-zinc-500 truncate">Cron: {data.cron || '*/5 * * * *'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const WebhookTriggerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Webhook Trigger" type="Trigger" icon={<Globe className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border-emerald-500/30" selected={selected}>
      <span className="text-[8px] bg-zinc-900 px-1.5 py-0.5 rounded text-indigo-400 font-mono select-all">/api/executions/...</span>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});


// --- 2. Action Nodes (Input + Output handles) ---
export const SendEmailNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Send Email" type="Action" icon={<Send className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">To: {data.to_email || '{{trigger.email}}'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const SaveToDatabaseNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Save DB Row" type="Action" icon={<Database className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] text-zinc-500">Append object payload to workspace log.</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const SendNotificationNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Notification" type="Action" icon={<Bell className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">Channel: #{data.channel || 'general'} ({data.channel_type || 'slack'})</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const CreateTaskNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Create Task" type="Action" icon={<PlusSquare className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">Title: {data.title || 'Review lead'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});


// --- 3. AI Nodes (Input + Output handles, purple/violet glow themes) ---
export const AISummarizerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="AI Summarizer" type="AI Agent" icon={<Sparkles className="w-3.5 h-3.5 text-violet-400" />} headerColor="bg-gradient-to-r from-purple-500/20 to-pink-500/10 border-purple-500/30" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] text-zinc-400">Summarize long emails or support requests.</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const AILeadScorerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="AI Lead Scorer" type="AI Agent" icon={<Scale className="w-3.5 h-3.5 text-violet-400" />} headerColor="bg-gradient-to-r from-purple-500/20 to-pink-500/10 border-purple-500/30" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] text-zinc-400">Classify: High / Med / Low Priority.</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const AISentimentAnalyzerNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="AI Sentiment" type="AI Agent" icon={<Smile className="w-3.5 h-3.5 text-violet-400" />} headerColor="bg-gradient-to-r from-purple-500/20 to-pink-500/10 border-purple-500/30" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] text-zinc-400">Detect: Positive / Neutral / Negative.</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const AIContentGeneratorNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="AI Content Gen" type="AI Agent" icon={<Cpu className="w-3.5 h-3.5 text-violet-400" />} headerColor="bg-gradient-to-r from-purple-500/20 to-pink-500/10 border-purple-500/30" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">Prompt: {data.prompt || 'Draft email response...'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});


// --- 4. Logic Nodes (Input + Custom branch handles) ---
export const IfElseNode = memo(({ selected, data }: any) => {
  return (
    <div className={`w-52 rounded-xl bg-[#121215]/95 border-2 ${
      selected ? 'border-indigo-500 glass-glow' : 'border-zinc-800'
    } shadow-2xl transition-all duration-200 select-none relative`}>
      {/* Input */}
      <Handle type="target" position={Position.Top} id="input" />
      
      {/* Node Header */}
      <div className="p-3 rounded-t-lg flex items-center gap-2 border-b border-zinc-800 bg-gradient-to-r from-orange-500/15 to-amber-500/5 border-orange-500/20">
        <div className="p-1 rounded bg-zinc-950/40 text-zinc-100 shrink-0">
          <GitBranch className="w-3.5 h-3.5" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-white leading-tight truncate">If / Else</h3>
          <span className="text-[9px] text-zinc-400 block tracking-wider uppercase font-mono">Branch Logic</span>
        </div>
      </div>
      
      {/* Node Content */}
      <div className="p-3 text-[10px] text-zinc-400 bg-zinc-950/20 rounded-b-lg space-y-1">
        <p className="text-[9px] truncate">{data.left_value || 'Variable'} {data.operator || '=='} {data.right_value || 'Value'}</p>
        
        {/* Output Handles with Custom Branches */}
        <div className="mt-3 flex justify-between items-center text-[9px] font-bold text-zinc-500 uppercase px-1">
          <span className="text-emerald-400">✔ True</span>
          <span className="text-red-400">✖ False</span>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} id="true" style={{ left: '25%' }} />
      <Handle type="source" position={Position.Bottom} id="false" style={{ left: '75%' }} />
    </div>
  );
});

export const FilterNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Filter Data" type="Logic" icon={<Filter className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-orange-500/15 to-amber-500/5 border-orange-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">Key: {data.key || 'status'}</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

export const DelayNode = memo(({ selected, data }: any) => {
  return (
    <NodeWrapper title="Delay execution" type="Logic" icon={<Hourglass className="w-3.5 h-3.5" />} headerColor="bg-gradient-to-r from-orange-500/15 to-amber-500/5 border-orange-500/20" selected={selected}>
      <Handle type="target" position={Position.Top} id="input" />
      <p className="text-[9px] truncate">Time: {data.seconds || 2}s</p>
      <Handle type="source" position={Position.Bottom} id="output" />
    </NodeWrapper>
  );
});

// React Flow custom node map
export const nodeTypes = {
  manual_trigger: ManualTriggerNode,
  email_trigger: EmailTriggerNode,
  schedule_trigger: ScheduleTriggerNode,
  webhook_trigger: WebhookTriggerNode,
  send_email: SendEmailNode,
  save_to_database: SaveToDatabaseNode,
  send_notification: SendNotificationNode,
  create_task: CreateTaskNode,
  ai_summarizer: AISummarizerNode,
  ai_lead_scorer: AILeadScorerNode,
  ai_sentiment_analyzer: AISentimentAnalyzerNode,
  ai_content_generator: AIContentGeneratorNode,
  if_else: IfElseNode,
  filter: FilterNode,
  delay: DelayNode,
};
