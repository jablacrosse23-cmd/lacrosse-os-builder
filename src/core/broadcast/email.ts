import { nl2br } from "../html";
import type { BroadcastSettings } from "./settings";

/**
 * The broadcast email shell. Clean indigo/Inter, warm and plain: greeting,
 * message body, closing, signature, then a thin footer (optional calendar note
 * and the unsubscribe link). No marketing footer.
 */

const INK = "#0a0a0a";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";
const FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface BroadcastEmailInput {
  settings: BroadcastSettings;
  subject: string;
  /** Pre-rendered body. Quick mode: build with `quickBody`. */
  body: { html: string; text: string };
  unsubscribeUrl: string;
  /** When true, note that a calendar invite is attached. */
  hasCalendar?: boolean;
}

/** Wrap a plain-text message (with line breaks) as an email body. */
export function quickBody(message: string): { html: string; text: string } {
  const html = `<div style="font-size:14px;line-height:22px;color:${INK};">${nl2br(message)}</div>`;
  return { html, text: message };
}

function paragraph(text: string): string {
  return `<p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:${INK};">${nl2br(text)}</p>`;
}

export function renderBroadcastEmail(input: BroadcastEmailInput): RenderedEmail {
  const { settings, subject, body, unsubscribeUrl, hasCalendar } = input;

  const calendarNote = hasCalendar
    ? `<p style="margin:0 0 8px 0;font-size:13px;line-height:20px;color:${MUTED};">A calendar invite is attached. Open it to add these to your calendar.</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeAttr(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#fafafa;font-family:${FONT};color:${INK};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid ${BORDER};border-radius:10px;">
            <tr>
              <td style="padding:28px 28px 24px 28px;">
                ${paragraph(settings.greeting)}
                <div style="margin:0 0 16px 0;">${body.html}</div>
                <p style="margin:0;font-size:14px;line-height:22px;color:${INK};">${nl2br(settings.closing)}</p>
                <p style="margin:2px 0 0 0;font-size:14px;line-height:22px;color:${INK};">${nl2br(settings.signature)}</p>
                <hr style="border:none;border-top:1px solid ${BORDER};margin:24px 0 16px 0;" />
                ${calendarNote}
                <p style="margin:0;font-size:12px;line-height:18px;color:${MUTED};">
                  <a href="${escapeAttr(unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline;">Unsubscribe from these updates</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textLines = [
    settings.greeting,
    "",
    body.text,
    "",
    settings.closing,
    settings.signature,
    "",
    hasCalendar ? "A calendar invite is attached." : "",
    `Unsubscribe: ${unsubscribeUrl}`,
  ].filter((line, i, arr) => !(line === "" && arr[i - 1] === ""));

  return { subject, html, text: textLines.join("\n") };
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
