"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const plusDays = (n: number) =>
  new Date(Date.now() + n * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function AppointmentActions({ id, doctorId }: { id: string; doctorId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadSlots(forDate: string) {
    setSelected(null);
    setError(null);
    const res = await fetch(`/api/doctors/${doctorId}/slots?date=${forDate}`);
    const data = await res.json().catch(() => ({}));
    setSlots(res.ok ? data.slots : []);
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) loadSlots(date);
  }

  async function cancel() {
    if (!window.confirm("Cancel this appointment?")) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/appointments/${id}/cancel`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Something went wrong");
    router.refresh();
  }

  async function reschedule() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/appointments/${id}/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotStart: selected }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      if (res.status === 409) await loadSlots(date);
      setError(data.error ?? "Something went wrong");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={toggle} disabled={busy}>
          {open ? "Close" : "Reschedule"}
        </Button>
        <Button size="sm" variant="outline" onClick={cancel} disabled={busy}>
          Cancel appointment
        </Button>
      </div>

      {open && (
        <div className="space-y-3 rounded-md border p-3">
          <Input
            type="date"
            value={date}
            min={today()}
            max={plusDays(30)}
            onChange={(e) => {
              if (!e.target.value) return;
              setDate(e.target.value);
              loadSlots(e.target.value);
            }}
          />
          {slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">No free slots on this date.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  type="button"
                  variant={selected === s ? "default" : "outline"}
                  onClick={() => setSelected(s)}
                >
                  {formatTime(s)}
                </Button>
              ))}
            </div>
          )}
          <Button size="sm" disabled={!selected || busy} onClick={reschedule}>
            {busy ? "Saving..." : "Confirm new time"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}