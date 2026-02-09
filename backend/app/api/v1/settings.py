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
            server_interface_address="10.25.50.1/24",
            listen_port=51820,
            dns="1.1.1.1",
            mtu=1420,
            persistent_keepalive=25,
            default_allowed_ips="0.0.0.0/0, ::/0",
            external_interface="eth0"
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
    settings.server_interface_address = settings_in.server_interface_address
    settings.listen_port = settings_in.listen_port
    settings.dns = settings_in.dns
    settings.mtu = settings_in.mtu
    settings.persistent_keepalive = settings_in.persistent_keepalive
    settings.default_allowed_ips = settings_in.default_allowed_ips
    settings.external_interface = settings_in.external_interface
    
    db.commit()
    db.refresh(settings)

    # Sync WireGuard config when settings change
    from app.core import config, sys_exec
    from app.db.models import Peer as PeerModel
    all_peers = db.query(PeerModel).all()
    try:
        config.write_server_config(all_peers, settings=settings)
        sys_exec.run_wg_syncconf("/etc/wireguard/wg_confs/wg0.conf")
    except Exception as e:
        print(f"Failed to sync WireGuard config after settings update: {e}")

    return settings
