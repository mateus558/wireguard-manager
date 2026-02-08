import subprocess
import os
import docker

class SystemError(Exception):
    pass

WG_CONTAINER_NAME = os.getenv("WG_CONTAINER_NAME", "wg-manager-vpn")

def get_docker_client():
    try:
        return docker.from_env()
    except Exception as e:
        raise SystemError(f"Failed to connect to Docker: {str(e)}")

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
        
        # We can just run syncconf on existing wg0 interface
        exec_result = container.exec_run("wg syncconf wg0 /config/wg0.conf")
        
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
