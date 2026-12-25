CREATE TYPE "PaymentMethod" AS ENUM ('cash', 'card');

ALTER TABLE "Restaurant"
    ADD COLUMN "city" TEXT,
    ADD COLUMN "address" TEXT,
    ADD COLUMN "longitude" DOUBLE PRECISION,
    ADD COLUMN "latitude" DOUBLE PRECISION,
    ADD COLUMN "phone" TEXT,
    ADD COLUMN "addressComment" TEXT,
    ADD COLUMN "deliveryEnabled" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "pickupEnabled" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "paymentMethods" "PaymentMethod"[] NOT NULL DEFAULT ARRAY['cash', 'card']::"PaymentMethod"[],
    ADD CONSTRAINT "Restaurant_coordinates_check" CHECK (
        ("longitude" IS NULL) = ("latitude" IS NULL)
        AND "longitude" BETWEEN -180 AND 180 AND "latitude" BETWEEN -90 AND 90
    ),
    ADD CONSTRAINT "Restaurant_paymentMethods_check" CHECK (
        cardinality("paymentMethods") > 0 AND array_position("paymentMethods", NULL) IS NULL
    );
