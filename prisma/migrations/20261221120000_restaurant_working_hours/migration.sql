ALTER TABLE "Restaurant"
    ADD COLUMN "workingHours" JSONB,
    ADD COLUMN "intervalMinutes" INTEGER NOT NULL DEFAULT 15,
    ADD COLUMN "leadMinutes" INTEGER NOT NULL DEFAULT 30,
    ADD CONSTRAINT "Restaurant_intervalMinutes_check" CHECK ("intervalMinutes" IN (15, 30, 60)),
    ADD CONSTRAINT "Restaurant_leadMinutes_check" CHECK ("leadMinutes" >= 0),
    ADD CONSTRAINT "Restaurant_workingHours_check" CHECK (
        jsonb_typeof("workingHours") = 'array' AND jsonb_array_length("workingHours") = 7
    );
