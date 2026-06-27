import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { BroadcastSettingsForm } from "@/components/BroadcastSettingsForm";

export default async function TeamSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Link href={`/teams/${id}`} className="text-muted hover:text-ink text-sm transition-colors">
          Back to team
        </Link>
        <h1 className="text-ink mt-3 text-xl font-semibold">Message settings</h1>
        <p className="text-muted mt-1 text-sm">
          The greeting, closing, and quick templates used for this team.
        </p>
        <div className="mt-6">
          <BroadcastSettingsForm teamId={id} />
        </div>
      </main>
    </>
  );
}
