from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Any, Dict
from datetime import datetime

# --- Auth & User ---
class UserBase(BaseModel):
    name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    subscription_tier: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- Workflow Node ---
class WorkflowNodeBase(BaseModel):
    node_id: str
    type: str
    label: str
    configuration: Dict[str, Any] = Field(default_factory=dict)
    x: float = 0.0
    y: float = 0.0

class WorkflowNodeCreate(WorkflowNodeBase):
    pass

class WorkflowNodeResponse(WorkflowNodeBase):
    id: int
    workflow_id: int

    class Config:
        from_attributes = True

# --- Workflow Connection ---
class WorkflowConnectionBase(BaseModel):
    source_node: str
    target_node: str
    source_handle: Optional[str] = None
    target_handle: Optional[str] = None
    connection_id: Optional[str] = None

class WorkflowConnectionCreate(WorkflowConnectionBase):
    pass

class WorkflowConnectionResponse(WorkflowConnectionBase):
    id: int
    workflow_id: int

    class Config:
        from_attributes = True

# --- Workflow ---
class WorkflowBase(BaseModel):
    name: str
    description: Optional[str] = None
    is_active: bool = True

class WorkflowCreate(WorkflowBase):
    nodes: List[WorkflowNodeCreate] = Field(default_factory=list)
    connections: List[WorkflowConnectionCreate] = Field(default_factory=list)

class WorkflowUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    nodes: Optional[List[WorkflowNodeCreate]] = None
    connections: Optional[List[WorkflowConnectionCreate]] = None

class WorkflowResponse(WorkflowBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class WorkflowDetailResponse(WorkflowResponse):
    nodes: List[WorkflowNodeResponse] = []
    connections: List[WorkflowConnectionResponse] = []

    class Config:
        from_attributes = True

# --- Execution ---
class ExecutionLogResponse(BaseModel):
    id: int
    node_id: str
    status: str
    message: Optional[str] = None
    input_data: Optional[Dict[str, Any]] = None
    output_data: Optional[Dict[str, Any]] = None
    started_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ExecutionResponse(BaseModel):
    id: int
    workflow_id: int
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    trigger_payload: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class ExecutionDetailResponse(ExecutionResponse):
    logs: List[ExecutionLogResponse] = []

    class Config:
        from_attributes = True

# --- AI ---
class AIRequestBase(BaseModel):
    module_type: str
    prompt: str

class AIRequestResponse(AIRequestBase):
    id: int
    response: Optional[str] = None
    tokens_used: int
    timestamp: datetime

    class Config:
        from_attributes = True

# --- Analytics ---
class AnalyticsSummary(BaseModel):
    total_workflows: int
    active_workflows: int
    executions_today: int
    success_rate: float
    recent_activity: List[Dict[str, Any]]
