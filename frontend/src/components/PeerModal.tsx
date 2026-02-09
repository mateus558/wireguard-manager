"use client";

import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Peer } from "@/types";
import api, { endpoints, fetcher, Settings } from "@/lib/api";
import { getNextAvailableIP } from "@/lib/ip"; // Import the new function
import { toast } from "sonner";

interface PeerModalProps {
    initialData?: Peer;
    trigger?: React.ReactNode;
    onSuccess?: () => void;
}

export function PeerModal({ initialData, trigger, onSuccess }: PeerModalProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const { mutate } = useSWRConfig();
    const { data: peers } = useSWR<Peer[]>(endpoints.peers.list, fetcher);
    const { data: settings } = useSWR<Settings>(endpoints.settings, fetcher);

    const [formData, setFormData] = useState<{
        name: string;
        allowed_ips: string;
        client_allowed_ips: string;
        enabled: boolean;
    }>({
        name: initialData?.name || "",
        allowed_ips: initialData?.allowed_ips || "",
        client_allowed_ips: initialData?.client_allowed_ips || "",
        enabled: initialData?.enabled ?? true,
    });

    useEffect(() => {
        if (open && !initialData && peers) {
            // Extract subnet from settings if available (e.g., "10.25.50.1/24" -> "10.25.50")
            let defaultSubnet = "10.0.0";
            if (settings?.server_interface_address) {
                const match = settings.server_interface_address.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d+/);
                if (match && match[1]) {
                    defaultSubnet = match[1];
                }
            }

            // Use the utility to get the next IP
            const nextIp = getNextAvailableIP(peers, defaultSubnet);

            setFormData(prev => ({
                ...prev,
                allowed_ips: nextIp
            }));
        } else if (open && initialData) {
            setFormData({
                name: initialData.name,
                allowed_ips: initialData.allowed_ips,
                client_allowed_ips: initialData.client_allowed_ips || "",
                enabled: initialData.enabled,
            });
        }
    }, [open, initialData, peers, settings]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (initialData) {
                await api.put(endpoints.peers.update(initialData.id), formData);
                toast.success("Peer updated successfully");
            } else {
                await api.post(endpoints.peers.create, formData);
                toast.success("Peer added successfully");
            }
            mutate(endpoints.peers.list);
            setOpen(false);
            onSuccess?.();
            // Reset form for next time (though useEffect handles it mostly)
            if (!initialData) {
                setFormData(prev => ({ ...prev, name: "" }));
            }
        } catch (error) {
            console.error(error);
            toast.error(initialData ? "Failed to update peer" : "Failed to add peer");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || <Button>Add Peer</Button>}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>{initialData ? "Edit Peer" : "Add Peer"}</DialogTitle>
                        <DialogDescription>
                            Create a new WireGuard peer configuration.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="ipv4" className="text-right">
                                Tunnel IP
                            </Label>
                            <Input
                                id="ipv4"
                                value={formData.allowed_ips}
                                onChange={(e) =>
                                    setFormData({ ...formData, allowed_ips: e.target.value })
                                }
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="client_routing" className="text-right">
                                Allowed IPs
                            </Label>
                            <div className="col-span-3 space-y-1">
                                <Input
                                    id="client_routing"
                                    value={formData.client_allowed_ips}
                                    onChange={(e) =>
                                        setFormData({ ...formData, client_allowed_ips: e.target.value })
                                    }
                                    placeholder="Leave empty for defaults"
                                />
                                <p className="text-[0.7rem] text-muted-foreground">
                                    Which IP ranges this client will route through the VPN tunnel.
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="enabled" className="text-right">
                                Enabled
                            </Label>
                            <Switch
                                id="enabled"
                                checked={formData.enabled}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, enabled: checked })
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Saving..." : "Save changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
