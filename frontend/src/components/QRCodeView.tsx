"use client";

import { QRCodeCanvas } from "qrcode.react";
import { useEffect, useState } from "react";
import { endpoints, fetcher } from "@/lib/api";
import useSWR from "swr";
import { Button } from "./ui/button";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";

interface QRCodeViewProps {
    peerId: number;
}

export function QRCodeView({ peerId }: QRCodeViewProps) {
    const { data: config, error } = useSWR(endpoints.peers.config(peerId), fetcher);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;
    if (error) return <div className="text-center text-destructive">Error loading config</div>;
    if (!config) return <div className="text-center text-muted-foreground">Loading config...</div>;

    const downloadConfig = () => {
        const blob = new Blob([config], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `peer-${peerId}.conf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        toast.success("Config downloaded");
    };

    const copyConfig = () => {
        navigator.clipboard.writeText(config);
        toast.success("Config copied to clipboard");
    };

    return (
        <div className="flex flex-col items-center gap-6 p-4">
            <div className="bg-white p-4 rounded-xl shadow-sm">
                <QRCodeCanvas value={config} size={200} level="M" />
            </div>

            <div className="w-full space-y-4">
                <div className="bg-muted p-4 rounded-lg border text-xs font-mono overflow-x-auto max-h-48">
                    <pre className="whitespace-pre-wrap break-all">{config}</pre>
                </div>

                <div className="flex gap-2 w-full">
                    <Button onClick={copyConfig} variant="outline" className="flex-1 gap-2">
                        <Copy size={16} />
                        Copy Config
                    </Button>
                    <Button onClick={downloadConfig} className="flex-1 gap-2">
                        <Download size={16} />
                        Download
                    </Button>
                </div>
            </div>
        </div>
    );
}
