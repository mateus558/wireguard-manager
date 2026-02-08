from app.schemas.peer import Peer
from typing import List

# TODO: Move these to settings
SERVER_PRIVATE_KEY = "SERVER_PRIVATE_KEY_PLACEHOLDER" # Should be loaded from env or db
SERVER_PUBLIC_KEY = "SERVER_PUBLIC_KEY_PLACEHOLDER"
SERVER_ENDPOINT = "vpn.example.com:51820"
SERVER_ALLOWED_IPS = "0.0.0.0/0, ::/0"

def generate_peer_config(peer: Peer) -> str:
    """
    Generate the configuration file content for a peer (client).
    """
    config = f"""[Interface]
PrivateKey = {peer.private_key}
Address = {peer.allowed_ips}
# DNS = 1.1.1.1

[Peer]
PublicKey = {SERVER_PUBLIC_KEY}
Endpoint = {SERVER_ENDPOINT}
AllowedIPs = {SERVER_ALLOWED_IPS}
PersistentKeepalive = 25
"""
    if peer.preshared_key:
        config = config.replace("[Peer]\n", f"[Peer]\nPresharedKey = {peer.preshared_key}\n")
    
    return config

def generate_server_config_block(peers: List[Peer]) -> str:
    """
    Generate the [Peer] blocks for the server configuration file.
    The [Interface] block for the server is usually managed separately or static.
    This function generates the dynamic part.
    """
    config_blocks = []
    for peer in peers:
        if not peer.enabled:
            continue
            
        block = f"""
# Peer: {peer.name}
[Peer]
PublicKey = {peer.public_key}
AllowedIPs = {peer.allowed_ips}
"""
        if peer.preshared_key:
            block += f"PresharedKey = {peer.preshared_key}\n"
        
        config_blocks.append(block)
    
    return "\n".join(config_blocks)

def write_server_config(peers: List[Peer], output_path: str = "/etc/wireguard/wg0.conf"):
    """
    Writes the full server configuration to disk.
    WARNING: This requires the server's [Interface] part to be known or preserved.
    For MVP, we might append to a template or rewrite the whole file if we manage the Interface too.
    
    For now, let's assume we rewrite the whole file and take the Interface config from settings.
    """
    
    # Placeholder for server interface config
    server_interface = f"""[Interface]
Address = 10.0.0.1/24
ListenPort = 51820
PrivateKey = {SERVER_PRIVATE_KEY}
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE
"""

    peer_blocks = generate_server_config_block(peers)
    
    full_config = server_interface + "\n" + peer_blocks
    
    # In production config generation, we'd write this to a temp file first then move it.
    # For now, just return the string or write to a dummy path in dev.
    
    # If output_path exists, read the [Interface] section from it to preserve keys/port
    # This is a simple parser, might be better to uses configparser but wg config is simple enough
    
    import os
    if os.path.exists(output_path):
        with open(output_path, "r") as f:
            content = f.read()
            # Extract Interface block
            if "[Interface]" in content:
                # Find end of Interface block (start of next block or end of file)
                # This is a bit hacky, but sufficient for now.
                # Better: assume [Interface] is at the top.
                parts = content.split("[Peer]")
                server_interface = parts[0].strip()
    
    peer_blocks = generate_server_config_block(peers)
    
    full_config = server_interface + "\n\n" + peer_blocks
    
    # Write to file
    with open(output_path, "w") as f:
        f.write(full_config)
        
    return full_config
