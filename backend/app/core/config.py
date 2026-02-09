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
    
    # Priority: Peer override > Settings default > Environment default
    if hasattr(peer, 'client_allowed_ips') and peer.client_allowed_ips:
        allowed_ips = peer.client_allowed_ips
    else:
        allowed_ips = settings.default_allowed_ips if settings else SERVER_ALLOWED_IPS
        
    persistent_keepalive = settings.persistent_keepalive if settings else 25

    dns_line = f"DNS = {dns}\n" if dns else ""

    config = f"""[Interface]
PrivateKey = {peer.private_key}
Address = {peer.allowed_ips}
{dns_line}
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

def write_server_config(peers: List[Peer], settings = None, output_path: str = "/etc/wireguard/wg_confs/wg0.conf"):
    """
    Writes the full server configuration to disk.
    """
    
    # 1. Prepare default Interface block from settings
    if settings:
        interface_address = settings.server_interface_address
        listen_port = settings.listen_port
        external_interface = settings.external_interface
    else:
        interface_address = "10.0.0.1/24"
        listen_port = 51820
        external_interface = "eth0"

    server_interface = f"""[Interface]
Address = {interface_address}
ListenPort = {listen_port}
PrivateKey = {SERVER_PRIVATE_KEY}
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o {external_interface} -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o {external_interface} -j MASQUERADE
"""

    # 2. Try to preserve the existing PrivateKey if file exists
    if os.path.exists(output_path):
        with open(output_path, "r") as f:
            content = f.read()
            # Extract existing Interface block to preserve keys/port if no manual override
            if "[Interface]" in content:
                parts = content.split("[Peer]")
                existing_interface = parts[0].strip()
                
                # If we have settings, we might want to update Address/Port but KEEP PrivateKey
                # Simple way: use settings values but keep PrivateKey from existing_interface
                for line in existing_interface.splitlines():
                    if "PrivateKey" in line:
                        server_interface = server_interface.replace(f"PrivateKey = {SERVER_PRIVATE_KEY}", line.strip())
                        break

    # 3. Generate peer blocks
    peer_blocks = generate_server_config_block(peers)
    
    full_config = server_interface + "\n\n" + peer_blocks
    
    # 4. Write to file
    with open(output_path, "w") as f:
        f.write(full_config)
        
    return full_config
