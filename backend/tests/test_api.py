import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app.config import settings

# Setup standard in-memory test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_flowmind.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override database session dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_user_registration_and_login():
    # 1. Register User
    register_payload = {
        "name": "Test Engineer",
        "email": "test@flowmind.co",
        "password": "testpassword123"
    }
    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 201
    assert response.json()["email"] == "test@flowmind.co"
    assert response.json()["name"] == "Test Engineer"
    
    # 2. Login User
    login_payload = {
        "email": "test@flowmind.co",
        "password": "testpassword123"
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 200
    assert "access_token" in response.json()
    token = response.json()["access_token"]

    # 3. Fetch User profile
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json()["email"] == "test@flowmind.co"

def test_workflow_crud():
    # Setup auth token
    register_payload = {
        "name": "Test Engineer",
        "email": "test2@flowmind.co",
        "password": "testpassword123"
    }
    client.post("/api/auth/register", json=register_payload)
    login_response = client.post("/api/auth/login", json={"email": "test2@flowmind.co", "password": "testpassword123"})
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create Workflow
    workflow_payload = {
        "name": "Lead scoring response flow",
        "description": "Qualifies and routes enterprise leads",
        "is_active": True,
        "nodes": [
          {
            "node_id": "manual-trigger-1",
            "type": "manual_trigger",
            "label": "Manual Trigger",
            "configuration": {},
            "x": 100,
            "y": 100
          }
        ],
        "connections": []
    }
    response = client.post("/api/workflows", json=workflow_payload, headers=headers)
    assert response.status_code == 201
    assert response.json()["name"] == "Lead scoring response flow"
    assert len(response.json()["nodes"]) == 1
    flow_id = response.json()["id"]

    # 2. Get Workflows list
    response = client.get("/api/workflows", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 1

    # 3. Update Workflow Nodes
    update_payload = {
        "name": "Updated Flow Name",
        "nodes": [
          {
            "node_id": "manual-trigger-1",
            "type": "manual_trigger",
            "label": "Updated Label",
            "configuration": {},
            "x": 200,
            "y": 200
          }
        ],
        "connections": []
    }
    response = client.put(f"/api/workflows/{flow_id}", json=update_payload, headers=headers)
    assert response.status_code == 200
    assert response.json()["name"] == "Updated Flow Name"
    assert response.json()["nodes"][0]["label"] == "Updated Label"

    # 4. Delete Workflow
    response = client.delete(f"/api/workflows/{flow_id}", headers=headers)
    assert response.status_code == 204
