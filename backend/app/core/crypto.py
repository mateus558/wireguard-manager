from app.core import sys_exec

class CryptoError(Exception):
    pass

def generate_private_key() -> str:
    """Generate a WireGuard private key."""
    try:
        return sys_exec.run_command(["wg", "genkey"])
    except sys_exec.SystemError as e:
        raise CryptoError(f"Failed to generate private key: {e}")

def generate_public_key(private_key: str) -> str:
    """Generate a WireGuard public key from a private key."""
    try:
        # wf pubkey reads from stdin.
        # Docker exec doesn't easily support stdin.
        # We use shell piping.
        cmd = ["sh", "-c", f"echo '{private_key}' | wg pubkey"]
        return sys_exec.run_command(cmd)
    except sys_exec.SystemError as e:
        raise CryptoError(f"Failed to generate public key: {e}")

def generate_preshared_key() -> str:
    """Generate a WireGuard preshared key."""
    try:
        return sys_exec.run_command(["wg", "genpsk"])
    except sys_exec.SystemError as e:
        raise CryptoError(f"Failed to generate preshared key: {e}")
