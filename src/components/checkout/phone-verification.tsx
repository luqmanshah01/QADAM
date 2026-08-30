"use client";

import { BadgeCheck, Loader2, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * The verify-your-number step at checkout.
 *
 * It sits under the phone field rather than blocking the form, because on
 * Cash on Delivery an extra required step costs orders. It is presented as
 * something worth doing — "so we can confirm your order faster" — rather than
 * as a hurdle, which is also true: a verified number skips the confirmation
 * call and gets dispatched sooner.
 */
export function PhoneVerification({
  phone,
  verified,
  onVerified,
}: {
  phone: string;
  verified: boolean;
  onVerified: () => void;
}) {
  const [stage, setStage] = useState<"idle" | "sent">("idle");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.fields?.phone ?? payload.error ?? "Could not send a code.");
        return;
      }

      setStage("sent");
      setMessage(payload.data.message);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCode() {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });

      const payload = await response.json();

      if (!response.ok) {
        const detail = payload.fields?.code;
        setError(detail ? `${payload.error} ${detail}` : (payload.error ?? "That code is wrong."));
        return;
      }

      onVerified();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (verified) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-success-50 p-3 text-sm font-medium text-success-600">
        <BadgeCheck className="size-4 shrink-0" />
        Number verified. We will dispatch your order faster.
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        <ShieldCheck className="size-4 text-brand-600" />
        Verify your number (optional)
      </p>
      <p className="mt-1 text-sm leading-relaxed text-ink-600">
        We will text you a 6-digit code. Verified orders skip the confirmation call and go out
        sooner.
      </p>

      {stage === "idle" ? (
        <Button
          type="button"
          variant="outline"
          onClick={sendCode}
          disabled={busy || !phone.trim()}
          className="mt-3"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          Send me a code
        </Button>
      ) : (
        <div className="mt-3 space-y-3">
          {message && <p className="text-sm text-success-600">{message}</p>}

          <div className="flex items-end gap-2">
            <Input
              id="otp"
              label="6-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError(null);
              }}
              className="max-w-36 tracking-[0.3em]"
            />
            <Button
              type="button"
              variant="primary"
              onClick={submitCode}
              disabled={busy || code.length !== 6}
              className="mb-0"
            >
              Verify
            </Button>
          </div>

          <button
            type="button"
            onClick={sendCode}
            disabled={busy}
            className="text-sm text-ink-600 underline underline-offset-2 hover:text-ink-900"
          >
            Send another code
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
