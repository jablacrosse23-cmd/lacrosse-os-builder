import { cn } from "@/lib/cn";

/** The indigo diamond mark. */
export function Mark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("bg-accent inline-block rotate-45 rounded-[3px]", className)} />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-ink flex items-center gap-2 font-semibold", className)}>
      <Mark className="h-4 w-4" />
      Lacrosse Sync
    </span>
  );
}
