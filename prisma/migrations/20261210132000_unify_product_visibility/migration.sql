BEGIN;

ALTER TABLE "Product" ALTER COLUMN "isAvailable" SET DEFAULT false;

UPDATE "Product"
SET "isAvailable" = false
WHERE "isAvailable" AND NOT "isPublished";

COMMIT;
