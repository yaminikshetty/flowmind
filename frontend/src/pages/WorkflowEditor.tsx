import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { api } from '../context/AuthContext';
import { nodeTypes } from '../components/CustomNodes';
import { NodeConfigPanel } from '../components/NodeConfigPanel';
import { 
  Play, 
  Save, 
  ArrowLeft, 
  Trash2, 
  Cpu, 
  Zap, 
  GitBranch, 
  Activity, 
  Sparkles,
  HelpCircle,
  Clock,
  Layers,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';

interface WorkflowEditorProps {
  workflowId: number;
  onBack: () => void;
}

const initialNodes = [
  {
    id: 'trigger-node',
    type: 'manual_trigger',
    position: { x: 250, y: 50 },
    data: { label: 'Manual Trigger', configuration: {} }
  }
];

export const WorkflowEditorContent: React.FC<WorkflowEditorProps> = ({ workflowId, onBack }) => {
  const [workflow, setWorkflow] = useState<any>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  
  // Workspace saving & running states
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [logsList, setLogsList] = useState<any[]>([]);

  // Drag and drop helper reference
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  // Load Workflow layouts
  const loadWorkflow = useCallback(async () => {
    try {
      const res = await api.get(`/workflows/${workflowId}`);
      setWorkflow(res.data);
      
      if (res.data.nodes && res.data.nodes.length > 0) {
        // Map backend schema to React Flow compatible structure
        const mappedNodes = res.data.nodes.map((n: any) => ({
          id: n.node_id,
          type: n.type,
          position: { x: n.x, y: n.y },
          data: { 
            label: n.label, 
            configuration: n.configuration || {} 
          }
        }));
        
        const mappedEdges = res.data.connections.map((c: any) => ({
          id: c.connection_id || `edge-${c.source_node}-${c.target_node}`,
          source: c.source_node,
          target: c.target_node,
          sourceHandle: c.source_handle || 'output',
          targetHandle: c.target_handle || 'input',
          animated: false,
          style: { stroke: '#3f3f46' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#3f3f46'
          }
        }));
        
        setNodes(mappedNodes);
        setEdges(mappedEdges);
      } else {
        // Fallback default node
        setNodes(initialNodes);
        setEdges([]);
      }
    } catch (err) {
      console.error("Failed to load workflow detail: ", err);
    }
  }, [workflowId, setNodes, setEdges]);

  useEffect(() => {
    loadWorkflow();
  }, [loadWorkflow]);

  // Connect Node sockets together
  const onConnect = useCallback(
    (params: any) => {
      const edge = {
        ...params,
        id: `edge-${params.source}-${params.target}-${params.sourceHandle}-${params.targetHandle}`,
        animated: false,
        style: { stroke: '#3f3f46', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#3f3f46'
        }
      };
      setEdges((eds) => addEdge(edge, eds));
    },
    [setEdges]
  );

  // Drag Node Event Handlers
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');

      // Check if dropped element is valid
      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const labelMap: Record<string, string> = {
        manual_trigger: 'Manual Trigger',
        email_trigger: 'Email Polling',
        schedule_trigger: 'Schedule Clock',
        webhook_trigger: 'Webhook Endpoint',
        send_email: 'Send Email',
        save_to_database: 'Database Output',
        send_notification: 'Notification Out',
        create_task: 'Workspace Task',
        ai_summarizer: 'AI Summarizer',
        ai_lead_scorer: 'AI Lead Scorer',
        ai_sentiment_analyzer: 'AI Sentiment',
        ai_content_generator: 'AI Writer',
        if_else: 'If / Else Branch',
        filter: 'Filter Array',
        delay: 'Delay Timer',
      };

      const newId = `${type.replace('_', '-')}-${Date.now().toString().slice(-4)}`;
      const newNode = {
        id: newId,
        type,
        position,
        data: { 
          label: labelMap[type] || 'New Node', 
          configuration: {} 
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes]
  );

  // Node selection triggers config sidebar drawer
  const onNodeClick = useCallback((_: React.MouseEvent, node: any) => {
    setSelectedNode(node);
  }, []);

  const handleUpdateNodeConfig = useCallback((id: string, configuration: any, label?: string) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === id) {
          return {
            ...n,
            data: {
              ...n.data,
              label: label || n.data.label,
              configuration: { ...n.data.configuration, ...configuration }
            }
          };
        }
        return n;
      })
    );
    setSelectedNode(null);
  }, [setNodes]);

  const handleDeleteSelectedNode = useCallback(() => {
    if (!selectedNode) return;
    setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
    setEdges((eds) => eds.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id));
    setSelectedNode(null);
  }, [selectedNode, setNodes, setEdges]);

  // Saves React Flow positions and properties directly back to FastAPI SQLite
  const handleSaveWorkflow = async () => {
    setSaving(true);
    try {
      // Map nodes to backend models format
      const formattedNodes = nodes.map((n) => ({
        node_id: n.id,
        type: n.type,
        label: n.data.label || n.label || '',
        configuration: n.data.configuration || {},
        x: n.position.x,
        y: n.position.y
      }));

      // Map edges to backend models format
      const formattedConnections = edges.map((e) => ({
        connection_id: e.id,
        source_node: e.source,
        target_node: e.target,
        source_handle: e.sourceHandle || 'output',
        target_handle: e.targetHandle || 'input'
      }));

      await api.put(`/workflows/${workflowId}`, {
        name: workflow.name,
        description: workflow.description,
        is_active: workflow.is_active,
        nodes: formattedNodes,
        connections: formattedConnections
      });
      
      alert("Workflow canvas saved successfully!");
    } catch (err) {
      alert("Failed to save workflow. Verify backend service is operational.");
    } finally {
      setSaving(false);
    }
  };

  // Triggers visual step-by-step DAG engine execution run
  const handleTestExecute = async () => {
    if (nodes.length === 0) return;
    setRunning(true);
    setExecutionResult(null);
    setLogsList([]);
    
    // Automatically save canvas prior to running to guarantee engine compiles latest changes
    const formattedNodes = nodes.map((n) => ({
      node_id: n.id,
      type: n.type,
      label: n.data.label || n.label || '',
      configuration: n.data.configuration || {},
      x: n.position.x,
      y: n.position.y
    }));

    const formattedConnections = edges.map((e) => ({
      connection_id: e.id,
      source_node: e.source,
      target_node: e.target,
      source_handle: e.sourceHandle || 'output',
      target_handle: e.targetHandle || 'input'
    }));

    try {
      await api.put(`/workflows/${workflowId}`, {
        nodes: formattedNodes,
        connections: formattedConnections
      });

      // Submit triggering POST call
      // We send a mock trigger payload body
      const payload = {
        name: "Enterprise Client Lead",
        email: "alex@growthlabs.io",
        body: "Hello, I am interested in scheduling a demo. Our monthly budget is $12,500. We want to integrate delay modules and AI sentiment analysis immediately."
      };
      
      const res = await api.post(`/executions/${workflowId}`, payload);
      const execId = res.data.id;

      // Pool executions log step list
      // Since it runs synchronously/fast in local sqlite, we fetch detail directly!
      const statusRes = await api.get(`/executions/${execId}`);
      setExecutionResult(statusRes.data);
      setLogsList(statusRes.data.logs || []);

      // High fidelity animation sequence!
      // Flashes node borders green on successful execution pathways!
      animateExecutionPathways(statusRes.data.logs || []);

    } catch (err: any) {
      alert(err.response?.data?.detail || "Execution compilation aborted due to graph cycle loops or missing trigger definitions.");
    } finally {
      setRunning(false);
    }
  };

  const animateExecutionPathways = async (logs: any[]) => {
    // Highlight step nodes sequentially to mimic real-time engine processing
    for (const log of logs) {
      setActiveStepId(log.node_id);
      
      // Update specific node border values visually
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === log.node_id) {
            return {
              ...n,
              className: log.status === 'SUCCESS' ? 'border-emerald-500 glow-emerald' : 'border-red-500 glow-red'
            };
          }
          return n;
        })
      );
      
      // Flash connecting edges
      setEdges((eds) =>
        eds.map((e) => {
          if (e.source === log.node_id) {
            return {
              ...e,
              animated: true,
              style: { stroke: log.status === 'SUCCESS' ? '#10b981' : '#ef4444', strokeWidth: 3 }
            };
          }
          return e;
        })
      );

      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    setActiveStepId(null);
  };

  const handleResetNodeStyles = () => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        className: ''
      }))
    );
    setEdges((eds) =>
      eds.map((e) => ({
        ...e,
        animated: false,
        style: { stroke: '#3f3f46', strokeWidth: 2 }
      }))
    );
    setExecutionResult(null);
    setLogsList([]);
  };

  // Node Draggable panel list
  const nodeLibrary = [
    {
      group: 'Trigger Nodes',
      color: 'border-emerald-500/30 text-emerald-400',
      items: [
        { type: 'manual_trigger', label: 'Manual Trigger' },
        { type: 'email_trigger', label: 'Email Trigger' },
        { type: 'schedule_trigger', label: 'Schedule Clock' },
        { type: 'webhook_trigger', label: 'Webhook POST' },
      ]
    },
    {
      group: 'AI Agents Modules',
      color: 'border-purple-500/30 text-purple-400',
      items: [
        { type: 'ai_lead_scorer', label: 'Lead Scorer' },
        { type: 'ai_summarizer', label: 'Summarizer' },
        { type: 'ai_sentiment_analyzer', label: 'Sentiment' },
        { type: 'ai_content_generator', label: 'Content Gen' },
      ]
    },
    {
      group: 'Actions Sockets',
      color: 'border-blue-500/30 text-blue-400',
      items: [
        { type: 'send_email', label: 'Send Email' },
        { type: 'save_to_database', label: 'Database Log' },
        { type: 'send_notification', label: 'Notification' },
        { type: 'create_task', label: 'Create Task' },
      ]
    },
    {
      group: 'Logic & routing',
      color: 'border-orange-500/30 text-orange-400',
      items: [
        { type: 'if_else', label: 'If / Else Gate' },
        { type: 'filter', label: 'Filter Array' },
        { type: 'delay', label: 'Delay Timer' },
      ]
    }
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#0b0b0f] select-none font-sans overflow-hidden">
      {/* Visual Canvas Toolbar Header */}
      <div className="h-14 border-b border-[#1f1f23] px-6 bg-zinc-950/60 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="p-1.5 rounded-lg hover:bg-zinc-900 border border-transparent hover:border-zinc-800 text-zinc-400 hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-sm">{workflow?.name || 'Loading Canvas...'}</span>
              <span className="text-[9px] uppercase px-2 py-0.5 rounded-full font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                Visual Designer
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 truncate max-w-sm">{workflow?.description || 'Build modular graph pipelines'}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {executionResult && (
            <button
              onClick={handleResetNodeStyles}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-400 hover:text-zinc-200 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Styles
            </button>
          )}

          <button
            disabled={saving}
            onClick={handleSaveWorkflow}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Canvas'}
          </button>

          <button
            disabled={running}
            onClick={handleTestExecute}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white shadow-md shadow-indigo-500/15 flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white text-transparent" />
            {running ? 'Executing...' : 'Run Test Execution'}
          </button>
        </div>
      </div>

      {/* Workspace Split Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Draggable Node Library */}
        <div className="w-56 border-r border-[#1f1f23] bg-zinc-950/60 p-4 overflow-y-auto space-y-6 shrink-0 scrollbar-none">
          <div>
            <h3 className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 mb-1">Canvas Node Blocks</h3>
            <p className="text-[9px] text-zinc-600 leading-tight">Drag and drop elements into the editor sandbox canvas space.</p>
          </div>

          <hr className="border-zinc-900" />

          {nodeLibrary.map((group, gIdx) => (
            <div key={gIdx} className="space-y-2.5">
              <h4 className="text-[10px] font-bold text-zinc-400 select-none uppercase tracking-wide">{group.group}</h4>
              <div className="space-y-1.5">
                {group.items.map((item, idx) => (
                  <div
                    key={idx}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('application/reactflow', item.type);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                    className={`cursor-grab active:cursor-grabbing p-2.5 rounded-lg bg-[#121215] border border-zinc-850 hover:border-zinc-700 text-xs font-semibold text-zinc-300 flex items-center gap-2 hover:bg-[#18181c] transition-all`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/80 animate-pulse"></div>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Center: React Flow Canvas */}
        <div className="flex-1 relative flex flex-col bg-[#0b0b0f]" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            className="flex-1"
          >
            <Background color="#1f1f23" gap={16} size={1} />
            <Controls />
            <MiniMap 
              nodeColor={() => '#18181b'} 
              maskColor="rgba(9, 9, 11, 0.7)" 
              style={{ backgroundColor: '#121215', border: '1px solid #27272a' }}
            />
          </ReactFlow>

          {/* Floating Live Telemetry log card (Green overlay bottom right) */}
          {executionResult && (
            <div className="absolute bottom-4 right-4 z-20 w-80 bg-zinc-950/95 border border-zinc-850 rounded-xl p-4 glass shadow-2xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono uppercase font-extrabold tracking-wider text-indigo-400">Execution Telemetry</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-extrabold ${
                  executionResult.status === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {executionResult.status}
                </span>
              </div>
              
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 font-mono text-[9px] leading-relaxed">
                {logsList.map((log, lIdx) => (
                  <div key={lIdx} className="flex justify-between items-start border-b border-zinc-900 pb-1.5 last:border-b-0">
                    <div>
                      <span className="text-zinc-300 font-bold block">{log.node_id}</span>
                      <span className="text-zinc-500 text-[8px]">{log.message || 'No telemetry message'}</span>
                    </div>
                    <span className={log.status === 'SUCCESS' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                      ● {log.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Configuration Sidebar Drawer */}
        {selectedNode ? (
          <NodeConfigPanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            onUpdate={handleUpdateNodeConfig}
          />
        ) : (
          selectedNode === null && (
            <div className="w-80 border-l border-[#1f1f23] bg-[#09090b] flex flex-col items-center justify-center p-6 text-center select-none text-zinc-500 shrink-0">
              <HelpCircle className="w-8 h-8 text-zinc-850 mb-2" />
              <h4 className="text-xs font-bold text-zinc-400">Configuration Properties</h4>
              <p className="text-[10px] text-zinc-600 mt-1 leading-normal max-w-xs">Select any node on the workspace builder canvas grid to customize mapping keys, prompt weights and routes channels.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export const WorkflowEditor: React.FC<WorkflowEditorProps> = (props) => {
  return (
    <ReactFlowProvider>
      <WorkflowEditorContent {...props} />
    </ReactFlowProvider>
  );
};
