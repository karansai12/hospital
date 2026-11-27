import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authErrorResponse, requireRole } from "@/lib/auth";
import { CHANGE_CUTOFF_MS } from "@/lib/appointment-rules";
import { generateSlots, istDateString, slotEnd } from "@/lib/slots";

const bodySchema = z.object({ slotStart: z.string().datetime() });

class AppointmentUnavailableError extends Error {}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireRole(["PATIENT", "ADMIN"]);
  } catch (error) {
    return authErrorResponse(error);
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid appointment time" }, { status: 400 });
  }

  const slotStart = new Date(parsed.data.slotStart);
  const isRealSlot = generateSlots(istDateString(slotStart)).some(
    (slot) => slot.getTime() === slotStart.getTime()
  );
  if (!isRealSlot || slotStart.getTime() <= Date.now()) {
    return NextResponse.json({ error: "That time is not available" }, { status: 400 });
  }

  const { id } = await params;
  try {
    const appointment = await prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: {
          id,
          patientId: user.id,
          status: "BOOKED",
          slotStart: { gt: new Date(Date.now() + CHANGE_CUTOFF_MS) },
        },
        select: { doctorId: true, reason: true },
      });
      if (!current) throw new AppointmentUnavailableError();

      const cancelled = await transaction.appointment.updateMany({
        where: {
          id,
          patientId: user.id,
          status: "BOOKED",
          slotStart: { gt: new Date(Date.now() + CHANGE_CUTOFF_MS) },
        },
        data: { status: "CANCELLED" },
      });
      if (cancelled.count === 0) throw new AppointmentUnavailableError();

      return transaction.appointment.create({
        data: {
          patientId: user.id,
          doctorId: current.doctorId,
          slotStart,
          slotEnd: slotEnd(slotStart),
          reason: current.reason,
        },
        select: { id: true, slotStart: true },
      });
    });

    return NextResponse.json({ ok: true, appointment });
  } catch (error) {
    if (error instanceof AppointmentUnavailableError) {
      return NextResponse.json({ error: "This appointment can no longer be rescheduled" }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Sorry, that slot was just taken. Pick another." }, { status: 409 });
    }
    throw error;
  }
}