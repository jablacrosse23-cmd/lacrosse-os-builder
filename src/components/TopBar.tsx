"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { Button } from "@/components/ui";
import { Wordmark } from "@/components/Brand";

export function TopBar() {
  const user = useQuery(api.users.currentUser);
  const { signOut } = useAuthActions();

  return (
    <header className="border-border bg-surface border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/dashboard" className="transition-opacity hover:opacity-80">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-3">
          {user?.email ? (
            <span className="text-muted hidden text-sm sm:inline">{user.email}</span>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
