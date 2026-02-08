# WireGuard Manager

A simple, containerized web interface for managing WireGuard VPN peers.

## Features

- **Dashboard**: Visual management of peers with status indicators.
- **QR Codes**: Easy mobile configuration scanning.
- **Download Config**: Export peer configurations as `.conf` files.
- **Dockerized**: Fully containerized setup including the WireGuard kernel module interface (via `linuxserver/wireguard`).
- **REST API**: Backend API built with FastAPI.

## Quick Start

### Prerequisites

- Linux host (required for WireGuard kernel module)
- Docker & Docker Compose
- `sudo` privileges

### Installation

1.  **Clone the repository** (if you haven't already).

2.  **Run the setup script**:
    This script installs WireGuard tools and Docker on your host if missing.
    ```bash
    sudo ./scripts/install_wg_docker.sh
    ```

3.  **Start the containers**:
    ```bash
    cd docker
    docker compose up -d --build
    ```

4.  **Access the Dashboard**:
    Open your browser to [http://localhost:3000](http://localhost:3000).

## Development

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy. Located in `backend/`.
- **Frontend**: Next.js 14, Tailwind CSS, shadcn/ui. Located in `frontend/`.

For detailed development instructions, see [walkthrough.md](walkthrough.md).

## License

MIT
