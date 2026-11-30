import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SearchParams = Promise<{ q?: string; city?: string; specialty?: string }>;

export default function DoctorsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", city = "", specialty = "" } = await searchParams;
  const term = q.trim();

  const [cities, specialties, doctors] = await Promise.all([
    prisma.hospital.findMany({
      where: { status: "APPROVED" },
      distinct: ["city"],
      select: { city: true },
      orderBy: { city: "asc" },
    }),
    prisma.specialty.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.doctor.findMany({
      where: {
        isActive: true,
        hospital: { status: "APPROVED", ...(city && { city }) },
        ...(specialty && { specialties: { some: { name: specialty } } }),
        ...(term && {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { hospital: { name: { contains: term, mode: "insensitive" } } },
          ],
        }),
      },
      orderBy: { name: "asc" },
      take: 30,
      select: {
        id: true,
        name: true,
        qualification: true,
        experienceYears: true,
        specialties: { select: { name: true } },
        hospital: { select: { name: true, city: true } },
      },
    }),
  ]);

  const selectClass = "h-9 w-full rounded-md border bg-transparent px-3 text-sm";

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Find a doctor</h1>

      <form method="GET" className="grid gap-3 sm:grid-cols-4">
        <Input name="q" defaultValue={term} placeholder="Doctor or hospital name" className="sm:col-span-2" />
        <select name="city" defaultValue={city} className={selectClass}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.city} value={c.city}>{c.city}</option>
          ))}
        </select>
        <select name="specialty" defaultValue={specialty} className={selectClass}>
          <option value="">All specialties</option>
          {specialties.map((s) => (
            <option key={s.name} value={s.name}>{s.name}</option>
          ))}
        </select>
        <Button type="submit" className="sm:col-span-4">Search</Button>
      </form>

      {doctors.length === 0 ? (
        <p className="text-sm text-muted-foreground">No doctors match your search. Try fewer filters.</p>
      ) : (
        <ul className="space-y-3">
          {doctors.map((d) => (
            <li key={d.id}>
              <Link href={`/doctors/${d.id}`} className="block rounded-lg border p-4 hover:bg-muted">
                <p className="font-medium">{d.name}</p>
                <p className="text-sm text-muted-foreground">
                  {d.specialties.map((s) => s.name).join(", ")}
                  {d.qualification ? ` · ${d.qualification}` : ""}
                  {d.experienceYears ? ` · ${d.experienceYears} yrs` : ""}
                </p>
                <p className="text-sm">{d.hospital.name}, {d.hospital.city}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}