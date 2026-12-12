BEGIN;

ALTER TABLE "Product" ADD COLUMN "slug" TEXT;

CREATE UNIQUE INDEX "Product_restaurantId_slug_key"
  ON "Product" ("restaurantId", "slug");

CREATE FUNCTION next_product_slug(tenant_id TEXT, product_name TEXT)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  base_slug TEXT;
  candidate TEXT;
  suffix INTEGER := 1;
  cyrillic TEXT;
  latin TEXT;
BEGIN
  base_slug := translate(
    normalize(product_name, NFC),
    'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
    'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'
  );

  FOR cyrillic, latin IN
    SELECT * FROM (VALUES
      ('ё', 'yo'), ('ж', 'zh'), ('х', 'kh'), ('ц', 'ts'), ('ч', 'ch'),
      ('ш', 'sh'), ('щ', 'shch'), ('ю', 'yu'), ('я', 'ya')
    ) AS transliteration(source, replacement)
  LOOP
    base_slug := replace(base_slug, cyrillic, latin);
  END LOOP;

  base_slug := translate(
    base_slug,
    'абвгдезийклмнопрстуфыэъь',
    'abvgdeziyklmnoprstufye'
  );
  base_slug := regexp_replace(normalize(base_slug, NFKD), U&'[\0300-\036f]', '', 'g');
  base_slug := trim(BOTH '-' FROM left(regexp_replace(lower(base_slug), '[^a-z0-9]+', '-', 'g'), 80));
  base_slug := coalesce(nullif(base_slug, ''), 'product');

  PERFORM pg_advisory_xact_lock(hashtextextended('product-slug:' || tenant_id, 0));
  candidate := base_slug;
  WHILE EXISTS (
    SELECT 1 FROM "Product" WHERE "restaurantId" = tenant_id AND "slug" = candidate
  ) LOOP
    suffix := suffix + 1;
    candidate := base_slug || '-' || suffix;
  END LOOP;
  RETURN candidate;
END;
$$;

DO $$
DECLARE
  product RECORD;
BEGIN
  FOR product IN
    SELECT "id", "restaurantId", "name" FROM "Product"
    ORDER BY "restaurantId", "createdAt", "id"
  LOOP
    UPDATE "Product" SET "slug" = next_product_slug(product."restaurantId", product."name")
    WHERE "id" = product."id";
  END LOOP;
END;
$$;

ALTER TABLE "Product"
  ALTER COLUMN "slug" SET NOT NULL,
  ALTER COLUMN "slug" SET DEFAULT '',
  ADD CONSTRAINT "Product_slug_format_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

CREATE FUNCTION assign_product_slug() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."slug" = '' THEN
    NEW."slug" := next_product_slug(NEW."restaurantId", NEW."name");
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "Product_assign_slug" BEFORE INSERT ON "Product"
FOR EACH ROW EXECUTE FUNCTION assign_product_slug();

COMMIT;
