from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional

from app.database import get_db
from app.models import Workflow, Execution, User
from app.schemas import ExecutionResponse, ExecutionDetailResponse
from app.engine import WorkflowExecutor
from app.auth import get_current_user

router = APIRouter(prefix="/executions", tags=["Executions"])

@router.post("/{workflow_id}", response_model=ExecutionResponse)
async def trigger_execution(
    workflow_id: int,
    payload: Dict[str, Any] = {},
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id, 
        Workflow.user_id == current_user.id
    ).first()
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found or not owned by user")

    if not workflow.is_active:
        raise HTTPException(status_code=400, detail="Cannot execute an inactive workflow")

    try:
        executor = WorkflowExecutor(db, current_user.id)
        # Execute workflow synchronously/asynchronously inside this API thread
        # Using simple await here guarantees execution logs exist immediately upon return
        execution = await executor.execute(workflow_id, payload)
        return execution
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Execution failed to compile and start: {str(e)}"
        )

@router.get("/{execution_id}", response_model=ExecutionDetailResponse)
def get_execution_detail(
    execution_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    execution = db.query(Execution).join(Workflow).filter(
        Execution.id == execution_id,
        Workflow.user_id == current_user.id
    ).first()
    
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
        
    return execution

@router.get("/workflow/{workflow_id}", response_model=List[ExecutionResponse])
def get_workflow_executions(
    workflow_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify workflow ownership
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.user_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    return db.query(Execution).filter(
        Execution.workflow_id == workflow_id
    ).order_by(Execution.started_at.desc()).all()
