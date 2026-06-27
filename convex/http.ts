import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

// Registers the OAuth callback and magic-link verification routes on the
// deployment's .site domain.
auth.addHttpRoutes(http);

// One-click unsubscribe from broadcast emails. Flips the contact's
// emailEnabled flag by opaque token.
http.route({
  path: "/unsubscribe",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const token = new URL(request.url).searchParams.get("token");
    if (token) {
      await ctx.runMutation(internal.broadcast.unsubscribeByToken, { token });
    }
    return new Response(unsubscribePage(), {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }),
});

function unsubscribePage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Unsubscribed</title>
  </head>
  <body style="margin:0;background:#fafafa;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0a0a0a;">
    <div style="max-width:440px;margin:64px auto;padding:32px;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;">
      <h1 style="margin:0 0 8px 0;font-size:18px;">You're unsubscribed</h1>
      <p style="margin:0;font-size:14px;line-height:22px;color:#6b7280;">You will no longer receive email updates for this team. Ask your coach to re-enable email if this was a mistake.</p>
    </div>
  </body>
</html>`;
}

export default http;
