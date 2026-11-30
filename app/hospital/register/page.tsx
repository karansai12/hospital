"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fields = [
  { name: "hospitalName", label: "Hospital or clinic name", type: "text" },
  { name: "city", label: "City", type: "text" },
  { name: "state", label: "State", type: "text" },
  { name: "address", label: "Address", type: "text" },
  { name: "phone", label: "Hospital phone", type: "tel" },
  { name: "contactName", label: "Your name", type: "text" },
  { name: "email", label: "Your email", type: "email" },
  { name: "password", label: "Password", type: "password" },
] as const;

export default function RegisterHospitalPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/hospitals/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Something went wrong. Try again.");
    setDone(true);
  }

  if (done) {
    return (
      <main className="mx-auto max-w-md space-y-3 p-6">
        <h1 className="text-2xl font-semibold">Request received</h1>
        <p className="text-sm text-muted-foreground">
          We will review your hospital and approve it after verification. You can log in with your
          email in the meantime.
        </p>
        <Link href="/login" className="underline">Go to login</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Register your hospital</h1>
        <p className="text-sm text-muted-foreground">
          Get a free booking page and manage your appointments in one place.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {fields.map((f) => (
          <div key={f.name} className="space-y-2">
            <Label htmlFor={f.name}>{f.label}</Label>
            <Input id={f.name} name={f.name} type={f.type} required />
          </div>
        ))}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Submitting..." : "Submit for approval"}
        </Button>
      </form>
    </main>
  );
}