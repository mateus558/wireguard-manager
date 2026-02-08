"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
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
import api, { endpoints } from "@/lib/api";

interface PeerModalProps {
    initialData?: Peer;
    trigger?: React.ReactNode;
    onSuccess?: () => void;
}

export function PeerModal({ initialData, trigger, onSuccess }: PeerModalProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const { mutate } = useSWRConfig();

    const [formData, setFormData] = useState({
        name: initialData?.name || "",
        allowed_ips: initialData?.allowed_ips || "10.0.0.2/32",
        enabled: initialData?.enabled ?? true,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (initialData) {
                // Edit logic (TODO)
            } else {
                await api.post(endpoints.peers.create, formData);
            }
            mutate(endpoints.peers.list);
            setOpen(false);
            onSuccess?.();
        } catch (error) {
            console.error(error);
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
