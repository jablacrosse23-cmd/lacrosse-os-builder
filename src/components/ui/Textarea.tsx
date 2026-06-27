import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "border-border bg-surface text-ink placeholder:text-muted/70 focus-visible:border-accent focus-visible:ring-accent/30 min-h-[120px] w-full rounded-lg border px-3 py-2 text-sm transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}
