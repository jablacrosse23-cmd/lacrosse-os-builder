import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { BroadcastComposer } from "@/components/broadcast/BroadcastComposer";

export default async function SendPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Link href={`/teams/${id}`} className="text-muted hover:text-ink text-sm transition-colors">
          Back to team
        </Link>
        <h1 className="text-ink mt-3 text-xl font-semibold">Send update</h1>
        <p className="text-muted mt-1 text-sm">
          Each contact gets their own email. Recipients never see each other.
        </p>
        <div className="mt-6">
          <BroadcastComposer teamId={id} />
        </div>
      </main>
    </>
  );
}
