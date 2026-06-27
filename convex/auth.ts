import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";
import { ResendMagicLink } from "./ResendMagicLink";

export const { auth, signIn, signOut, store } = convexAuth({
  providers: [Google, ResendMagicLink],
});
