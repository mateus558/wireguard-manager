"use client";

import { PeerTable } from "@/components/PeerTable";
import { PeerModal } from "@/components/PeerModal";
import SettingsModal from "@/components/SettingsModal";
import { Settings as SettingsIcon } from "lucide-react";
import { useState } from "react";

export default function Home() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">WireGuard Manager</h1>
          <p className="text-muted-foreground">
            Manage your WireGuard peers and configurations.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors"
            title="Server Settings"
          >
            <SettingsIcon size={20} className="text-zinc-400" />
          </button>
          <PeerModal />
        </div>
      </div>

      <PeerTable />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
