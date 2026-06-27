import { SignInForm } from "@/components/SignInForm";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <SignInForm />
      <p className="text-muted mt-6 max-w-sm text-center text-sm">
        Coaches only. We email a one-time sign-in link. No password.
      </p>
    </main>
  );
}
