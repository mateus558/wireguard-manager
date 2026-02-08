from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import sys
import os

# Ensure app can be imported
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app
from app.db.session import Base, get_db

# Setup in-memory DB for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

def test_read_main():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "WireGuard Manager API is running"}

def test_create_peer():
    # Mocking crypto and sys_exec
    from unittest.mock import patch, MagicMock
    
    with patch("app.api.v1.peers.crypto") as mock_crypto, \
         patch("app.api.v1.peers.sys_exec") as mock_sys_exec:
        
        mock_crypto.generate_private_key.return_value = "PRIVATE_KEY"
        mock_crypto.generate_public_key.return_value = "PUBLIC_KEY"
        mock_crypto.generate_preshared_key.return_value = "PSK"
        
        # Mock sys_exec to avoid Docker calls
        mock_sys_exec.run_wg_syncconf.return_value = True
        
        response = client.post(
            "/api/v1/peers/",
            json={"name": "Test Peer", "allowed_ips": "10.0.0.3/32", "enabled": True},
        )
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["name"] == "Test Peer"
        assert data["public_key"] == "PUBLIC_KEY"
        assert "id" in data

def test_read_peers():
    response = client.get("/api/v1/peers/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
