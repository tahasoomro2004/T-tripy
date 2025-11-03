/*
  Warnings:

  - You are about to drop the `TourItinerary` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('ACTIVITY', 'MEAL', 'TRANSPORT', 'HOTEL', 'NOTE');

-- DropForeignKey
ALTER TABLE "public"."TourItinerary" DROP CONSTRAINT "TourItinerary_tourPackageId_fkey";

-- DropTable
DROP TABLE "public"."TourItinerary";

-- CreateTable
CREATE TABLE "TourItineraryDay" (
    "id" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "tourPackageId" TEXT NOT NULL,

    CONSTRAINT "TourItineraryDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItineraryEvent" (
    "id" TEXT NOT NULL,
    "startTime" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "eventType" "EventType" NOT NULL DEFAULT 'ACTIVITY',
    "eventData" JSONB,
    "dayId" TEXT NOT NULL,

    CONSTRAINT "ItineraryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TourItineraryDay_tourPackageId_idx" ON "TourItineraryDay"("tourPackageId");

-- CreateIndex
CREATE INDEX "ItineraryEvent_dayId_idx" ON "ItineraryEvent"("dayId");

-- AddForeignKey
ALTER TABLE "TourItineraryDay" ADD CONSTRAINT "TourItineraryDay_tourPackageId_fkey" FOREIGN KEY ("tourPackageId") REFERENCES "TourPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryEvent" ADD CONSTRAINT "ItineraryEvent_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "TourItineraryDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;
