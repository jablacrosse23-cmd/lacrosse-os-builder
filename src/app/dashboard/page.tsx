import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { TeamsTable } from "@/components/TeamsTable";
import { RecentActivity } from "@/components/RecentActivity";
import { buttonStyles } from "@/components/ui";

export default function DashboardPage() {
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-ink text-xl font-semibold">Teams</h1>
            <p className="text-muted mt-1 text-sm">Your teams and the updates they have sent.</p>
          </div>
          <Link href="/teams/new" className={buttonStyles()}>
            New team
          </Link>
        </div>

        <div className="mt-6">
          <TeamsTable />
        </div>

        <div className="mt-8">
          <RecentActivity />
        </div>
      </main>
    </>
  );
}
