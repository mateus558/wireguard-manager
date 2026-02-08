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
import { Dialog, DialogContent, DialogTrigger } from "./ui/dialog";
import { QrCode, Trash2 } from "lucide-react";
import api from "@/lib/api";

export function PeerTable() {
    const { data: peers, error, isLoading } = useSWR<Peer[]>(endpoints.peers.list, fetcher);
    const { mutate } = useSWRConfig();

    if (isLoading) return <div>Loading...</div>;
    if (error) return <div>Error loading peers</div>;

    const handleDelete = async (id: number) => {
        if (confirm("Are you sure you want to delete this peer?")) {
            await api.delete(endpoints.peers.delete(id));
            mutate(endpoints.peers.list);
        }
    };

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Status</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Public Key</TableHead>
                        <TableHead>Allowed IPs</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {peers?.map((peer: Peer) => (
                        <TableRow key={peer.id}>
                            <TableCell>
                                <Badge variant={peer.enabled ? "default" : "secondary"}>
                                    {peer.enabled ? "Active" : "Disabled"}
                                </Badge>
                            </TableCell>
                            <TableCell className="font-medium">{peer.name}</TableCell>
                            <TableCell className="font-mono text-xs">
                                {peer.public_key.substring(0, 10)}...
                            </TableCell>
                            <TableCell>{peer.allowed_ips}</TableCell>
                            <TableCell className="text-right flex justify-end gap-2">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="icon">
                                            <QrCode className="h-4 w-4" />
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <QRCodeView peerId={peer.id} />
                                    </DialogContent>
                                </Dialog>

                                <Button
                                    variant="destructive"
                                    size="icon"
                                    onClick={() => handleDelete(peer.id)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                    {peers?.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                No peers found.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}
