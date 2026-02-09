export interface Peer {
    id: number;
    name: string;
    public_key: string;
    allowed_ips: string;
    client_allowed_ips?: string;
    endpoint?: string;
    enabled: boolean;
    created_at: string;
    updated_at?: string;
    preshared_key?: string;
    private_key?: string; // Only available on creation usually, or specific detail view
    latest_handshake?: number;
    transfer_rx?: number;
    transfer_tx?: number;
    active_endpoint?: string;
}

export interface PeerCreate {
    name: string;
    allowed_ips: string;
    client_allowed_ips?: string;
    endpoint?: string;
    enabled?: boolean;
}
