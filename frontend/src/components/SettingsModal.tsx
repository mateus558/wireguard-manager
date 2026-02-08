"use client";

import { useEffect, useState } from 'react';
import api, { endpoints, Settings } from '../lib/api';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const [settings, setSettings] = useState<Settings | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchSettings();
        }
    }, [isOpen]);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const res = await api.get(endpoints.settings);
            setSettings(res.data);
        } catch (error) {
            console.error("Failed to fetch settings", error);
            toast.error("Failed to fetch settings");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!settings) return;
        setSaving(true);
        try {
            await api.put(endpoints.settings, settings);
            toast.success("Settings saved successfully");
            onClose();
        } catch (error) {
            console.error("Failed to save settings", error);
            toast.error("Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Server Settings</DialogTitle>
                    <DialogDescription>
                        Configure your WireGuard server connection details.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="py-8 text-center text-muted-foreground">Loading settings...</div>
                ) : settings ? (
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="endpoint">Endpoint Address</Label>
                            <Input
                                id="endpoint"
                                value={settings.endpoint_address}
                                onChange={(e) => setSettings({ ...settings, endpoint_address: e.target.value })}
                                placeholder="vpn.example.com:51820"
                            />
                            <p className="text-[0.8rem] text-muted-foreground">
                                The public IP or hostname and port clients will connect to.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="interface_ip">Server Internal IP</Label>
                                <Input
                                    id="interface_ip"
                                    value={settings.server_interface_address}
                                    onChange={(e) => setSettings({ ...settings, server_interface_address: e.target.value })}
                                    placeholder="10.0.0.1/24"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="port">Listen Port</Label>
                                <Input
                                    id="port"
                                    type="number"
                                    value={settings.listen_port}
                                    onChange={(e) => setSettings({ ...settings, listen_port: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="dns">DNS Servers</Label>
                            <Input
                                id="dns"
                                value={settings.dns}
                                onChange={(e) => setSettings({ ...settings, dns: e.target.value })}
                                placeholder="1.1.1.1"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="mtu">MTU</Label>
                                <Input
                                    id="mtu"
                                    type="number"
                                    value={settings.mtu}
                                    onChange={(e) => setSettings({ ...settings, mtu: parseInt(e.target.value) })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="keepalive">Keepalive (seconds)</Label>
                                <Input
                                    id="keepalive"
                                    type="number"
                                    value={settings.persistent_keepalive}
                                    onChange={(e) => setSettings({ ...settings, persistent_keepalive: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="allowed_ips">Default Allowed IPs</Label>
                            <Input
                                id="allowed_ips"
                                value={settings.default_allowed_ips}
                                onChange={(e) => setSettings({ ...settings, default_allowed_ips: e.target.value })}
                                placeholder="0.0.0.0/0, ::/0"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="py-8 text-center text-destructive">Failed to load settings</div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={saving || !settings}>
                        {saving ? "Saving..." : "Save Changes"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
