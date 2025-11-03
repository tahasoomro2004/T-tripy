/*
  Warnings:

  - You are about to drop the `TourCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TourPackageCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TourVariation` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."TourPackageCategory" DROP CONSTRAINT "TourPackageCategory_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "public"."TourPackageCategory" DROP CONSTRAINT "TourPackageCategory_tourPackageId_fkey";

-- DropForeignKey
ALTER TABLE "public"."TourVariation" DROP CONSTRAINT "TourVariation_tourPackageId_fkey";

-- AlterTable
ALTER TABLE "TourPackage" ADD COLUMN     "categories" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropTable
DROP TABLE "public"."TourCategory";

-- DropTable
DROP TABLE "public"."TourPackageCategory";

-- DropTable
DROP TABLE "public"."TourVariation";
