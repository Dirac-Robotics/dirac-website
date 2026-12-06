CREATE TABLE "waitlist_rate_limits" (
	"bucket" text PRIMARY KEY NOT NULL,
	"hits" integer NOT NULL,
	"resets_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "waitlist_signups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"company" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"notification_sent_at" timestamp with time zone,
	"notification_attempts" integer DEFAULT 0 NOT NULL,
	"notification_after" timestamp with time zone DEFAULT now() NOT NULL,
	"notification_lease" uuid,
	"notification_lease_until" timestamp with time zone,
	"notification_operation_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"notification_resume_state" text,
	"notification_last_error" text,
	CONSTRAINT "waitlist_email_normalized" CHECK ("waitlist_signups"."email" = lower(trim("waitlist_signups"."email")) AND length("waitlist_signups"."email") BETWEEN 3 AND 254),
	CONSTRAINT "waitlist_name_length" CHECK (length("waitlist_signups"."name") BETWEEN 2 AND 100),
	CONSTRAINT "waitlist_company_length" CHECK (length("waitlist_signups"."company") BETWEEN 2 AND 160),
	CONSTRAINT "waitlist_status_valid" CHECK ("waitlist_signups"."status" IN ('pending', 'approved', 'declined')),
	CONSTRAINT "waitlist_attempts_valid" CHECK ("waitlist_signups"."notification_attempts" >= 0)
);
--> statement-breakpoint
CREATE INDEX "waitlist_rate_limit_expiry_idx" ON "waitlist_rate_limits" USING btree ("resets_at");--> statement-breakpoint
CREATE UNIQUE INDEX "waitlist_email_unique" ON "waitlist_signups" USING btree ("email");--> statement-breakpoint
CREATE INDEX "waitlist_notification_due_idx" ON "waitlist_signups" USING btree ("notification_after") WHERE "waitlist_signups"."notification_sent_at" IS NULL;--> statement-breakpoint
CREATE INDEX "waitlist_created_idx" ON "waitlist_signups" USING btree ("created_at" DESC NULLS LAST);