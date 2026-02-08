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
import api, { endpoints, fetcher } from "@/lib/api";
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

    const [formData, setFormData] = useState({
        name: initialData?.name || "",
        allowed_ips: initialData?.allowed_ips || "",
        enabled: initialData?.enabled ?? true,
    });

    useEffect(() => {
        if (open && !initialData && peers) {
            // Smart IP Suggestion logic
            const usedIps = peers.map(p => {
                const match = p.allowed_ips.match(/10\.0\.0\.(\d+)\/32/);
                return match ? parseInt(match[1]) : 0;
            });

            // Start checking from 2 (1 is usually server)
            const maxIp = Math.max(1, ...usedIps);
            const nextIp = maxIp + 1;

            setFormData(prev => ({
                ...prev,
                allowed_ips: `10.0.0.${nextIp}/32`
            }));
        } else if (open && initialData) {
            setFormData({
                name: initialData.name,
                allowed_ips: initialData.allowed_ips,
                enabled: initialData.enabled,
            });
        }
    }, [open, initialData, peers]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (initialData) {
                // Edit logic (TODO)
                console.log("Edit not implemented yet");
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
            toast.error("Failed to add peer");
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
                                Allowed IPs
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
