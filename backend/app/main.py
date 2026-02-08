from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import peers, status, settings
from app.db.session import engine, Base

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="WireGuard Manager API", version="1.0.0")

# CORS Configuration
origins = [
    "http://localhost:3000",
    "http://localhost:8000",
    "*", # For development convenience
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(peers.router, prefix="/api/v1/peers", tags=["peers"])
app.include_router(settings.router, prefix="/api/v1/settings", tags=["settings"])
app.include_router(status.router, prefix="/api/v1/status", tags=["status"])

@app.on_event("startup")
async def startup_event():
    """
    On startup, ensure a valid WireGuard configuration exists.
    If not, generate one with new keys.
    """
    import os
    from app.core import config, crypto
    
    # Default path inside container (or local dev)
    conf_path = "/etc/wireguard/wg_confs/wg0.conf"
    
    # Check if file exists and is non-empty
    if not os.path.exists(conf_path) or os.path.getsize(conf_path) == 0:
        print(f"[{conf_path}] not found or empty. Generating default config...")
        
        # Generate new keys for the server
        try:
            private_key = crypto.generate_private_key()
            # Generate public key (not needed for config file implicitly but good to have)
            # public_key = crypto.generate_public_key(private_key)
        except Exception as e:
            print(f"Failed to generate keys via crypto module: {e}")
            # Fallback or fail? If we are in docker backend and wg container is down/looping,
            # we might use the pure python fallback or just fail?
            # Actually, crypto.run_command tries docker exec. If wg container is restarting, it might fail.
            # But we need to bootstrap!
            # Using 'wg' locally? If not installed, we have a chicken/egg problem.
            # Backend container doesn't have 'wg' installed?
            # Dockerfile.backend DOES install wireguard-tools! 
            # "RUN apt-get update && apt-get install -y wireguard-tools ..."
            # So we CAN generate keys locally in backend container!
            # sys_exec.run_command tries local first. So it should work!
            return

        # Create a default configuration
        server_interface = f"""[Interface]
Address = 10.13.13.1/24
ListenPort = 51820
PrivateKey = {private_key}
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE
"""
        # Ensure directory exists
        os.makedirs(os.path.dirname(conf_path), exist_ok=True)
        
        with open(conf_path, "w") as f:
            f.write(server_interface)
        
        print(f"Created default config at {conf_path}")


@app.get("/")
async def root():
    return {"message": "WireGuard Manager API is running"}
