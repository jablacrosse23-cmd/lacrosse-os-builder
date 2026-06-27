"use client";

import { Textarea } from "@/components/ui";

export function QuickCompose({
  templates,
  message,
  onMessageChange,
}: {
  templates: string[];
  message: string;
  onMessageChange: (value: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {templates.map((template, i) => (
          <button
            key={`${i}-${template}`}
            type="button"
            onClick={() => onMessageChange(template)}
            className="border-border bg-surface text-ink hover:bg-canvas rounded-full border px-3 py-1 text-xs transition-colors"
          >
            {template}
          </button>
        ))}
      </div>
      <Textarea
        value={message}
        onChange={(e) => onMessageChange(e.target.value)}
        placeholder="Type your update. Tap a chip above to start from a template."
        rows={6}
      />
    </div>
  );
}
