from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Workflow, WorkflowNode, WorkflowConnection, User
from app.schemas import WorkflowCreate, WorkflowResponse, WorkflowDetailResponse, WorkflowUpdate
from app.auth import get_current_user

router = APIRouter(prefix="/workflows", tags=["Workflows"])

@router.get("", response_model=List[WorkflowResponse])
def list_workflows(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Workflow).filter(Workflow.user_id == current_user.id).order_by(Workflow.created_at.desc()).all()

@router.get("/{workflow_id}", response_model=WorkflowDetailResponse)
def get_workflow(
    workflow_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id, 
        Workflow.user_id == current_user.id
    ).first()
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@router.post("", response_model=WorkflowDetailResponse, status_code=status.HTTP_201_CREATED)
def create_workflow(
    workflow_in: WorkflowCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Free tier validation checks
    if current_user.subscription_tier == "free":
        count = db.query(Workflow).filter(Workflow.user_id == current_user.id).count()
        if count >= 5:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Free Tier plan is limited to a maximum of 5 workflows. Please upgrade to Pro for more."
            )
    elif current_user.subscription_tier == "pro":
        count = db.query(Workflow).filter(Workflow.user_id == current_user.id).count()
        if count >= 50:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Pro Tier plan is limited to a maximum of 50 workflows. Please upgrade to Business for unlimited."
            )

    new_workflow = Workflow(
        user_id=current_user.id,
        name=workflow_in.name,
        description=workflow_in.description,
        is_active=workflow_in.is_active
    )
    db.add(new_workflow)
    db.commit()
    db.refresh(new_workflow)

    # Insert Nodes
    for n in workflow_in.nodes:
        db_node = WorkflowNode(
            workflow_id=new_workflow.id,
            node_id=n.node_id,
            type=n.type,
            label=n.label,
            configuration=n.configuration,
            x=n.x,
            y=n.y
        )
        db.add(db_node)

    # Insert Connections
    for c in workflow_in.connections:
        db_conn = WorkflowConnection(
            workflow_id=new_workflow.id,
            connection_id=c.connection_id,
            source_node=c.source_node,
            target_node=c.target_node,
            source_handle=c.source_handle,
            target_handle=c.target_handle
        )
        db.add(db_conn)

    db.commit()
    db.refresh(new_workflow)
    return new_workflow

@router.put("/{workflow_id}", response_model=WorkflowDetailResponse)
def update_workflow(
    workflow_id: int,
    workflow_in: WorkflowUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id, 
        Workflow.user_id == current_user.id
    ).first()
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    # Update metadata
    if workflow_in.name is not None:
        workflow.name = workflow_in.name
    if workflow_in.description is not None:
        workflow.description = workflow_in.description
    if workflow_in.is_active is not None:
        workflow.is_active = workflow_in.is_active

    db.commit()

    # Re-synchronize canvas items (Nodes and connections) if supplied
    if workflow_in.nodes is not None:
        # Delete old nodes
        db.query(WorkflowNode).filter(WorkflowNode.workflow_id == workflow.id).delete()
        # Add new nodes
        for n in workflow_in.nodes:
            db_node = WorkflowNode(
                workflow_id=workflow.id,
                node_id=n.node_id,
                type=n.type,
                label=n.label,
                configuration=n.configuration,
                x=n.x,
                y=n.y
            )
            db.add(db_node)

    if workflow_in.connections is not None:
        # Delete old connections
        db.query(WorkflowConnection).filter(WorkflowConnection.workflow_id == workflow.id).delete()
        # Add new connections
        for c in workflow_in.connections:
            db_conn = WorkflowConnection(
                workflow_id=workflow.id,
                connection_id=c.connection_id,
                source_node=c.source_node,
                target_node=c.target_node,
                source_handle=c.source_handle,
                target_handle=c.target_handle
            )
            db.add(db_conn)

    db.commit()
    db.refresh(workflow)
    return workflow

@router.delete("/{workflow_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workflow(
    workflow_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id, 
        Workflow.user_id == current_user.id
    ).first()
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    db.delete(workflow)
    db.commit()
    return None
