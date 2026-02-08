"use client";

import { QRCodeCanvas } from "qrcode.react";
import { useEffect, useState } from "react";
import { endpoints, fetcher } from "@/lib/api";
import useSWR from "swr";
import { Button } from "./ui/button";

interface QRCodeViewProps {
    peerId: number;
}

export function QRCodeView({ peerId }: QRCodeViewProps) {
    const { data: config, error } = useSWR(endpoints.peers.config(peerId), fetcher);
    const [mounted, setMounted] = useState(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;
    if (error) return <div>Error loading config</div>;
    if (!config) return <div>Loading config...</div>;

    const downloadConfig = () => {
        const blob = new Blob([config], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `peer-${peerId}.conf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <div className="flex flex-col items-center gap-4 p-4">
            <div className="bg-white p-4 rounded-lg shadow-sm">
                <QRCodeCanvas value={config} size={256} level="M" />
            </div>
            <div className="flex gap-2 w-full">
                <Button onClick={downloadConfig} className="w-full">
                    Download Config
                </Button>
            </div>
            <pre className="text-xs bg-slate-950 text-slate-50 p-4 rounded w-full overflow-x-auto max-h-64">
                {config}
            </pre>
        </div>
    );
}
