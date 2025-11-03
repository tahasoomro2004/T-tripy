/*
  Warnings:

  - A unique constraint covering the columns `[tourPackageId,dayNumber]` on the table `TourItineraryDay` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "TourItineraryDay_tourPackageId_dayNumber_key" ON "TourItineraryDay"("tourPackageId", "dayNumber");
