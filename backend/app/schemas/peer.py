from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class PeerBase(BaseModel):
    name: str
    allowed_ips: str = Field(..., description="IP address with CIDR, e.g. 10.0.0.2/32")
    endpoint: Optional[str] = None
    enabled: bool = True

class PeerCreate(PeerBase):
    pass

class PeerUpdate(PeerBase):
    name: Optional[str] = None
    allowed_ips: Optional[str] = None
    enabled: Optional[bool] = None

class PeerInDBBase(PeerBase):
    id: int
    public_key: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Peer(PeerInDBBase):
    pass

class PeerDetail(PeerInDBBase):
    private_key: str
    preshared_key: Optional[str] = None
