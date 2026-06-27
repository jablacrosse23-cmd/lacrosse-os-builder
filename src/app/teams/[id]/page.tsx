import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { TeamDetail } from "@/components/TeamDetail";

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/dashboard" className="text-muted hover:text-ink text-sm transition-colors">
          Back to dashboard
        </Link>
        <div className="mt-4">
          <TeamDetail teamId={id} />
        </div>
      </main>
    </>
  );
}
