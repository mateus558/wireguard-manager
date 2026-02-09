from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from .session import Base

class Peer(Base):
    __tablename__ = "peers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    public_key = Column(String, unique=True, index=True)
    private_key = Column(String)  # Stored for config generation, restrict access!
    preshared_key = Column(String)
    allowed_ips = Column(String) # e.g. "10.0.0.2/32"
    client_allowed_ips = Column(String, nullable=True) # Override for peer's config
    endpoint = Column(String, nullable=True) # For site-to-site
    enabled = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Settings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    # Single row enforcement can be done in logic or check constraint, logic is easier for MVP
    endpoint_address = Column(String, default="vpn.example.com:51820")
    server_interface_address = Column(String, default="10.0.0.1/24")
    listen_port = Column(Integer, default=51820)
    dns = Column(String, default="1.1.1.1")
    mtu = Column(Integer, default=1420)
    persistent_keepalive = Column(Integer, default=25)
    default_allowed_ips = Column(String, default="0.0.0.0/0, ::/0")
    external_interface = Column(String, default="eth0")
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())
