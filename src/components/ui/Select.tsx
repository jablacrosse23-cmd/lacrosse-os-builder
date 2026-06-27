import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "border-border bg-surface text-ink focus-visible:border-accent focus-visible:ring-accent/30 h-10 w-full rounded-lg border px-3 text-sm transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}
