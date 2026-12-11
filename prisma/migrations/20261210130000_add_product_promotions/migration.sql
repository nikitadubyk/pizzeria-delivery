-- CreateEnum
CREATE TYPE "ProductBadge" AS ENUM ('BEST_PRICE', 'NEW');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "badge" "ProductBadge",
ADD COLUMN     "discountPercent" INTEGER;

ALTER TABLE "Product"
ADD CONSTRAINT "Product_discountPercent_range_check"
CHECK ("discountPercent" BETWEEN 1 AND 100);
