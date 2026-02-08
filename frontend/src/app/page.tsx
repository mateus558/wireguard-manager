import { PeerTable } from "@/components/PeerTable";
import { PeerModal } from "@/components/PeerModal";

export default function Home() {
  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">WireGuard Manager</h1>
          <p className="text-muted-foreground">
            Manage your WireGuard peers and configurations.
          </p>
        </div>
        <PeerModal />
      </div>

      <PeerTable />
    </div>
  );
}
