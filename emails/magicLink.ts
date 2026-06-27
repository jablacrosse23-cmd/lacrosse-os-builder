/**
 * Magic-link sign-in email, rendered as a plain HTML string.
 *
 * Phase 1 deliberately keeps the auth email off React's server renderer so it
 * never depends on `react-dom/server` inside the Convex runtime. Richer alert
 * templates (React Email) arrive in Phase 3, rendered where that is safe.
 *
 * Voice: direct and plain. No exclamation hype, no em-dashes.
 */

const APP_NAME = "Lacrosse Sync";
const ACCENT = "#4f46e5";
const INK = "#0a0a0a";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";
const FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export function magicLinkHtml({
  url,
  appName = APP_NAME,
}: {
  url: string;
  appName?: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sign in to ${appName}</title>
  </head>
  <body style="margin:0;padding:0;background:#fafafa;font-family:${FONT};color:${INK};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border:1px solid ${BORDER};border-radius:10px;">
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 24px 0;font-size:15px;font-weight:600;color:${INK};">${appName}</p>
                <h1 style="margin:0 0 12px 0;font-size:20px;line-height:28px;font-weight:600;color:${INK};">Sign in</h1>
                <p style="margin:0 0 24px 0;font-size:14px;line-height:22px;color:${MUTED};">Click the button below to sign in. This link expires in 15 minutes.</p>
                <a href="${url}" style="display:inline-block;background:${ACCENT};color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:10px 18px;border-radius:8px;">Sign in to ${appName}</a>
                <p style="margin:24px 0 0 0;font-size:13px;line-height:20px;color:${MUTED};">If the button does not work, paste this link into your browser:</p>
                <p style="margin:6px 0 0 0;font-size:13px;line-height:20px;word-break:break-all;"><a href="${url}" style="color:${ACCENT};text-decoration:none;">${url}</a></p>
                <p style="margin:24px 0 0 0;font-size:13px;line-height:20px;color:${MUTED};">If you did not request this, ignore this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function magicLinkText({
  url,
  appName = APP_NAME,
}: {
  url: string;
  appName?: string;
}): string {
  return [
    `Sign in to ${appName}`,
    "",
    "Open this link to sign in. It expires in 15 minutes.",
    url,
    "",
    "If you did not request this, ignore this email.",
  ].join("\n");
}
