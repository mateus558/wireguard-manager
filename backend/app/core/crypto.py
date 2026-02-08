import subprocess

class CryptoError(Exception):
    pass

def generate_private_key() -> str:
    """Generate a WireGuard private key."""
    try:
        result = subprocess.run(
            ["wg", "genkey"],
            capture_output=True,
            text=True,
            check=True
        )
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        raise CryptoError(f"Failed to generate private key: {e.stderr}")
    except FileNotFoundError:
        raise CryptoError("WireGuard tools (wg) not found. Please install wireguard-tools.")

def generate_public_key(private_key: str) -> str:
    """Generate a WireGuard public key from a private key."""
    try:
        result = subprocess.run(
            ["wg", "pubkey"],
            input=private_key,
            capture_output=True,
            text=True,
            check=True
        )
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        raise CryptoError(f"Failed to generate public key: {e.stderr}")
    except FileNotFoundError:
        raise CryptoError("WireGuard tools (wg) not found. Please install wireguard-tools.")

def generate_preshared_key() -> str:
    """Generate a WireGuard preshared key."""
    try:
        result = subprocess.run(
            ["wg", "genpsk"],
            capture_output=True,
            text=True,
            check=True
        )
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        raise CryptoError(f"Failed to generate preshared key: {e.stderr}")
    except FileNotFoundError:
        raise CryptoError("WireGuard tools (wg) not found. Please install wireguard-tools.")
