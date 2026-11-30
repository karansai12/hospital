import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { AppointmentForm } from "@/app/appointmentForm";

export default function DoctorPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <DoctorContent params={params} />
    </Suspense>
  );
}

async function DoctorContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const doctor = await prisma.doctor.findFirst({
    where: { id, isActive: true, hospital: { status: "APPROVED" } },
    select: {
      id: true,
      name: true,
      qualification: true,
      experienceYears: true,
      specialties: { select: { name: true } },
      hospital: { select: { name: true, city: true, address: true } },
    },
  });
  if (!doctor) notFound();

  const session = await getSession();
  const user = session
    ? await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } })
    : null;

  return (
    <main className="mx-auto w-full max-w-xl space-y-6 p-6">
      <Link href="/doctors" className="text-sm underline">← Back to search</Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{doctor.name}</h1>
        <p className="text-sm text-muted-foreground">
          {doctor.specialties.map((s) => s.name).join(", ")}
          {doctor.qualification ? ` · ${doctor.qualification}` : ""}
          {doctor.experienceYears ? ` · ${doctor.experienceYears} years` : ""}
        </p>
        <p className="text-sm">{doctor.hospital.name}, {doctor.hospital.city}</p>
        <p className="text-sm text-muted-foreground">{doctor.hospital.address}</p>
      </div>

      {!user ? (
        <p className="rounded-lg border p-4 text-sm">
          <Link href={`/login?next=/doctors/${doctor.id}`} className="underline">Log in</Link> or{" "}
          <Link href="/signup" className="underline">sign up</Link> to book an appointment.
        </p>
      ) : user.role === "PATIENT" || user.role === "ADMIN" ? (
        <AppointmentForm doctorId={doctor.id} />
      ) : (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          Only patient accounts can book appointments.
        </p>
      )}
    </main>
  );
}