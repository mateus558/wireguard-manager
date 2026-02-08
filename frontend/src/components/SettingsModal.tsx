"use client";

import { useEffect, useState } from 'react';
import api, { endpoints, Settings } from '../lib/api';
import { X } from 'lucide-react';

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
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!settings) return;
        setSaving(true);
        try {
            await api.put(endpoints.settings, settings);
            onClose();
        } catch (error) {
            console.error("Failed to save settings", error);
            alert("Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-xl">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                        Server Settings
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-8 text-zinc-400">Loading settings...</div>
                ) : settings ? (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                Endpoint Address
                            </label>
                            <input
                                type="text"
                                value={settings.endpoint_address}
                                onChange={(e) => setSettings({ ...settings, endpoint_address: e.target.value })}
                                className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                placeholder="vpn.example.com:51820"
                            />
                            <p className="text-xs text-zinc-500 mt-1">
                                The public IP or hostname and port clients will connect to.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                    Server Internal IP
                                </label>
                                <input
                                    type="text"
                                    value={settings.server_interface_address}
                                    onChange={(e) => setSettings({ ...settings, server_interface_address: e.target.value })}
                                    className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    placeholder="10.0.0.1/24"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                    Listen Port
                                </label>
                                <input
                                    type="number"
                                    value={settings.listen_port}
                                    onChange={(e) => setSettings({ ...settings, listen_port: parseInt(e.target.value) })}
                                    className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                DNS Servers
                            </label>
                            <input
                                type="text"
                                value={settings.dns}
                                onChange={(e) => setSettings({ ...settings, dns: e.target.value })}
                                className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                placeholder="1.1.1.1"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                    MTU
                                </label>
                                <input
                                    type="number"
                                    value={settings.mtu}
                                    onChange={(e) => setSettings({ ...settings, mtu: parseInt(e.target.value) })}
                                    className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                    Keepalive (seconds)
                                </label>
                                <input
                                    type="number"
                                    value={settings.persistent_keepalive}
                                    onChange={(e) => setSettings({ ...settings, persistent_keepalive: parseInt(e.target.value) })}
                                    className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wider">
                                Default Allowed IPs
                            </label>
                            <input
                                type="text"
                                value={settings.default_allowed_ips}
                                onChange={(e) => setSettings({ ...settings, default_allowed_ips: e.target.value })}
                                className="w-full bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                placeholder="0.0.0.0/0, ::/0"
                            />
                        </div>

                        <div className="pt-4 flex justify-end gap-3">
                            <button
                                onClick={onClose}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save Settings'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 text-red-400">Failed to load settings</div>
                )}
            </div>
        </div>
    );
}
