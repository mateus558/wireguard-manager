import { QRCodeCanvas } from "qrcode.react";
import { useEffect, useState } from "react";
import { endpoints, fetcher } from "@/lib/api";
import useSWR from "swr";
import { Button } from "./ui/button";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface QRCodeViewProps {
    peerId: number;
}

export function QRCodeView({ peerId }: QRCodeViewProps) {
    const { data: config, error } = useSWR(endpoints.peers.config(peerId), fetcher);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setMounted(true);
        }, 0);
        return () => clearTimeout(timer);
    }, []);

    if (!mounted) return null;
    if (error) return <div className="text-center text-destructive">Error loading config</div>;
    if (!config) return <div className="text-center text-muted-foreground">Loading config...</div>;

    const downloadConfig = () => {
        const url = `data:text/plain;charset=utf-8,${encodeURIComponent(config)}`;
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
        <div className="flex flex-col items-center gap-4 w-full">
            <Tabs defaultValue="scan" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="scan">Scan</TabsTrigger>
                    <TabsTrigger value="config">Config</TabsTrigger>
                </TabsList>

                <TabsContent value="scan" className="flex justify-center py-4 bg-white rounded-lg mt-4 border shadow-sm">
                    <QRCodeCanvas value={config} size={200} level="M" />
                </TabsContent>

                <TabsContent value="config" className="space-y-4 mt-4">
                    <pre className="text-[10px] bg-zinc-950 text-zinc-50 p-4 rounded-lg w-full overflow-x-auto max-h-[300px] border border-zinc-800 font-mono whitespace-pre-wrap break-all">
                        {config}
                    </pre>
                    <div className="flex gap-2 w-full">
                        <Button onClick={copyConfig} variant="outline" className="flex-1 gap-2">
                            <Copy size={16} />
                            Copy
                        </Button>
                        <Button onClick={downloadConfig} className="flex-1 gap-2">
                            <Download size={16} />
                            Download
                        </Button>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
