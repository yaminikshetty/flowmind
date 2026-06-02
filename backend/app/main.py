from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.config import settings
from app.database import engine, Base
from app.routers import auth, workflows, executions, analytics

# Initialize database tables on startup
# This creates flowmind.db file out-of-the-box for seamless testing
Base.metadata.create_all(bind=engine)

# Database Auto-Seeding logic for out-of-the-box developer testing
def seed_database():
    from app.database import SessionLocal
    from app.models import User, Workflow, WorkflowNode, WorkflowConnection
    from app.auth import get_password_hash

    db = SessionLocal()
    try:
        # 1. Seed admin account if it does not exist
        admin = db.query(User).filter(User.email == "admin@flowmind.co").first()
        if not admin:
            admin = User(
                name="SaaS Admin",
                email="admin@flowmind.co",
                password_hash=get_password_hash("admin1234"),
                subscription_tier="pro"  # seeded as pro for higher capacity
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)

            # 2. Seed a beautiful out-of-the-box sample workflow for visual editor demonstration
            sample_flow = Workflow(
                user_id=admin.id,
                name="AI Lead Qualifier & Alert Flow",
                description="Automatically scores customer inquiries, filters high-priority budgets, and pushes Slack alerts.",
                is_active=True
            )
            db.add(sample_flow)
            db.commit()
            db.refresh(sample_flow)

            # Seed nodes
            nodes = [
                WorkflowNode(
                    workflow_id=sample_flow.id,
                    node_id="manual-trigger",
                    type="manual_trigger",
                    label="Manual Trigger",
                    configuration={},
                    x=250,
                    y=40
                ),
                WorkflowNode(
                    workflow_id=sample_flow.id,
                    node_id="ai-scorer",
                    type="ai_lead_scorer",
                    label="AI Lead Scorer",
                    configuration={
                        "lead_details": "Name: {{trigger.name}}\nMessage: {{trigger.body}}"
                    },
                    x=250,
                    y=160
                ),
                WorkflowNode(
                    workflow_id=sample_flow.id,
                    node_id="if-gate",
                    type="if_else",
                    label="If / Else Check",
                    configuration={
                        "left_value": "{{nodes.ai_scorer.output}}",
                        "operator": "contains",
                        "right_value": "High Priority"
                    },
                    x=250,
                    y=280
                ),
                WorkflowNode(
                    workflow_id=sample_flow.id,
                    node_id="slack-notification",
                    type="send_notification",
                    label="Slack High-Priority Alert",
                    configuration={
                        "channel_type": "slack",
                        "channel": "leads-inbox",
                        "message_template": "🚨 High priority lead alert!\nContext: {{trigger.body}}"
                    },
                    x=120,
                    y=420
                ),
                WorkflowNode(
                    workflow_id=sample_flow.id,
                    node_id="db-log",
                    type="save_to_database",
                    label="Database Logger",
                    configuration={
                        "table": "lead_logs",
                        "row_data": {
                            "email": "{{trigger.email}}",
                            "status": "Archived"
                        }
                    },
                    x=380,
                    y=420
                )
            ]
            
            # Connections
            connections = [
                WorkflowConnection(
                    workflow_id=sample_flow.id,
                    connection_id="edge-1",
                    source_node="manual-trigger",
                    target_node="ai-scorer",
                    source_handle="output",
                    target_handle="input"
                ),
                WorkflowConnection(
                    workflow_id=sample_flow.id,
                    connection_id="edge-2",
                    source_node="ai-scorer",
                    target_node="if-gate",
                    source_handle="output",
                    target_handle="input"
                ),
                # If True -> Slack
                WorkflowConnection(
                    workflow_id=sample_flow.id,
                    connection_id="edge-3-true",
                    source_node="if-gate",
                    target_node="slack-notification",
                    source_handle="true",
                    target_handle="input"
                ),
                # If False -> Database
                WorkflowConnection(
                    workflow_id=sample_flow.id,
                    connection_id="edge-3-false",
                    source_node="if-gate",
                    target_node="db-log",
                    source_handle="false",
                    target_handle="input"
                )
            ]

            for node in nodes:
                db.add(node)
            for conn in connections:
                db.add(conn)
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"Failed to auto-seed startup records: {str(e)}")
    finally:
        db.close()

seed_database()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="FlowMind - Visually Design & Execute AI Workflow Automation Pipelines",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS setup for local web frontend calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify front-end domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix="/api")
app.include_router(workflows.router, prefix="/api")
app.include_router(executions.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")

@app.get("/", include_in_schema=False)
def root_redirect():
    """Redirect API root to interactive documentation."""
    return RedirectResponse(url="/docs")

@app.get("/api/health", tags=["Health"])
def health_check():
    """Checks service operational status."""
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "database": "connected"
    }
