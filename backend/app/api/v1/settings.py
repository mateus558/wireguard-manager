from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models import Settings as SettingsModel
from app.schemas.settings import Settings, SettingsUpdate

import os

router = APIRouter()

def get_or_create_settings(db: Session) -> SettingsModel:
    settings = db.query(SettingsModel).first()
    if not settings:
        # Default defaults
        settings = SettingsModel(
            endpoint_address=os.getenv("SERVER_ENDPOINT", "localhost:51820"),
            dns="1.1.1.1",
            mtu=1420,
            persistent_keepalive=25,
            default_allowed_ips="0.0.0.0/0, ::/0"
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.get("", response_model=Settings)
def get_settings(db: Session = Depends(get_db)):
    return get_or_create_settings(db)

@router.put("", response_model=Settings)
def update_settings(settings_in: SettingsUpdate, db: Session = Depends(get_db)):
    settings = get_or_create_settings(db)
    
    settings.endpoint_address = settings_in.endpoint_address
    settings.dns = settings_in.dns
    settings.mtu = settings_in.mtu
    settings.persistent_keepalive = settings_in.persistent_keepalive
    settings.default_allowed_ips = settings_in.default_allowed_ips
    
    db.commit()
    db.refresh(settings)
    return settings
