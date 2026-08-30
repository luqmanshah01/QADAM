"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { site } from "@/lib/site";

type Profile = { name: string; phone: string; address: string; city: string };

/** The customer's saved delivery details, used to prefill checkout. */
export function ProfileForm({ initial }: { initial: Profile }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function set(key: keyof Profile, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setSaved(false);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await response.json();

      if (!response.ok) {
        setErrors(payload.fields ?? { name: payload.error ?? "Could not save." });
        setBusy(false);
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setErrors({ name: "Could not reach the server." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-card border border-ink-200 p-5">
      <Input
        id="profile-name"
        label="Full name"
        value={values.name}
        error={errors.name}
        onChange={(e) => set("name", e.target.value)}
      />

      <Input
        id="profile-phone"
        label="Mobile number"
        type="tel"
        inputMode="tel"
        placeholder="0300 1234567"
        value={values.phone}
        error={errors.phone}
        onChange={(e) => set("phone", e.target.value)}
      />

      <Textarea
        id="profile-address"
        label="Delivery address"
        rows={3}
        value={values.address}
        error={errors.address}
        onChange={(e) => set("address", e.target.value)}
      />

      <Select
        id="profile-city"
        label="City"
        value={values.city}
        error={errors.city}
        onChange={(e) => set("city", e.target.value)}
      >
        <option value="">Choose your city</option>
        {site.cities.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </Select>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Saving…" : "Save details"}
        </Button>
        {saved && <span className="text-sm font-medium text-success-600">Saved.</span>}
      </div>
    </form>
  );
}
