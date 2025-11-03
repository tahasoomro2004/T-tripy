-- AlterTable
ALTER TABLE "TourPackage" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "TourVariation" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "tourPackageId" TEXT NOT NULL,

    CONSTRAINT "TourVariation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TourVariation_tourPackageId_idx" ON "TourVariation"("tourPackageId");

-- AddForeignKey
ALTER TABLE "TourVariation" ADD CONSTRAINT "TourVariation_tourPackageId_fkey" FOREIGN KEY ("tourPackageId") REFERENCES "TourPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
