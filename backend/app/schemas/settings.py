from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class SettingsBase(BaseModel):
    endpoint_address: str = Field(..., description="Public IP/Hostname:Port (e.g. 203.0.113.1:51820)")
    server_interface_address: str = Field("10.0.0.1/24", description="Internal VPN address (e.g. 10.0.0.1/24)")
    listen_port: int = Field(51820, description="WireGuard UDP port")
    dns: str = Field("1.1.1.1", description="DNS servers for clients")
    mtu: int = Field(1420, description="MTU size")
    persistent_keepalive: int = Field(25, description="Keepalive interval in seconds")
    default_allowed_ips: str = Field("0.0.0.0/0, ::/0", description="Default AllowedIPs for new peers")
    external_interface: str = Field("eth0", description="External network interface for NAT (e.g. eth0, ens3)")

class SettingsCreate(SettingsBase):
    pass

class SettingsUpdate(SettingsBase):
    pass

class Settings(SettingsBase):
    id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
