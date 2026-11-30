/*
  Warnings:

  - Added the required column `hospitalId` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "appointments" RENAME CONSTRAINT "Appointment_pkey" TO "appointments_pkey";

-- AlterTable
ALTER TABLE "doctors" RENAME CONSTRAINT "Doctor_pkey" TO "doctors_pkey";

-- AlterTable
ALTER TABLE "hospitals" RENAME CONSTRAINT "Hospital_pkey" TO "hospitals_pkey";

-- AlterTable
ALTER TABLE "specialties" RENAME CONSTRAINT "Specialty_pkey" TO "specialties_pkey";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "hospitalId" TEXT NOT NULL;
ALTER TABLE "users" RENAME CONSTRAINT "User_pkey" TO "users_pkey";

-- CreateIndex
CREATE INDEX "users_hospitalId_idx" ON "users"("hospitalId");

-- RenameForeignKey
ALTER TABLE "appointments" RENAME CONSTRAINT "Appointment_doctorId_fkey" TO "appointments_doctorId_fkey";

-- RenameForeignKey
ALTER TABLE "appointments" RENAME CONSTRAINT "Appointment_patientId_fkey" TO "appointments_patientId_fkey";

-- RenameForeignKey
ALTER TABLE "doctors" RENAME CONSTRAINT "Doctor_hospitalId_fkey" TO "doctors_hospitalId_fkey";

-- RenameForeignKey
ALTER TABLE "doctors" RENAME CONSTRAINT "Doctor_userId_fkey" TO "doctors_userId_fkey";

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "Appointment_doctorId_slotStart_idx" RENAME TO "appointments_doctorId_slotStart_idx";

-- RenameIndex
ALTER INDEX "Appointment_patientId_idx" RENAME TO "appointments_patientId_idx";

-- RenameIndex
ALTER INDEX "Doctor_hospitalId_idx" RENAME TO "doctors_hospitalId_idx";

-- RenameIndex
ALTER INDEX "Doctor_userId_key" RENAME TO "doctors_userId_key";

-- RenameIndex
ALTER INDEX "Hospital_city_idx" RENAME TO "hospitals_city_idx";

-- RenameIndex
ALTER INDEX "Hospital_slug_key" RENAME TO "hospitals_slug_key";

-- RenameIndex
ALTER INDEX "Specialty_name_key" RENAME TO "specialties_name_key";

-- RenameIndex
ALTER INDEX "User_email_key" RENAME TO "users_email_key";

-- RenameIndex
ALTER INDEX "User_phone_key" RENAME TO "users_phone_key";
