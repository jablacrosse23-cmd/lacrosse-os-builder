import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();

// Registers the OAuth callback and magic-link verification routes on the
// deployment's .site domain. The SportsEngine inbound webhook (Phase 4) is
// added to this same router.
auth.addHttpRoutes(http);

export default http;
