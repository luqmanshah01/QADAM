"use client";

import { CircleAlert, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { buttonStyles } from "@/components/ui/button";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [valid, setValid] = useState<boolean | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  /* Check the link before showing the form, so a dead link says so up front. */
  useEffect(() => {
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then((response) => response.json())
      .then((payload) => {
        setValid(Boolean(payload.data?.valid));
        setReason(payload.data?.reason ?? null);
      })
      .catch(() => setValid(false));
  }, [token]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.fields?.password ?? payload.error ?? "Could not change your password.");
        setBusy(false);
        return;
      }

      setDone(true);
      window.setTimeout(() => router.push("/account/login"), 2500);
    } catch {
      setError("Could not reach the server.");
      setBusy(false);
    }
  }

  if (valid === null) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-500">Checking your link…</p>
      </Container>
    );
  }

  if (!valid) {
    const message =
      reason === "expired"
        ? "That link has expired. Reset links last one hour."
        : reason === "used"
          ? "That link has already been used."
          : "That link is not valid.";

    return (
      <Container className="py-16">
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger-50">
            <CircleAlert className="size-5 text-danger-600" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Link no longer works</h1>
          <p className="mt-3 text-sm text-ink-600">{message} Ask for a fresh one.</p>
          <Link
            href="/account/forgot-password"
            className={buttonStyles({ variant: "primary", size: "lg", className: "mt-7" })}
          >
            Send a new link
          </Link>
        </div>
      </Container>
    );
  }

  if (done) {
    return (
      <Container className="py-20">
        <div className="mx-auto max-w-sm text-center">
          <h1 className="text-2xl font-extrabold">Password changed</h1>
          <p className="mt-3 text-sm text-ink-600">
            You have been signed out everywhere else. Taking you to sign in…
          </p>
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
          <h1 className="mt-5 text-2xl font-extrabold">Choose a new password</h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
          <Input
            id="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            hint="At least 8 characters."
          />

          <Input
            id="confirm"
            label="Type it again"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError(null);
            }}
          />

          {error && (
            <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm font-medium text-danger-600">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
            {busy ? "Saving…" : "Change password"}
          </Button>
        </form>
      </div>
    </Container>
  );
}
