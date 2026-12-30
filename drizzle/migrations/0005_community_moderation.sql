CREATE TYPE "public"."report_reason" AS ENUM('INCORRECT_INFO', 'BROKEN_LINK', 'INAPPROPRIATE_DESCRIPTION', 'NSFW_VIOLATION', 'SPAM', 'HARASSMENT_ABUSE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');--> statement-breakpoint
CREATE TYPE "public"."report_target_type" AS ENUM('REVIEW', 'CATALOG_ITEM');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('PENDING', 'APPROVED', 'HIDDEN', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."submission_kind" AS ENUM('NEW_ENTRY', 'CORRECTION', 'MISSING_METADATA', 'BROKEN_LINK');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CHANGES');--> statement-breakpoint
CREATE TABLE "catalog_rating_aggregates" (
	"catalog_item_id" uuid PRIMARY KEY NOT NULL,
	"approved_review_count" integer DEFAULT 0 NOT NULL,
	"rated_review_count" integer DEFAULT 0 NOT NULL,
	"average_rating" numeric(3, 2),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"catalog_item_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"rating" smallint,
	"title" varchar(140),
	"body" text NOT NULL,
	"status" "review_status" DEFAULT 'PENDING' NOT NULL,
	"moderation_note" varchar(400),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_reviews_rating_range_chk" CHECK ("catalog_reviews"."rating" IS NULL OR ("catalog_reviews"."rating" >= 1 AND "catalog_reviews"."rating" <= 5)),
	CONSTRAINT "catalog_reviews_body_nonempty_chk" CHECK (length(btrim("catalog_reviews"."body")) >= 10)
);
--> statement-breakpoint
CREATE TABLE "catalog_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"submission_kind" "submission_kind" DEFAULT 'NEW_ENTRY' NOT NULL,
	"target_catalog_item_id" uuid,
	"proposed_title" varchar(200) NOT NULL,
	"proposed_slug" varchar(160),
	"content_type" "content_type",
	"official_url" varchar(2048),
	"category_name" varchar(120) NOT NULL,
	"platform_type" varchar(80) NOT NULL,
	"description" text NOT NULL,
	"additional_info" text,
	"status" "submission_status" DEFAULT 'PENDING' NOT NULL,
	"moderation_notes" varchar(600),
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"approved_catalog_item_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_submissions_url_chk" CHECK ("catalog_submissions"."official_url" IS NULL OR "catalog_submissions"."official_url" ~* '^https://')
);
--> statement-breakpoint
CREATE TABLE "content_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_user_id" uuid NOT NULL,
	"target_type" "report_target_type" NOT NULL,
	"target_review_id" uuid,
	"target_catalog_item_id" uuid,
	"reason" "report_reason" NOT NULL,
	"explanation" text,
	"status" "report_status" DEFAULT 'OPEN' NOT NULL,
	"moderation_notes" varchar(600),
	"resolution_summary" varchar(400),
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_reports_single_target_chk" CHECK (("content_reports"."target_review_id" IS NOT NULL) <> ("content_reports"."target_catalog_item_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "moderation_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"actor_role" varchar(24) NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" varchar(80) NOT NULL,
	"action" varchar(64) NOT NULL,
	"reason" varchar(400),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" varchar(48) NOT NULL,
	"title" varchar(160) NOT NULL,
	"message" varchar(500) NOT NULL,
	"link_href" varchar(255),
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_rating_aggregates" ADD CONSTRAINT "catalog_rating_aggregates_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_reviews" ADD CONSTRAINT "catalog_reviews_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_reviews" ADD CONSTRAINT "catalog_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_submissions" ADD CONSTRAINT "catalog_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_submissions" ADD CONSTRAINT "catalog_submissions_target_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("target_catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_submissions" ADD CONSTRAINT "catalog_submissions_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_submissions" ADD CONSTRAINT "catalog_submissions_approved_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("approved_catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_target_review_id_catalog_reviews_id_fk" FOREIGN KEY ("target_review_id") REFERENCES "public"."catalog_reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_target_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("target_catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_reviews_item_user_uidx" ON "catalog_reviews" USING btree ("catalog_item_id","user_id");--> statement-breakpoint
CREATE INDEX "catalog_reviews_item_status_idx" ON "catalog_reviews" USING btree ("catalog_item_id","status","created_at");--> statement-breakpoint
CREATE INDEX "catalog_reviews_user_idx" ON "catalog_reviews" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "catalog_submissions_status_created_idx" ON "catalog_submissions" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "catalog_submissions_user_idx" ON "catalog_submissions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "content_reports_status_created_idx" ON "content_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "content_reports_reporter_idx" ON "content_reports" USING btree ("reporter_user_id");--> statement-breakpoint
CREATE INDEX "moderation_actions_created_idx" ON "moderation_actions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "moderation_actions_target_idx" ON "moderation_actions" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "user_notifications_user_read_idx" ON "user_notifications" USING btree ("user_id","is_read","created_at");