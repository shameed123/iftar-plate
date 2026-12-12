CREATE TABLE "sponsorship" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"sponsor_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"request_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sponsorship_quantity_positive" CHECK ("sponsorship"."quantity" > 0),
	CONSTRAINT "sponsorship_price_valid" CHECK ("sponsorship"."price_cents" between 1 and 99999)
);
--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "restaurant_name" text;--> statement-breakpoint
ALTER TABLE "listing" ADD COLUMN "price_cents" integer;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "restaurant_name" text;--> statement-breakpoint
ALTER TABLE "sponsorship" ADD CONSTRAINT "sponsorship_listing_id_listing_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listing"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sponsorship" ADD CONSTRAINT "sponsorship_sponsor_id_user_id_fk" FOREIGN KEY ("sponsor_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sponsorship_request" ON "sponsorship" USING btree ("sponsor_id","request_key");--> statement-breakpoint
CREATE INDEX "sponsorship_listing" ON "sponsorship" USING btree ("listing_id");--> statement-breakpoint
ALTER TABLE "listing" ADD CONSTRAINT "listing_restaurant_price_valid" CHECK (("listing"."restaurant_name" is null and "listing"."price_cents" is null) or ("listing"."restaurant_name" is not null and "listing"."price_cents" is not null and "listing"."price_cents" between 1 and 99999));