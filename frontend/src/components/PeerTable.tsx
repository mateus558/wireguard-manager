"use client";

import { useSWRConfig } from "swr";
import useSWR from "swr";
import { endpoints, fetcher } from "@/lib/api";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Peer } from "@/types";
import { QRCodeView } from "./QRCodeView";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { VisuallyHidden } from "./ui/visually-hidden";
import { Copy, Pencil, QrCode, Search, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import { PeerModal } from "./PeerModal";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatBytes, formatHandshake } from "@/lib/utils";
import { ArrowDown, ArrowUp } from "lucide-react";

export function PeerTable() {
    const { data: peers, error, isLoading } = useSWR<Peer[]>(endpoints.peers.list, fetcher, {
        refreshInterval: 5000,
    });
    const { mutate } = useSWRConfig();
    const [searchQuery, setSearchQuery] = useState("");

    // Track calculated speeds (bytes per second)
    const [speeds, setSpeeds] = useState<Record<number, { tx: number, rx: number }>>({});
    // Store previous fetch data and timestamp to calculate delta
    const prevDataRef = useRef<{ peers: Peer[], timestamp: number } | null>(null);

    useEffect(() => {
        if (!peers) return;
        const now = Date.now();

        if (prevDataRef.current) {
            const { peers: prevPeers, timestamp: prevTime } = prevDataRef.current;
            const timeDiff = (now - prevTime) / 1000; // time elapsed in seconds

            if (timeDiff > 0) {
                const newSpeeds: Record<number, { tx: number, rx: number }> = {};
                peers.forEach(peer => {
                    const prevPeer = prevPeers.find(p => p.id === peer.id);
                    if (prevPeer) {
                        // Math.max prevents negative speeds if the wg interface resets
                        const txDiff = Math.max(0, (peer.transfer_tx || 0) - (prevPeer.transfer_tx || 0));
                        const rxDiff = Math.max(0, (peer.transfer_rx || 0) - (prevPeer.transfer_rx || 0));
                        newSpeeds[peer.id] = {
                            tx: txDiff / timeDiff,
                            rx: rxDiff / timeDiff
                        };
                    }
                });
                setSpeeds(newSpeeds);
            }
        }

        // Store current data for the next polling cycle
        prevDataRef.current = { peers, timestamp: now };
    }, [peers]);

    if (isLoading) return <div className="text-center py-4">Loading peers...</div>;
    if (error) return <div className="text-center py-4 text-destructive">Error loading peers</div>;

    const filteredPeers = peers?.filter(peer =>
        peer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        peer.public_key.includes(searchQuery) ||
        peer.allowed_ips.includes(searchQuery)
    );

    const handleDelete = async (id: number) => {
        try {
            await api.delete(endpoints.peers.delete(id));
            toast.success("Peer deleted successfully");
            mutate(endpoints.peers.list);
        } catch (err) {
            console.error("Failed to delete peer", err);
            toast.error("Failed to delete peer");
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Public key copied to clipboard");
    };

    return (
        <TooltipProvider>
            <div className="space-y-4">
                <div className="flex items-center gap-2 max-w-sm">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search peers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-8"
                    />
                </div>

                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Status</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Public Key</TableHead>
                                <TableHead>Tunnel IP</TableHead>
                                <TableHead>Last Seen</TableHead>
                                <TableHead>Transfer</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredPeers?.map((peer: Peer) => (
                                <TableRow key={peer.id}>
                                    <TableCell>
                                        <Badge
                                            variant={peer.enabled ? "default" : "secondary"}
                                            className="flex w-fit items-center gap-2"
                                        >
                                            {peer.enabled && (
                                                <span className="relative flex h-2 w-2">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                                </span>
                                            )}
                                            {!peer.enabled && (
                                                <span className="flex h-2 w-2 rounded-full bg-zinc-500" />
                                            )}
                                            {peer.enabled ? "Active" : "Disabled"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-medium">{peer.name}</TableCell>
                                    <TableCell className="font-mono text-xs">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate max-w-[100px]" title={peer.public_key}>
                                                {peer.public_key.substring(0, 10)}...
                                            </span>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-6 w-6"
                                                        onClick={() => copyToClipboard(peer.public_key)}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Copy Public Key</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </div>
                                    </TableCell>
                                    <TableCell>{peer.allowed_ips}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-sm">
                                            {peer.latest_handshake && peer.latest_handshake > 0 ? (
                                                <>
                                                    {/* eslint-disable-next-line react-hooks/purity */}
                                                    <span className={`h-2 w-2 rounded-full ${Math.floor(Date.now() / 1000) - peer.latest_handshake < 180
                                                        ? "bg-green-500"
                                                        : "bg-zinc-400"
                                                        }`} />
                                                    <span className="text-muted-foreground">{formatHandshake(peer.latest_handshake)}</span>
                                                </>
                                            ) : (
                                                <span className="text-muted-foreground">Never</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-2 text-xs">
                                            {/* Current Speed */}
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-semibold uppercase text-muted-foreground mb-0.5">Speed</span>
                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center gap-1 text-sky-500" title="Current Download Speed">
                                                        <ArrowDown className="h-3 w-3" />
                                                        <span>{speeds[peer.id] ? `${formatBytes(speeds[peer.id].tx)}/s` : '0 B/s'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1 text-emerald-500" title="Current Upload Speed">
                                                        <ArrowUp className="h-3 w-3" />
                                                        <span>{speeds[peer.id] ? `${formatBytes(speeds[peer.id].rx)}/s` : '0 B/s'}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Cumulative Total */}
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-semibold uppercase text-muted-foreground mb-0.5">Total</span>
                                                <div className="flex items-center gap-3 text-muted-foreground">
                                                    <div className="flex items-center gap-1" title="Total Downloaded by peer">
                                                        <ArrowDown className="h-3 w-3" />
                                                        <span>{formatBytes(peer.transfer_tx || 0)}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1" title="Total Uploaded by peer">
                                                        <ArrowUp className="h-3 w-3" />
                                                        <span>{formatBytes(peer.transfer_rx || 0)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right flex justify-end gap-2">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span>
                                                    <PeerModal
                                                        initialData={peer}
                                                        trigger={
                                                            <Button variant="outline" size="icon">
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                        }
                                                    />
                                                </span>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Edit Peer</p>
                                            </TooltipContent>
                                        </Tooltip>

                                        <Dialog>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <DialogTrigger asChild>
                                                        <Button variant="outline" size="icon">
                                                            <QrCode className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Show Configuration</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <DialogContent>
                                                <DialogHeader>
                                                    <VisuallyHidden>
                                                        <DialogTitle>Peer QR Code</DialogTitle>
                                                        <DialogDescription>
                                                            Scan this QR code with your WireGuard app to configure this peer.
                                                        </DialogDescription>
                                                    </VisuallyHidden>
                                                </DialogHeader>
                                                <QRCodeView peerId={peer.id} />
                                            </DialogContent>
                                        </Dialog>

                                        <AlertDialog>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Delete Peer</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action will permanently delete the peer <strong>{peer.name}</strong> and remove their configuration.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => handleDelete(peer.id)}
                                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                    >
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredPeers?.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-32 text-center">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <p className="text-muted-foreground">No peers found.</p>
                                            <PeerModal trigger={<Button variant="outline">Add your first Peer</Button>} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </TooltipProvider>
    );
}
