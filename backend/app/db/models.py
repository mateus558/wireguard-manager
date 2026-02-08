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
    endpoint = Column(String, nullable=True) # For site-to-site
    enabled = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
