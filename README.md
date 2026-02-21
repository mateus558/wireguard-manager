# WireGuard Manager

WireGuard Manager is a modern, high-performance web interface and REST API designed to simplify the orchestration and monitoring of WireGuard VPN peers. Built with a focus on ease of use and real-time visibility, it allows administrators to manage robust road-warrior setups and site-to-site VPN configurations—connecting entire remote networks through a clean, responsive dashboard while leveraging the stability of the linuxserver/wireguard container.

![WireGuard Manager Dashboard](resources/screen.png)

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

# System Architecture

The application is built on a microservices architecture orchestrated with Docker Compose:

```mermaid
graph TD
    User((User Browser)) -->|Port 3000| FE[Frontend: Next.js]
    FE -->|API Proxy| BE[Backend: FastAPI]
    BE -->|SQLAlchemy| DB[(SQLite DB)]
    
    subgraph "Docker Network"
    BE
    DB
    FE
    end

    BE -->|Docker Exec / Socket| WG[WireGuard Container]
    
    subgraph "VPN Environment"
    WG -->|Interface wg0| Kernel[Host Kernel Module]
    WG -->|Mapped Configs| Vol[Shared Volumes]
    end
```

# Component Breakdown

## Frontend

A React-based UI that handles state management and calculates live transfer speeds.

## Backend

Manages peer data and server settings. It handles the "heavy lifting" of key generation and configuration syncing.

## WireGuard Container

We utilize the `linuxserver/wireguard` image. The backend interacts with this container using `wg syncconf` to apply changes without restarting the VPN service.

## Docker Socket

The backend requires access to `/var/run/docker.sock` to check the VPN status and execute commands inside the peer container.

## License

MIT
