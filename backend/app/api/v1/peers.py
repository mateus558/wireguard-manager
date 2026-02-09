from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models import Peer as PeerModel
from app.schemas.peer import Peer, PeerCreate, PeerUpdate, PeerDetail
from app.core import crypto, config, sys_exec

router = APIRouter()

@router.get("", response_model=List[Peer])
def read_peers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    peers = db.query(PeerModel).offset(skip).limit(limit).all()
    
    # Fetch live stats
    wg_stats = sys_exec.get_wireguard_stats()
    
    # Merge stats
    for peer in peers:
        if peer.public_key in wg_stats:
            stat = wg_stats[peer.public_key]
            peer.latest_handshake = stat.get("latest_handshake", 0)
            peer.transfer_rx = stat.get("transfer_rx", 0)
            peer.transfer_tx = stat.get("transfer_tx", 0)
            peer.active_endpoint = stat.get("endpoint")
        else:
            peer.latest_handshake = 0
            peer.transfer_rx = 0
            peer.transfer_tx = 0
            peer.active_endpoint = None
            
    return peers

@router.post("", response_model=PeerDetail)
def create_peer(peer_in: PeerCreate, db: Session = Depends(get_db)):
    # 1. Generate keys
    try:
        private_key = crypto.generate_private_key()
        public_key = crypto.generate_public_key(private_key)
        preshared_key = crypto.generate_preshared_key()
    except crypto.CryptoError as e:
        raise HTTPException(status_code=500, detail=str(e))

    # 2. Check for existing public key (though unlikely with random gen)
    if db.query(PeerModel).filter(PeerModel.public_key == public_key).first():
        raise HTTPException(status_code=400, detail="Public key already exists")

    # 3. Create DB object
    db_peer = PeerModel(
        name=peer_in.name,
        public_key=public_key,
        private_key=private_key,
        preshared_key=preshared_key,
        allowed_ips=peer_in.allowed_ips,
        client_allowed_ips=peer_in.client_allowed_ips,
        endpoint=peer_in.endpoint,
        enabled=peer_in.enabled
    )
    db.add(db_peer)
    db.commit()
    db.refresh(db_peer)

    # 4. Update WireGuard config
    all_peers = db.query(PeerModel).all()
    settings = get_or_create_settings(db)
    try:
        config.write_server_config(all_peers, settings=settings)
        sys_exec.run_wg_syncconf("/etc/wireguard/wg_confs/wg0.conf")
    except Exception as e:
        print(f"Failed to sync WireGuard config: {e}")

    return db_peer

@router.get("/{peer_id}", response_model=PeerDetail)
def read_peer(peer_id: int, db: Session = Depends(get_db)):
    peer = db.query(PeerModel).filter(PeerModel.id == peer_id).first()
    if peer is None:
        raise HTTPException(status_code=404, detail="Peer not found")
    return peer

from app.api.v1.settings import get_or_create_settings

@router.get("/{peer_id}/config", response_class=PlainTextResponse)
def get_peer_config(peer_id: int, db: Session = Depends(get_db)):
    peer = db.query(PeerModel).filter(PeerModel.id == peer_id).first()
    if peer is None:
        raise HTTPException(status_code=404, detail="Peer not found")
    
    settings = get_or_create_settings(db)
    return config.generate_peer_config(peer, settings)

@router.put("/{peer_id}", response_model=PeerDetail)
def update_peer(peer_id: int, peer_in: PeerUpdate, db: Session = Depends(get_db)):
    peer = db.query(PeerModel).filter(PeerModel.id == peer_id).first()
    if not peer:
        raise HTTPException(status_code=404, detail="Peer not found")
    
    update_data = peer_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(peer, field, value)
    
    db.commit()
    db.refresh(peer)
    
    # Sync config
    all_peers = db.query(PeerModel).all()
    settings = get_or_create_settings(db)
    try:
        config.write_server_config(all_peers, settings=settings)
        sys_exec.run_wg_syncconf("/etc/wireguard/wg_confs/wg0.conf")
    except Exception as e:
        print(f"Failed to sync WireGuard config: {e}")
        
    return peer

@router.delete("/{peer_id}", response_model=Peer)
def delete_peer(peer_id: int, db: Session = Depends(get_db)):
    peer = db.query(PeerModel).filter(PeerModel.id == peer_id).first()
    if peer is None:
        raise HTTPException(status_code=404, detail="Peer not found")
    
    db.delete(peer)
    db.commit()

    # Sync after delete
    all_peers = db.query(PeerModel).all()
    settings = get_or_create_settings(db)
    try:
        config.write_server_config(all_peers, settings=settings)
        sys_exec.run_wg_syncconf("/etc/wireguard/wg_confs/wg0.conf")
    except Exception as e:
        print(f"Failed to sync WireGuard config after delete: {e}")

    return peer
