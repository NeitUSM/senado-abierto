ALTER TABLE "senators" RENAME TO "legislators";--> statement-breakpoint
ALTER TABLE "senator_metrics" RENAME TO "legislator_metrics";--> statement-breakpoint
ALTER TABLE "bill_authors" RENAME COLUMN "senator_id" TO "legislator_id";--> statement-breakpoint
ALTER TABLE "ballots" RENAME COLUMN "senator_id" TO "legislator_id";--> statement-breakpoint
ALTER TABLE "attendances" RENAME COLUMN "senator_id" TO "legislator_id";--> statement-breakpoint
ALTER TABLE "legislator_metrics" RENAME COLUMN "senator_id" TO "legislator_id";--> statement-breakpoint
ALTER TABLE "legislators" DROP CONSTRAINT "senators_parl_id_unique";--> statement-breakpoint
ALTER TABLE "legislators" DROP CONSTRAINT "senators_slug_unique";--> statement-breakpoint
ALTER TABLE "bill_authors" DROP CONSTRAINT "bill_authors_senator_id_senators_id_fk";
--> statement-breakpoint
ALTER TABLE "votings" DROP CONSTRAINT "votings_bulletin_number_bills_bulletin_number_fk";
--> statement-breakpoint
ALTER TABLE "ballots" DROP CONSTRAINT "ballots_senator_id_senators_id_fk";
--> statement-breakpoint
ALTER TABLE "attendances" DROP CONSTRAINT "attendances_senator_id_senators_id_fk";
--> statement-breakpoint
ALTER TABLE "legislator_metrics" DROP CONSTRAINT "senator_metrics_senator_id_senators_id_fk";
--> statement-breakpoint
ALTER TABLE "votings" ALTER COLUMN "bulletin_number" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "legislators" ADD COLUMN "chamber" text DEFAULT 'SENADO' NOT NULL;--> statement-breakpoint
ALTER TABLE "legislators" ADD COLUMN "communes" text;--> statement-breakpoint
ALTER TABLE "votings" ADD COLUMN "chamber" text DEFAULT 'SENADO' NOT NULL;--> statement-breakpoint
ALTER TABLE "votings" ADD COLUMN "external_id" text;--> statement-breakpoint
ALTER TABLE "bill_authors" ADD CONSTRAINT "bill_authors_legislator_id_legislators_id_fk" FOREIGN KEY ("legislator_id") REFERENCES "public"."legislators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votings" ADD CONSTRAINT "votings_bulletin_number_bills_bulletin_number_fk" FOREIGN KEY ("bulletin_number") REFERENCES "public"."bills"("bulletin_number") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_legislator_id_legislators_id_fk" FOREIGN KEY ("legislator_id") REFERENCES "public"."legislators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_legislator_id_legislators_id_fk" FOREIGN KEY ("legislator_id") REFERENCES "public"."legislators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legislator_metrics" ADD CONSTRAINT "legislator_metrics_legislator_id_legislators_id_fk" FOREIGN KEY ("legislator_id") REFERENCES "public"."legislators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "legislators_chamber_parl_id_idx" ON "legislators" USING btree ("chamber","parl_id");--> statement-breakpoint
CREATE UNIQUE INDEX "legislators_chamber_slug_idx" ON "legislators" USING btree ("chamber","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "bill_authors_bulletin_legislator_idx" ON "bill_authors" USING btree ("bulletin_number","legislator_id");