import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { ContactsManager } from "@/components/ContactsManager";

export default async function TeamContactsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href={`/teams/${id}`} className="text-muted hover:text-ink text-sm transition-colors">
          Back to team
        </Link>
        <h1 className="text-ink mt-3 text-xl font-semibold">Contacts</h1>
        <p className="text-muted mt-1 text-sm">
          People who receive alerts for this team: players, parents, and staff.
        </p>
        <div className="mt-6">
          <ContactsManager teamId={id} />
        </div>
      </main>
    </>
  );
}
