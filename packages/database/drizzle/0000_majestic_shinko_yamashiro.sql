CREATE TABLE "senators" (
	"id" serial PRIMARY KEY NOT NULL,
	"parl_id" integer NOT NULL,
	"slug" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name_paternal" text NOT NULL,
	"last_name_maternal" text NOT NULL,
	"full_name" text NOT NULL,
	"party" text NOT NULL,
	"region" text NOT NULL,
	"constituency" integer NOT NULL,
	"email" text,
	"phone" text,
	"curriculum_url" text,
	"photo_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "senators_parl_id_unique" UNIQUE("parl_id"),
	CONSTRAINT "senators_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "bill_authors" (
	"id" serial PRIMARY KEY NOT NULL,
	"bulletin_number" text NOT NULL,
	"senator_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"bulletin_number" text PRIMARY KEY NOT NULL,
	"bulletin_raw" integer NOT NULL,
	"title" text NOT NULL,
	"entry_date" text,
	"initiative_type" text NOT NULL,
	"origin_chamber" text,
	"current_urgency" text,
	"current_stage" text,
	"current_status" text,
	"document_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votings" (
	"id" text PRIMARY KEY NOT NULL,
	"bulletin_number" text NOT NULL,
	"voting_date" text NOT NULL,
	"session_number" text NOT NULL,
	"subject" text NOT NULL,
	"votes_yes" integer DEFAULT 0 NOT NULL,
	"votes_no" integer DEFAULT 0 NOT NULL,
	"votes_abstain" integer DEFAULT 0 NOT NULL,
	"votes_pair" integer DEFAULT 0 NOT NULL,
	"quorum" text,
	"voting_type" text,
	"stage" text,
	"result" text
);
--> statement-breakpoint
CREATE TABLE "ballots" (
	"id" text PRIMARY KEY NOT NULL,
	"voting_id" text NOT NULL,
	"senator_id" integer NOT NULL,
	"vote_choice" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendances" (
	"id" text PRIMARY KEY NOT NULL,
	"senator_id" integer NOT NULL,
	"year" integer NOT NULL,
	"total_sessions" integer DEFAULT 0 NOT NULL,
	"attended_sessions" integer DEFAULT 0 NOT NULL,
	"justified_absences" integer DEFAULT 0 NOT NULL,
	"unjustified_absences" integer DEFAULT 0 NOT NULL,
	"attendance_rate" numeric(5, 2) DEFAULT '0.00' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "senator_metrics" (
	"senator_id" integer PRIMARY KEY NOT NULL,
	"attendance_rate_avg" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"total_bills_authored" integer DEFAULT 0 NOT NULL,
	"total_bills_passed" integer DEFAULT 0 NOT NULL,
	"legislative_effectiveness" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"total_votes_cast" integer DEFAULT 0 NOT NULL,
	"votes_yes_count" integer DEFAULT 0 NOT NULL,
	"votes_no_count" integer DEFAULT 0 NOT NULL,
	"votes_abstain_count" integer DEFAULT 0 NOT NULL,
	"votes_pair_count" integer DEFAULT 0 NOT NULL,
	"votes_absent_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bill_authors" ADD CONSTRAINT "bill_authors_bulletin_number_bills_bulletin_number_fk" FOREIGN KEY ("bulletin_number") REFERENCES "public"."bills"("bulletin_number") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_authors" ADD CONSTRAINT "bill_authors_senator_id_senators_id_fk" FOREIGN KEY ("senator_id") REFERENCES "public"."senators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votings" ADD CONSTRAINT "votings_bulletin_number_bills_bulletin_number_fk" FOREIGN KEY ("bulletin_number") REFERENCES "public"."bills"("bulletin_number") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_voting_id_votings_id_fk" FOREIGN KEY ("voting_id") REFERENCES "public"."votings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_senator_id_senators_id_fk" FOREIGN KEY ("senator_id") REFERENCES "public"."senators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_senator_id_senators_id_fk" FOREIGN KEY ("senator_id") REFERENCES "public"."senators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "senator_metrics" ADD CONSTRAINT "senator_metrics_senator_id_senators_id_fk" FOREIGN KEY ("senator_id") REFERENCES "public"."senators"("id") ON DELETE cascade ON UPDATE no action;