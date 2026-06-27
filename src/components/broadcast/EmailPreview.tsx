"use client";

import { useMemo } from "react";
import { renderBroadcastEmail } from "@/core/broadcast/email";
import type { BroadcastSettings } from "@/core/broadcast/settings";

export function EmailPreview({
  settings,
  subject,
  body,
  hasCalendar,
}: {
  settings: BroadcastSettings;
  subject: string;
  body: { html: string; text: string };
  hasCalendar: boolean;
}) {
  const html = useMemo(
    () =>
      renderBroadcastEmail({
        settings,
        subject,
        body,
        unsubscribeUrl: "#",
        hasCalendar,
      }).html,
    [settings, subject, body, hasCalendar],
  );

  return (
    <div>
      <div className="text-muted mb-2 text-xs">
        Subject: <span className="text-ink">{subject.trim() || "(no subject)"}</span>
      </div>
      <iframe
        title="Email preview"
        srcDoc={html}
        className="border-border h-[480px] w-full rounded-lg border bg-white"
      />
    </div>
  );
}
