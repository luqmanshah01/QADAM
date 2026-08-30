"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { site } from "@/lib/site";

/**
 * The admin sign-in form.
 *
 * It shows one error for everything: "Email or password is incorrect." The
 * server deliberately cannot tell you which was wrong, because that would let
 * anyone test which email addresses have accounts.
 */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Could not sign in.");
        setBusy(false);
        return;
      }

      // `refresh` makes the server re-check the new session cookie.
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <div className="text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ink-900">
          <Lock className="size-5 text-white" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold">{site.name} admin</h1>
        <p className="mt-1.5 text-sm text-ink-600">Sign in to manage orders.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
        <Input
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm font-medium text-danger-600">
            {error}
          </p>
        )}

        <p className="text-right">
          <Link
            href="/account/forgot-password"
            className="text-sm text-ink-600 underline underline-offset-2 hover:text-ink-900"
          >
            Forgotten your password?
          </Link>
        </p>

        <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
