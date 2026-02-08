from app.schemas.peer import Peer
from typing import List

# TODO: Move these to settings
import os

# TODO: Move these to settings
SERVER_PRIVATE_KEY = "SERVER_PRIVATE_KEY_PLACEHOLDER" # Should be loaded from env or db
SERVER_PUBLIC_KEY = "SERVER_PUBLIC_KEY_PLACEHOLDER"
SERVER_ENDPOINT = os.getenv("SERVER_ENDPOINT", "localhost:51820")
SERVER_ALLOWED_IPS = os.getenv("SERVER_ALLOWED_IPS", "0.0.0.0/0, ::/0")

def get_server_public_key(conf_path: str = "/etc/wireguard/wg_confs/wg0.conf") -> str:
    """
    Attempts to retrieve the server's public key.
    1. Checks if SERVER_PUBLIC_KEY is set (and not placeholder)
    2. Reads PrivateKey from wg0.conf and derives PublicKey
    """
    global SERVER_PUBLIC_KEY
    if SERVER_PUBLIC_KEY and "PLACEHOLDER" not in SERVER_PUBLIC_KEY:
        return SERVER_PUBLIC_KEY
        
    if os.path.exists(conf_path):
        try:
            with open(conf_path, "r") as f:
                content = f.read()
                # Simple parsing for PrivateKey
                for line in content.splitlines():
                    line = line.strip()
                    if line.startswith("PrivateKey"):
                        parts = line.split("=")
                        if len(parts) >= 2:
                            # Split by # to remove inline comments
                            value_part = parts[1].split("#")[0]
                            private_key = value_part.strip()
                            
                            # Validate 44 chars ending in = for standard WG key
                            if len(private_key) == 44 and private_key.endswith("="):
                                from app.core import crypto
                                return crypto.generate_public_key(private_key)
                            elif len(private_key) == 43:
                                # Fix missing padding if present
                                private_key += "="
                                from app.core import crypto
                                return crypto.generate_public_key(private_key)
        except Exception as e:
            print(f"Error reading server config: {e}")
            
    return "SERVER_PUBLIC_KEY_NOT_FOUND"

def generate_peer_config(peer: Peer, settings = None) -> str:
    """
    Generate the configuration file content for a peer (client).
    """
    server_pub_key = get_server_public_key()
    
    # Defaults if settings not provided
    endpoint = settings.endpoint_address if settings else SERVER_ENDPOINT
    dns = settings.dns if settings else "1.1.1.1"
    allowed_ips = settings.default_allowed_ips if settings else SERVER_ALLOWED_IPS
    persistent_keepalive = settings.persistent_keepalive if settings else 25

    config = f"""[Interface]
PrivateKey = {peer.private_key}
Address = {peer.allowed_ips}
DNS = {dns}

[Peer]
PublicKey = {server_pub_key}
Endpoint = {endpoint}
AllowedIPs = {allowed_ips}
PersistentKeepalive = {persistent_keepalive}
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

def write_server_config(peers: List[Peer], output_path: str = "/etc/wireguard/wg_confs/wg0.conf"):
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
