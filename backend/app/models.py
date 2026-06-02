import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean, JSON, Float
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    subscription_tier = Column(String, default="free")  # free, pro, business
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    workflows = relationship("Workflow", back_populates="user", cascade="all, delete-orphan")
    ai_requests = relationship("AIRequest", back_populates="user", cascade="all, delete-orphan")


class Workflow(Base):
    __tablename__ = "workflows"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="workflows")
    nodes = relationship("WorkflowNode", back_populates="workflow", cascade="all, delete-orphan")
    connections = relationship("WorkflowConnection", back_populates="workflow", cascade="all, delete-orphan")
    executions = relationship("Execution", back_populates="workflow", cascade="all, delete-orphan")


class WorkflowNode(Base):
    __tablename__ = "workflow_nodes"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id", ondelete="CASCADE"), nullable=False)
    node_id = Column(String, nullable=False, index=True)  # ReactFlow client node id (e.g. 'node_1')
    type = Column(String, nullable=False)  # trigger, action, ai, logic
    label = Column(String, nullable=False)
    configuration = Column(JSON, default={})  # custom keys/vals per type
    x = Column(Float, default=0.0)
    y = Column(Float, default=0.0)

    workflow = relationship("Workflow", back_populates="nodes")


class WorkflowConnection(Base):
    __tablename__ = "workflow_connections"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id", ondelete="CASCADE"), nullable=False)
    connection_id = Column(String, nullable=True)  # Optional edge id
    source_node = Column(String, nullable=False)  # ReactFlow source node id
    target_node = Column(String, nullable=False)  # ReactFlow target node id
    source_handle = Column(String, nullable=True)
    target_handle = Column(String, nullable=True)

    workflow = relationship("Workflow", back_populates="connections")


class Execution(Base):
    __tablename__ = "executions"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, default="PENDING")  # PENDING, RUNNING, SUCCESS, FAILED
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    trigger_payload = Column(JSON, default={})

    workflow = relationship("Workflow", back_populates="executions")
    logs = relationship("ExecutionLog", back_populates="execution", cascade="all, delete-orphan")


class ExecutionLog(Base):
    __tablename__ = "execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    execution_id = Column(Integer, ForeignKey("executions.id", ondelete="CASCADE"), nullable=False)
    node_id = Column(String, nullable=False)  # ReactFlow source node id
    status = Column(String, nullable=False)  # PENDING, RUNNING, SUCCESS, FAILED
    message = Column(String, nullable=True)
    input_data = Column(JSON, default={})
    output_data = Column(JSON, default={})
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    execution = relationship("Execution", back_populates="logs")


class AIRequest(Base):
    __tablename__ = "ai_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    module_type = Column(String, nullable=False)  # lead_qualification, sentiment_analysis, email_summarization, content_generation
    prompt = Column(String, nullable=False)
    response = Column(String, nullable=True)
    tokens_used = Column(Integer, default=0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="ai_requests")
