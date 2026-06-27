import Resend from "@auth/core/providers/resend";
import { Resend as ResendAPI } from "resend";
import { magicLinkHtml, magicLinkText } from "../emails/magicLink";

const FROM = process.env.AUTH_EMAIL_FROM ?? "Lacrosse Sync <onboarding@resend.dev>";

/**
 * Branded magic-link provider. Extends Auth.js's Resend provider and sends the
 * sign-in email through the Resend SDK with our own on-brand template.
 * Signed in with `signIn("resend", { email })` on the client.
 */
export const ResendMagicLink = Resend({
  id: "resend",
  apiKey: process.env.AUTH_RESEND_KEY,
  async sendVerificationRequest({ identifier: email, provider, url }) {
    const resend = new ResendAPI(provider.apiKey as string);
    const { error } = await resend.emails.send({
      from: FROM,
      to: [email],
      subject: "Sign in to Lacrosse Sync",
      html: magicLinkHtml({ url }),
      text: magicLinkText({ url }),
    });
    if (error) {
      throw new Error(`Could not send sign-in email: ${JSON.stringify(error)}`);
    }
  },
});
