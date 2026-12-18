CREATE TABLE "Cart" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "customerId" TEXT,
    "guestTokenHash" TEXT,
    "expiresAt" TIMESTAMP(3),
    "items" JSONB NOT NULL,

    CONSTRAINT "Cart_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Cart_owner" CHECK (
        ("customerId" IS NOT NULL AND "guestTokenHash" IS NULL AND "expiresAt" IS NULL)
        OR ("customerId" IS NULL AND "guestTokenHash" IS NOT NULL AND "expiresAt" IS NOT NULL)
    ),
    CONSTRAINT "Cart_items_array" CHECK (jsonb_typeof("items") = 'array')
);

CREATE INDEX "Cart_expiresAt_idx" ON "Cart"("expiresAt");
CREATE UNIQUE INDEX "Cart_restaurantId_customerId_key" ON "Cart"("restaurantId", "customerId");
CREATE UNIQUE INDEX "Cart_restaurantId_guestTokenHash_key" ON "Cart"("restaurantId", "guestTokenHash");

ALTER TABLE "Cart" ADD CONSTRAINT "Cart_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_restaurantId_customerId_fkey" FOREIGN KEY ("restaurantId", "customerId") REFERENCES "Customer"("restaurantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
