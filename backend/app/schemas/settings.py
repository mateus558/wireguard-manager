from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class SettingsBase(BaseModel):
    endpoint_address: str = Field(..., description="Public IP/Hostname:Port (e.g. 203.0.113.1:51820)")
    dns: str = Field("1.1.1.1", description="DNS servers for clients")
    mtu: int = Field(1420, description="MTU size")
    persistent_keepalive: int = Field(25, description="Keepalive interval in seconds")
    default_allowed_ips: str = Field("0.0.0.0/0, ::/0", description="Default AllowedIPs for new peers")

class SettingsCreate(SettingsBase):
    pass

class SettingsUpdate(SettingsBase):
    pass

class Settings(SettingsBase):
    id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
