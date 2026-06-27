import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { TeamsTable } from "@/components/TeamsTable";
import { buttonStyles, Card, EmptyState } from "@/components/ui";

export default function DashboardPage() {
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-ink text-xl font-semibold">Teams</h1>
            <p className="text-muted mt-1 text-sm">Schedule sources and the alerts they trigger.</p>
          </div>
          <Link href="/teams/new" className={buttonStyles()}>
            New team
          </Link>
        </div>

        <div className="mt-6">
          <TeamsTable />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card>
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-ink text-sm font-semibold">Recent changes</h2>
            </div>
            <EmptyState
              title="No changes yet"
              description="Schedule changes appear here once a team starts syncing."
            />
          </Card>
          <Card>
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-ink text-sm font-semibold">Recent alerts</h2>
            </div>
            <EmptyState
              title="No alerts sent yet"
              description="Alerts appear here once they start sending."
            />
          </Card>
        </div>
      </main>
    </>
  );
}
