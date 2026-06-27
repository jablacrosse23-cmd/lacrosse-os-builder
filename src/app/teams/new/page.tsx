import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { NewTeamFlow } from "@/components/NewTeamFlow";

export default function NewTeamPage() {
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Link href="/dashboard" className="text-muted hover:text-ink text-sm transition-colors">
          Back to dashboard
        </Link>
        <h1 className="text-ink mt-3 text-xl font-semibold">Connect a team</h1>
        <p className="text-muted mt-1 text-sm">Choose where the schedule for this team lives.</p>
        <div className="mt-6">
          <NewTeamFlow />
        </div>
      </main>
    </>
  );
}
