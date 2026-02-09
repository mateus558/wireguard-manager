from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class PeerBase(BaseModel):
    name: str
    allowed_ips: str = Field(..., description="IP address with CIDR, e.g. 10.0.0.2/32")
    client_allowed_ips: Optional[str] = Field(None, description="Override AllowedIPs for client config")
    endpoint: Optional[str] = None
    enabled: bool = True

class PeerCreate(PeerBase):
    pass

class PeerUpdate(PeerBase):
    name: Optional[str] = None
    allowed_ips: Optional[str] = None
    client_allowed_ips: Optional[str] = None
    enabled: Optional[bool] = None

class PeerInDBBase(PeerBase):
    id: int
    public_key: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Peer(PeerInDBBase):
    latest_handshake: Optional[int] = 0
    transfer_rx: Optional[int] = 0
    transfer_tx: Optional[int] = 0
    active_endpoint: Optional[str] = None

class PeerDetail(PeerInDBBase):
    private_key: str
    preshared_key: Optional[str] = None
