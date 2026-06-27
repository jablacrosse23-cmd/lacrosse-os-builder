import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();

// Registers the OAuth callback and magic-link verification routes on the
// deployment's .site domain. The authenticated manual-broadcast webhook (added
// with the broadcast feature) lives on this same router.
auth.addHttpRoutes(http);

export default http;
