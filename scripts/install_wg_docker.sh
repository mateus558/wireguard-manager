#!/bin/bash
set -e

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "Please run as root"
  exit 1
fi

echo "Updating package lists..."
apt-get update

echo "Installing WireGuard..."
apt-get install -y wireguard wireguard-tools

echo "Checking for Docker..."
if ! command -v docker &> /dev/null; then
    echo "Docker not found. Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    echo "Docker installed successfully."
else
    echo "Docker is already installed."
fi

echo "Checking for Docker Compose..."
if ! docker compose version &> /dev/null; then
    echo "Docker Compose plugin not found. Installing..."
    apt-get install -y docker-compose-plugin
fi

echo "Setup complete! You can now run 'docker compose -f docker/docker-compose.yml up -d' to start the manager."
