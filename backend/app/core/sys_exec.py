import subprocess
import os
import docker
import shutil

class SystemError(Exception):
    pass

WG_CONTAINER_NAME = os.getenv("WG_CONTAINER_NAME", "wg-manager-vpn")

def get_docker_client():
    try:
        return docker.from_env()
    except Exception as e:
        raise SystemError(f"Failed to connect to Docker: {str(e)}")

def run_command(cmd: list) -> str:
    """
    Run a command locally if available, otherwise try inside the WireGuard container.
    Returns stdout string.
    """
    # Try local first
    executable = cmd[0]
    if shutil.which(executable):
        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                check=True
            )
            return result.stdout.strip()
        except subprocess.CalledProcessError as e:
             raise SystemError(f"Command failed locally: {e.stderr}")

    # Fallback to Docker
    client = get_docker_client()
    try:
        container = client.containers.get(WG_CONTAINER_NAME)
        # cmd is a list, exec_run takes string or list. List is safer for args.
        exec_result = container.exec_run(cmd)
        
        if exec_result.exit_code != 0:
            raise SystemError(f"Command failed in Docker: {exec_result.output.decode()}")
            
        return exec_result.output.decode().strip()
    except docker.errors.NotFound:
         raise SystemError(f"Executable '{executable}' not found locally and Container '{WG_CONTAINER_NAME}' not found.")
    except Exception as e:
        raise SystemError(f"Execution failed: {str(e)}")

def check_wg_installed():
    # When using Docker, we assume the container has it.
    # We might check if we can connect to Docker.
    get_docker_client()

def run_wg_syncconf(conf_path: str):
    """
    Apply the configuration to the WireGuard interface inside the container.
    """
    client = get_docker_client()
    try:
        container = client.containers.get(WG_CONTAINER_NAME)
        # linuxserver/wireguard uses /config/wg0.conf
        # We assume the conf_path passed here corresponds to what's inside the container
        # But wait, conf_path is local to backend (/etc/wireguard/wg0.conf).
        # Inside wireguard container, it is /config/wg0.conf.
        # So we should hardcode the internal path or map it.
        
        # Strip wg-quick specific options (Address, DNS, etc.) before syncing
        # wg syncconf only accepts native WireGuard keys.
        sync_cmd = "grep -vE 'Address|DNS|PostUp|PostDown|MTU|Table|SaveConfig' /config/wg_confs/wg0.conf | wg syncconf wg0 /dev/stdin"
        exec_result = container.exec_run(["sh", "-c", sync_cmd])
        
        if exec_result.exit_code != 0:
            raise SystemError(f"Failed to sync configuration: {exec_result.output.decode()}")
            
        return True
    except docker.errors.NotFound:
         raise SystemError(f"WireGuard container '{WG_CONTAINER_NAME}' not found.")
    except Exception as e:
        raise SystemError(f"Docker error: {str(e)}")

def get_wg_status():
    """
    Get the status of WireGuard interface from the container.
    """
    client = get_docker_client()
    try:
        container = client.containers.get(WG_CONTAINER_NAME)
        exec_result = container.exec_run("wg show wg0 dump")
        
        if exec_result.exit_code != 0:
             raise SystemError(f"Failed to get status: {exec_result.output.decode()}")
             
        return exec_result.output.decode()
    except Exception as e:
        raise SystemError(f"Docker error: {str(e)}")

def get_wireguard_stats() -> dict:
    """
    Execute 'wg show wg0 dump' and parse into a dict keyed by public_key.
    Returns:
        {
            "public_key": {
                "preshared_key": str,
                "endpoint": str,
                "allowed_ips": str,
                "latest_handshake": int,
                "transfer_rx": int,
                "transfer_tx": int,
                "persistent_keepalive": str
            },
            ...
        }
    """
    client = get_docker_client()
    try:
        container = client.containers.get(WG_CONTAINER_NAME)
        # wg show <interface> dump
        # Output format:
        # public-key \t preshared-key \t endpoint \t allowed-ips \t latest-handshake \t transfer-rx \t transfer-tx \t persistent-keepalive
        exec_result = container.exec_run("wg show wg0 dump")
        
        if exec_result.exit_code != 0:
             # It's possible wg0 is not up yet, returning empty dict is safer than crashing
             print(f"Warning: Failed to get stats: {exec_result.output.decode()}")
             return {}
             
        output = exec_result.output.decode().strip()
        stats = {}
        
        for line in output.split('\n'):
            parts = line.split('\t')
            if len(parts) < 8:
                continue
                
            public_key = parts[0]
            stats[public_key] = {
                "preshared_key": parts[1],
                "endpoint": parts[2],
                "allowed_ips": parts[3],
                "latest_handshake": int(parts[4]),
                "transfer_rx": int(parts[5]),
                "transfer_tx": int(parts[6]),
                "persistent_keepalive": parts[7]
            }
            
        return stats
    except Exception as e:
        print(f"Error getting WireGuard stats: {e}")
        return {}
