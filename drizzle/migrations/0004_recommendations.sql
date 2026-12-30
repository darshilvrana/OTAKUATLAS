CREATE TABLE "catalog_item_relations" (
	"source_item_id" uuid NOT NULL,
	"target_item_id" uuid NOT NULL,
	"relation_type" varchar(32) DEFAULT 'RELATED' NOT NULL,
	"note" varchar(240),
	"is_editorial" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_item_relations_pk" PRIMARY KEY("source_item_id","target_item_id"),
	CONSTRAINT "catalog_item_relations_no_self_chk" CHECK ("catalog_item_relations"."source_item_id" <> "catalog_item_relations"."target_item_id")
);
--> statement-breakpoint
CREATE TABLE "user_bookmarks" (
	"user_id" uuid NOT NULL,
	"catalog_item_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_bookmarks_pk" PRIMARY KEY("user_id","catalog_item_id")
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"personalization_enabled" boolean DEFAULT true NOT NULL,
	"preferred_content_types" text[] DEFAULT '{}'::text[] NOT NULL,
	"preferred_category_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"preferred_genre_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"preferred_tag_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"preferred_platform_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_item_relations" ADD CONSTRAINT "catalog_item_relations_source_item_id_catalog_items_id_fk" FOREIGN KEY ("source_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_relations" ADD CONSTRAINT "catalog_item_relations_target_item_id_catalog_items_id_fk" FOREIGN KEY ("target_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_bookmarks" ADD CONSTRAINT "user_bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_bookmarks" ADD CONSTRAINT "user_bookmarks_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_item_relations_target_idx" ON "catalog_item_relations" USING btree ("target_item_id");--> statement-breakpoint
CREATE INDEX "user_bookmarks_item_idx" ON "user_bookmarks" USING btree ("catalog_item_id");--> statement-breakpoint
CREATE INDEX "user_bookmarks_user_created_idx" ON "user_bookmarks" USING btree ("user_id","created_at");