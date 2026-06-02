import asyncio
import datetime
import re
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models import Workflow, WorkflowNode, WorkflowConnection, Execution, ExecutionLog
from app.integrations import IntegrationManager
from app.ai import evaluate_ai_call

def get_nested_value(data: Dict[str, Any], path: str) -> Any:
    """
    Safely retrieves a value from a nested dictionary using dot notation (e.g. 'nodes.node_1.output').
    """
    parts = path.split('.')
    current = data
    for part in parts:
        if isinstance(current, dict) and part in current:
            current = current[part]
        else:
            return f"{{{{{path}}}}}"  # Return placeholder if not found
    return current

def interpolate_value(value: Any, context: Dict[str, Any]) -> Any:
    """
    Recursively interpolates context placeholders like {{nodes.node_1.output}} or {{trigger.email}} inside values.
    """
    if isinstance(value, str):
        # Look for instances of {{path}}
        placeholders = re.findall(r'\{\{([^}]+)\}\}', value)
        if not placeholders:
            return value
        
        # If the string is exactly one placeholder, return the actual object type (e.g., dict or list)
        if len(placeholders) == 1 and value.strip() == f"{{{{{placeholders[0]}}}}}":
            resolved = get_nested_value(context, placeholders[0].strip())
            # If resolve succeeded, return it directly to preserve type
            if resolved != f"{{{{{placeholders[0]}}}}}":
                return resolved
            
        # String replacement for multiple/inline placeholders
        for placeholder in placeholders:
            path = placeholder.strip()
            resolved = get_nested_value(context, path)
            value = value.replace(f"{{{{{placeholder}}}}}", str(resolved))
        return value
        
    elif isinstance(value, dict):
        return {k: interpolate_value(v, context) for k, v in value.items()}
        
    elif isinstance(value, list):
        return [interpolate_value(item, context) for item in value]
        
    return value

class WorkflowExecutor:
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id

    async def execute(self, workflow_id: int, trigger_payload: Dict[str, Any]) -> Execution:
        """
        Executes a workflow step-by-step asynchronously using a queue.
        Logs every node step in the DB.
        """
        # Fetch workflow metadata
        workflow = self.db.query(Workflow).filter(Workflow.id == workflow_id).first()
        if not workflow:
            raise ValueError("Workflow not found")

        # Fetch nodes and connections
        nodes = self.db.query(WorkflowNode).filter(WorkflowNode.workflow_id == workflow_id).all()
        connections = self.db.query(WorkflowConnection).filter(WorkflowConnection.workflow_id == workflow_id).all()

        node_map = {n.node_id: n for n in nodes}
        
        # Build adjacency maps
        out_edges = {}
        for conn in connections:
            if conn.source_node not in out_edges:
                out_edges[conn.source_node] = []
            out_edges[conn.source_node].append(conn)

        # 1. Create main Execution record
        execution = Execution(
            workflow_id=workflow_id,
            status="RUNNING",
            started_at=datetime.datetime.utcnow(),
            trigger_payload=trigger_payload
        )
        self.db.add(execution)
        self.db.commit()
        self.db.refresh(execution)

        # Context store to share output values between nodes
        context_data = {
            "trigger": trigger_payload,
            "nodes": {}
        }

        # 2. Identify start node (look for trigger node)
        start_nodes = [n for n in nodes if n.type.endswith("trigger") or n.type == "manual_trigger"]
        if not start_nodes:
            # Fallback: Pick any node that has no incoming edges
            incoming = {c.target_node for c in connections}
            start_nodes = [n for n in nodes if n.node_id not in incoming]
            
        if not start_nodes:
            # Absolute fallback
            start_nodes = nodes[:1]

        if not start_nodes:
            execution.status = "FAILED"
            execution.completed_at = datetime.datetime.utcnow()
            self.db.commit()
            
            # Log failure
            fail_log = ExecutionLog(
                execution_id=execution.id,
                node_id="system",
                status="FAILED",
                message="Workflow contains no nodes to execute.",
                started_at=datetime.datetime.utcnow(),
                completed_at=datetime.datetime.utcnow()
            )
            self.db.add(fail_log)
            self.db.commit()
            return execution

        # Queue of nodes to process: holds tuples of (node_id, source_handle)
        queue = [(n.node_id, None) for n in start_nodes]
        visited = set()
        overall_failed = False

        while queue:
            node_id, prev_handle = queue.pop(0)
            
            # Prevent endless infinite loops in malformed graphs
            visit_key = f"{node_id}-{prev_handle}"
            if visit_key in visited:
                continue
            visited.add(visit_key)

            node = node_map.get(node_id)
            if not node:
                continue

            # Check if this node is conditional upon logical branches
            # E.g. If prev node was a Logic Node (if_else), we only run if we matched the correct branch
            # We enforce this in edge evaluation below, so we can run directly.

            # 3. Create ExecutionLog
            log_entry = ExecutionLog(
                execution_id=execution.id,
                node_id=node_id,
                status="RUNNING",
                started_at=datetime.datetime.utcnow()
            )
            self.db.add(log_entry)
            self.db.commit()
            self.db.refresh(log_entry)

            # 4. Interpolate configuration variables using the active context
            raw_config = node.configuration or {}
            interpolated_config = interpolate_value(raw_config, context_data)
            log_entry.input_data = interpolated_config

            node_success = True
            node_message = ""
            node_output = {}

            # 5. Route execution based on Node Type
            try:
                # Trigger Nodes
                if node.type in ["manual_trigger", "email_trigger", "schedule_trigger", "webhook_trigger"]:
                    # Simply forward the input trigger payload
                    node_output = {"output": trigger_payload}
                    node_message = "Trigger node activated successfully."

                # Action Nodes
                elif node.type == "send_email":
                    res = IntegrationManager.execute_gmail(interpolated_config, context_data)
                    node_output = res
                    node_message = res.get("message", "Email dispatched.")
                    if res.get("status") == "FAILED":
                        node_success = False

                elif node.type == "save_to_database":
                    row = interpolated_config.get("row_data", {})
                    node_output = {"status": "SUCCESS", "saved_row": row}
                    node_message = "Row successfully saved to target database sandbox."

                elif node.type == "send_notification":
                    # Determine Slack or Telegram
                    channel_type = interpolated_config.get("channel_type", "slack")
                    if channel_type == "telegram":
                        res = IntegrationManager.execute_telegram(interpolated_config, context_data)
                    else:
                        res = IntegrationManager.execute_slack(interpolated_config, context_data)
                    node_output = res
                    node_message = res.get("message", "Notification sent.")
                    if res.get("status") == "FAILED":
                        node_success = False

                elif node.type == "create_task":
                    task_title = interpolated_config.get("title", "New Work Task")
                    node_output = {"status": "SUCCESS", "task": {"title": task_title, "status": "TODO"}}
                    node_message = f"Task '{task_title}' created successfully."

                # AI Nodes
                elif node.type == "ai_summarizer":
                    content = interpolated_config.get("content", "")
                    ai_res = evaluate_ai_call(self.user_id, "email_summarization", content, self.db, interpolated_config)
                    node_output = {"output": ai_res}
                    node_message = "Content summarized successfully."

                elif node.type == "ai_lead_scorer":
                    lead_data = interpolated_config.get("lead_details", "")
                    ai_res = evaluate_ai_call(self.user_id, "lead_qualification", str(lead_data), self.db, interpolated_config)
                    node_output = {"output": ai_res}
                    node_message = "Lead qualified successfully."

                elif node.type == "ai_sentiment_analyzer":
                    text = interpolated_config.get("text", "")
                    ai_res = evaluate_ai_call(self.user_id, "sentiment_analysis", text, self.db, interpolated_config)
                    node_output = {"output": ai_res}
                    node_message = f"Sentiment categorized as: {ai_res}"

                elif node.type == "ai_content_generator":
                    prompt = interpolated_config.get("prompt", "")
                    ai_res = evaluate_ai_call(self.user_id, "content_generation", prompt, self.db, interpolated_config)
                    node_output = {"output": ai_res}
                    node_message = "AI content generated successfully."

                # Logic Nodes
                elif node.type == "if_else":
                    left = interpolated_config.get("left_value", "")
                    op = interpolated_config.get("operator", "equals")
                    right = interpolated_config.get("right_value", "")

                    branch = "false"
                    if op == "equals":
                        branch = "true" if str(left).strip().lower() == str(right).strip().lower() else "false"
                    elif op == "contains":
                        branch = "true" if str(right).strip().lower() in str(left).strip().lower() else "false"
                    elif op == "greater_than":
                        try:
                            branch = "true" if float(left) > float(right) else "false"
                        except ValueError:
                            branch = "false"
                    elif op == "less_than":
                        try:
                            branch = "true" if float(left) < float(right) else "false"
                        except ValueError:
                            branch = "false"

                    node_output = {"branch": branch}
                    node_message = f"If/Else evaluated. Branch taken: '{branch}'."

                elif node.type == "filter":
                    list_data = interpolated_config.get("items", [])
                    key = interpolated_config.get("key", "")
                    value = interpolated_config.get("value", "")
                    
                    filtered = []
                    if isinstance(list_data, list):
                        for item in list_data:
                            if isinstance(item, dict) and str(item.get(key, "")).lower() == str(value).lower():
                                filtered.append(item)
                    
                    node_output = {"output": filtered}
                    node_message = f"Filter criteria completed. Retained {len(filtered)} items."

                elif node.type == "delay":
                    delay_seconds = int(interpolated_config.get("seconds", 2))
                    # Avoid extremely long locks on sync local servers
                    delay_seconds = min(delay_seconds, 10)
                    node_message = f"Sleeping asynchronously for {delay_seconds} seconds."
                    await asyncio.sleep(delay_seconds)
                    node_output = {"output": "SUCCESS"}

                else:
                    node_message = f"Unknown node type '{node.type}'. Skipping operation."
                    node_output = {"output": "SKIPPED"}

            except Exception as ex:
                node_success = False
                node_message = f"Runtime Node Execution Error: {str(ex)}"
                node_output = {"error": str(ex)}

            # 6. Update step status inside context and database logs
            log_entry.status = "SUCCESS" if node_success else "FAILED"
            log_entry.message = node_message
            log_entry.output_data = node_output
            log_entry.completed_at = datetime.datetime.utcnow()
            
            # Store outputs in context so subsequent nodes can read them
            context_data["nodes"][node_id] = node_output
            self.db.commit()

            if not node_success:
                overall_failed = True
                break

            # 7. Add downstream connected nodes to executing queue
            edges = out_edges.get(node_id, [])
            for edge in edges:
                # If source is an if_else node, only proceed down matching branch edge
                if node.type == "if_else":
                    branch_taken = node_output.get("branch")
                    if edge.source_handle != branch_taken:
                        # Skip connection because it belongs to the other branch
                        continue
                
                queue.append((edge.target_node, edge.source_handle))

        # 8. Complete Master Execution status
        execution.status = "FAILED" if overall_failed else "SUCCESS"
        execution.completed_at = datetime.datetime.utcnow()
        self.db.commit()

        return execution
