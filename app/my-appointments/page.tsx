import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canChange } from "@/lib/appointment-rules";
import { AppointmentActions } from "./appointments-actions";

export default function MyAppointmentsPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <MyAppointments />
    </Suspense>
  );
}

const fmt = (d: Date) =>
  d.toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" });

async function MyAppointments() {
  const session = await getSession();
  if (!session) redirect("/login?next=/my-appointments");

  const appointments = await prisma.appointment.findMany({
    where: { patientId: session.userId },
    orderBy: { slotStart: "asc" },
    select: {
      id: true,
      doctorId: true,
      slotStart: true,
      status: true,
      reason: true,
      doctor: { select: { name: true, hospital: { select: { name: true } } } },
    },
  });

  const now = Date.now();
  const upcoming = appointments.filter(
    (a) => (a.status === "BOOKED" || a.status === "CHECKED_IN") && a.slotStart.getTime() >= now
  );
  const past = appointments.filter((a) => !upcoming.includes(a)).reverse();

  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">My appointments</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Upcoming</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming appointments.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {upcoming.map((a) => (
              <li key={a.id} className="space-y-2 p-4">
                <p className="font-medium">{a.doctor.name} · {a.doctor.hospital.name}</p>
                <p className="text-sm text-muted-foreground">{fmt(a.slotStart)}</p>
                {a.reason && <p className="text-sm">Reason: {a.reason}</p>}
                {canChange(a.slotStart, a.status) ? (
                  <AppointmentActions id={a.id} doctorId={a.doctorId} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Changes are not allowed within 2 hours of the appointment.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Past and cancelled</h2>
        {past.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {past.map((a) => (
              <li key={a.id} className="space-y-1 p-4">
                <p className="font-medium">{a.doctor.name} · {a.doctor.hospital.name}</p>
                <p className="text-sm text-muted-foreground">
                  {fmt(a.slotStart)} · {a.status.replaceAll("_", " ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}