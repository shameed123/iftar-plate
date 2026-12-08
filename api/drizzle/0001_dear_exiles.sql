CREATE TABLE "profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"address" jsonb NOT NULL,
	"time_zone" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listing" ALTER COLUMN "neighborhood_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "pickup_city" text;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "pickup_state" text;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "pickup_zip" text;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "allergen_status" text;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "allergen_selections" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "return_method" text;--> statement-breakpoint
ALTER TABLE "pickup_details" ADD COLUMN "structured_address" jsonb;--> statement-breakpoint
ALTER TABLE "pickup_details" ADD COLUMN "return_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listing_zip" ON "listing" USING btree ("pickup_zip","ends_at");--> statement-breakpoint
ALTER TABLE "listing" ADD CONSTRAINT "listing_return_method_valid" CHECK ("listing"."return_method" in ('door', 'knock'));--> statement-breakpoint
ALTER TABLE "listing" ADD CONSTRAINT "listing_allergen_status_valid" CHECK ("listing"."allergen_status" in ('known', 'unknown'));
--> statement-breakpoint
UPDATE "listing" AS l
SET "pickup_city" = 'Chicago', "pickup_state" = 'IL', "pickup_zip" = area.zip
FROM (VALUES
  ('west-ridge', '60645'), ('rogers-park', '60626'), ('albany-park', '60625'),
  ('edgewater', '60660'), ('lincoln-square', '60625'), ('uptown', '60640')
) AS area(id, zip)
WHERE l."neighborhood_id" = area.id AND l."pickup_zip" IS NULL;
