"use client";

import { PeerTable } from "@/components/PeerTable";
import { PeerModal } from "@/components/PeerModal";
import SettingsModal from "@/components/SettingsModal";
import { Activity, Settings as SettingsIcon, Users, Wifi } from "lucide-react";
import { useState } from "react";
import useSWR from "swr";
import { endpoints, fetcher } from "@/lib/api";
import { Peer } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { ModeToggle } from "@/components/mode-toggle";

export default function Home() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const { data: peers } = useSWR<Peer[]>(endpoints.peers.list, fetcher);
  const { data: status } = useSWR<{ status: string }>(endpoints.status, fetcher);

  const totalPeers = peers?.length || 0;
  const activePeers = peers?.filter(p => p.enabled).length || 0;
  const systemStatus = status?.status === "running" ? "Online" : "Offline"; // Assuming status endpoint returns { status: 'running' } or similar.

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
          <ModeToggle />
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsSettingsOpen(true)}
            title="Server Settings"
          >
            <SettingsIcon size={20} className="text-zinc-600 dark:text-zinc-400" />
          </Button>
          <PeerModal />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Peers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPeers}</div>
            <p className="text-xs text-muted-foreground">
              Configured clients
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Peers</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePeers}</div>
            <p className="text-xs text-muted-foreground">
              Enabled connections
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Wifi className={`h-4 w-4 ${systemStatus === "Online" ? "text-green-500" : "text-red-500"}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus}</div>
            <p className="text-xs text-muted-foreground">
              WireGuard service
            </p>
          </CardContent>
        </Card>
      </div>

      <PeerTable />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
