import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  hospitalName: z.string().trim().min(3, "Enter the hospital name").max(120),
  city: z.string().trim().min(2, "Enter the city").max(60),
  state: z.string().trim().min(2, "Enter the state").max(60),
  address: z.string().trim().min(5, "Enter the address").max(250),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid phone number"),
  contactName: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const d = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: d.email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(d.password, 12);
  const slug = `${slugify(`${d.hospitalName}-${d.city}`)}-${randomBytes(2).toString("hex")}`;

  try {
    // one nested write: the account and its hospital are created together or not at all
    await prisma.user.create({
      data: {
        name: d.contactName,
        email: d.email,
        passwordHash,
        role: "PATIENT",          // becomes STAFF only after the admin approves the hospital
        requestedRole: "STAFF",
        hospital: {
          create: {
            name: d.hospitalName,
            slug,
            city: d.city,
            state: d.state,
            address: d.address,
            phone: d.phone,
            status: "PENDING",
          },
        },
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "Could not register. Try again." }, { status: 409 });
    }
    throw e;
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}