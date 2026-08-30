"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";

/**
 * Sign in / create account.
 *
 * One component for both, because the two forms differ by two fields and
 * keeping them together stops them drifting apart.
 *
 * Worth repeating: an account is never required to buy. This page exists for
 * people who want their order history, not as a gate before checkout.
 */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [values, setValues] = useState({ name: "", email: "", password: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setTopError(null);
    setErrors({});

    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          isRegister
            ? {
                name: values.name,
                email: values.email,
                password: values.password,
                ...(values.phone ? { phone: values.phone } : {}),
              }
            : { email: values.email, password: values.password },
        ),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload.fields) setErrors(payload.fields);
        setTopError(payload.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }

      // Admins land in the admin panel; customers in their own account.
      router.replace(payload.data.role === "admin" ? "/admin" : "/account");
      router.refresh();
    } catch {
      setTopError("Could not reach the server. Check your connection.");
      setBusy(false);
    }
  }

  return (
    <Container className="py-14">
      <div className="mx-auto max-w-sm">
        <div className="text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ink-100">
            <UserRound className="size-5 text-ink-700" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">
            {isRegister ? "Create an account" : "Sign in"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-600">
            {isRegister
              ? "So your address is remembered and you can see past orders."
              : "Welcome back."}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
          {isRegister && (
            <Input
              id="name"
              label="Full name"
              autoComplete="name"
              value={values.name}
              error={errors.name}
              onChange={(e) => set("name", e.target.value)}
            />
          )}

          <Input
            id="email"
            label="Email"
            type="email"
            autoComplete={isRegister ? "email" : "username"}
            value={values.email}
            error={errors.email}
            onChange={(e) => set("email", e.target.value)}
          />

          <Input
            id="password"
            label="Password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={values.password}
            error={errors.password}
            onChange={(e) => set("password", e.target.value)}
            hint={isRegister ? "At least 8 characters." : undefined}
          />

          {!isRegister && (
            <p className="-mt-1 text-right">
              <Link
                href="/account/forgot-password"
                className="text-sm text-ink-600 underline underline-offset-2 hover:text-ink-900"
              >
                Forgotten your password?
              </Link>
            </p>
          )}

          {isRegister && (
            <Input
              id="phone"
              label="Mobile number (optional)"
              type="tel"
              inputMode="tel"
              placeholder="0300 1234567"
              value={values.phone}
              error={errors.phone}
              onChange={(e) => set("phone", e.target.value)}
              hint="Lets us link orders you placed before creating this account."
            />
          )}

          {topError && (
            <p
              role="alert"
              className="rounded-xl bg-danger-50 p-3 text-sm font-medium text-danger-600"
            >
              {topError}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
            {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-600">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link href="/account/login" className="font-semibold text-ink-900 underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href="/account/register" className="font-semibold text-ink-900 underline">
                Create an account
              </Link>
            </>
          )}
        </p>

        <p className="mt-8 rounded-xl bg-ink-50 p-4 text-center text-xs leading-relaxed text-ink-600">
          You do not need an account to buy. Checkout works without one — pay cash when your parcel
          arrives.
        </p>
      </div>
    </Container>
  );
}
