"use client";

import { KeyRound, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { site } from "@/lib/site";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  /*
    The confirmation deliberately does not say whether that email had an
    account. Saying so would let anyone test which of your customers are
    registered, and then attack only those.
  */
  if (sent) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-50">
            <MailCheck className="size-5 text-success-600" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Check your email</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600">
            If <span className="font-medium text-ink-900">{email}</span> has an account, a reset
            link is on its way. It works once and expires in an hour.
          </p>
          <p className="mt-3 text-sm text-ink-600">
            Nothing arrived? Check your spam folder, or{" "}
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink-900 underline underline-offset-2"
            >
              message us
            </a>
            .
          </p>
          <Link
            href="/account/login"
            className="mt-7 inline-block text-sm font-semibold text-ink-900 underline underline-offset-2"
          >
            Back to sign in
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-14">
      <div className="mx-auto max-w-sm">
        <div className="text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ink-100">
            <KeyRound className="size-5 text-ink-700" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Forgotten password</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Enter your email and we will send you a link to set a new one.
          </p>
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

          {error && (
            <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm font-medium text-danger-600">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-600">
          Remembered it?{" "}
          <Link href="/account/login" className="font-semibold text-ink-900 underline">
            Sign in
          </Link>
        </p>
      </div>
    </Container>
  );
}
