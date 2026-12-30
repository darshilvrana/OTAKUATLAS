CREATE TYPE "public"."catalog_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."collection_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."content_type" AS ENUM('ANIME', 'MANGA', 'NOVEL', 'GAME');--> statement-breakpoint
CREATE TYPE "public"."editorial_section" AS ENUM('FEATURED_DISCOVERIES', 'TRENDING_EDITORIAL', 'NEW_DISCOVERIES', 'CURATED_COLLECTIONS');--> statement-breakpoint
CREATE TYPE "public"."platform_type" AS ENUM('WEB', 'MOBILE', 'DESKTOP', 'CONSOLE', 'BROWSER', 'E_READER');--> statement-breakpoint
CREATE TYPE "public"."play_mode" AS ENUM('SINGLE_PLAYER', 'MULTIPLAYER', 'BOTH');--> statement-breakpoint
CREATE TYPE "public"."pricing_model" AS ENUM('FREE', 'PAID', 'FREE_TO_PLAY', 'FREEMIUM', 'SUBSCRIPTION', 'MIXED');--> statement-breakpoint
CREATE TYPE "public"."registration_requirement" AS ENUM('NOT_REQUIRED', 'OPTIONAL', 'REQUIRED');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('ILLUSTRATIVE', 'PENDING', 'VERIFIED', 'NEEDS_REVIEW');--> statement-breakpoint
CREATE TABLE "catalog_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(200) NOT NULL,
	"alternative_titles" text[] DEFAULT '{}'::text[] NOT NULL,
	"short_description" varchar(320) NOT NULL,
	"description" text NOT NULL,
	"content_type" "content_type" NOT NULL,
	"status" "catalog_status" DEFAULT 'DRAFT' NOT NULL,
	"pricing_model" "pricing_model" DEFAULT 'FREE' NOT NULL,
	"registration_required" "registration_requirement" DEFAULT 'OPTIONAL' NOT NULL,
	"play_mode" "play_mode",
	"verification_status" "verification_status" DEFAULT 'ILLUSTRATIVE' NOT NULL,
	"monogram" varchar(4) DEFAULT 'OA' NOT NULL,
	"accent" varchar(20) DEFAULT 'cyan' NOT NULL,
	"subcategory" varchar(80) NOT NULL,
	"supported_languages" text[] DEFAULT '{}'::text[] NOT NULL,
	"features" text[] DEFAULT '{}'::text[] NOT NULL,
	"limitations" text[] DEFAULT '{}'::text[] NOT NULL,
	"cover_image_url" varchar(512),
	"banner_image_url" varchar(512),
	"primary_external_url" varchar(2048),
	"official_website_url" varchar(2048),
	"is_fixture" boolean DEFAULT false NOT NULL,
	"release_date" date,
	"publication_date" date,
	"last_checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "catalog_items_slug_unique" UNIQUE("slug"),
	CONSTRAINT "catalog_items_slug_format_chk" CHECK ("catalog_items"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
	CONSTRAINT "catalog_items_title_nonempty_chk" CHECK (length(btrim("catalog_items"."title")) >= 2),
	CONSTRAINT "catalog_items_primary_url_chk" CHECK ("catalog_items"."primary_external_url" IS NULL OR "catalog_items"."primary_external_url" ~* '^https?://'),
	CONSTRAINT "catalog_items_official_url_chk" CHECK ("catalog_items"."official_website_url" IS NULL OR "catalog_items"."official_website_url" ~* '^https?://')
);
--> statement-breakpoint
CREATE TABLE "catalog_item_categories" (
	"catalog_item_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_item_categories_pk" PRIMARY KEY("catalog_item_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(140) NOT NULL,
	"description" text NOT NULL,
	"icon" varchar(48) DEFAULT 'compass' NOT NULL,
	"group_name" varchar(64) NOT NULL,
	"accent" varchar(20) DEFAULT 'cyan' NOT NULL,
	"href" varchar(255) DEFAULT '/explore' NOT NULL,
	"parent_id" uuid,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "categories_slug_format_chk" CHECK ("categories"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
	CONSTRAINT "categories_no_self_parent_chk" CHECK ("categories"."parent_id" IS NULL OR "categories"."parent_id" <> "categories"."id")
);
--> statement-breakpoint
CREATE TABLE "catalog_item_genres" (
	"catalog_item_id" uuid NOT NULL,
	"genre_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_item_genres_pk" PRIMARY KEY("catalog_item_id","genre_id")
);
--> statement-breakpoint
CREATE TABLE "catalog_item_tags" (
	"catalog_item_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_item_tags_pk" PRIMARY KEY("catalog_item_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "genres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genres_slug_unique" UNIQUE("slug"),
	CONSTRAINT "genres_slug_format_chk" CHECK ("genres"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tags_slug_unique" UNIQUE("slug"),
	CONSTRAINT "tags_slug_format_chk" CHECK ("tags"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "catalog_item_platforms" (
	"catalog_item_id" uuid NOT NULL,
	"platform_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_item_platforms_pk" PRIMARY KEY("catalog_item_id","platform_id")
);
--> statement-breakpoint
CREATE TABLE "platforms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"platform_type" "platform_type" NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platforms_slug_unique" UNIQUE("slug"),
	CONSTRAINT "platforms_slug_format_chk" CHECK ("platforms"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "collection_items" (
	"collection_id" uuid NOT NULL,
	"catalog_item_id" uuid NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_items_pk" PRIMARY KEY("collection_id","catalog_item_id")
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"category_label" varchar(80) NOT NULL,
	"realm" varchar(32) DEFAULT 'anime' NOT NULL,
	"cover_image_url" varchar(512),
	"cover_alt" varchar(280),
	"accent" varchar(20) DEFAULT 'cyan' NOT NULL,
	"focus_tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"target_href" varchar(255) DEFAULT '/explore' NOT NULL,
	"status" "collection_status" DEFAULT 'DRAFT' NOT NULL,
	"is_fixture" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "collections_slug_unique" UNIQUE("slug"),
	CONSTRAINT "collections_slug_format_chk" CHECK ("collections"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "editorial_placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section_key" "editorial_section" NOT NULL,
	"catalog_item_id" uuid,
	"collection_id" uuid,
	"title_override" varchar(200),
	"summary_override" varchar(400),
	"is_editorial_curation" boolean DEFAULT true NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "editorial_single_target_chk" CHECK (("editorial_placements"."catalog_item_id" IS NOT NULL) <> ("editorial_placements"."collection_id" IS NOT NULL)),
	CONSTRAINT "editorial_schedule_window_chk" CHECK ("editorial_placements"."ends_at" IS NULL OR "editorial_placements"."starts_at" IS NULL OR "editorial_placements"."ends_at" > "editorial_placements"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "catalog_item_categories" ADD CONSTRAINT "catalog_item_categories_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_categories" ADD CONSTRAINT "catalog_item_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_genres" ADD CONSTRAINT "catalog_item_genres_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_genres" ADD CONSTRAINT "catalog_item_genres_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_tags" ADD CONSTRAINT "catalog_item_tags_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_tags" ADD CONSTRAINT "catalog_item_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_platforms" ADD CONSTRAINT "catalog_item_platforms_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_platforms" ADD CONSTRAINT "catalog_item_platforms_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_placements" ADD CONSTRAINT "editorial_placements_catalog_item_id_catalog_items_id_fk" FOREIGN KEY ("catalog_item_id") REFERENCES "public"."catalog_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_placements" ADD CONSTRAINT "editorial_placements_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_items_title_idx" ON "catalog_items" USING btree ("title");--> statement-breakpoint
CREATE INDEX "catalog_items_content_type_idx" ON "catalog_items" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "catalog_items_status_idx" ON "catalog_items" USING btree ("status");--> statement-breakpoint
CREATE INDEX "catalog_items_status_type_pub_idx" ON "catalog_items" USING btree ("status","content_type","published_at");--> statement-breakpoint
CREATE INDEX "catalog_items_release_date_idx" ON "catalog_items" USING btree ("release_date");--> statement-breakpoint
CREATE INDEX "catalog_items_publication_date_idx" ON "catalog_items" USING btree ("publication_date");--> statement-breakpoint
CREATE INDEX "catalog_item_categories_category_idx" ON "catalog_item_categories" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "categories_active_order_idx" ON "categories" USING btree ("is_active","display_order");--> statement-breakpoint
CREATE INDEX "categories_group_idx" ON "categories" USING btree ("group_name");--> statement-breakpoint
CREATE INDEX "catalog_item_genres_genre_idx" ON "catalog_item_genres" USING btree ("genre_id");--> statement-breakpoint
CREATE INDEX "catalog_item_tags_tag_idx" ON "catalog_item_tags" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "genres_name_idx" ON "genres" USING btree ("name");--> statement-breakpoint
CREATE INDEX "tags_name_idx" ON "tags" USING btree ("name");--> statement-breakpoint
CREATE INDEX "catalog_item_platforms_platform_idx" ON "catalog_item_platforms" USING btree ("platform_id");--> statement-breakpoint
CREATE INDEX "platforms_type_idx" ON "platforms" USING btree ("platform_type");--> statement-breakpoint
CREATE INDEX "collection_items_order_idx" ON "collection_items" USING btree ("collection_id","display_order");--> statement-breakpoint
CREATE INDEX "collection_items_catalog_item_idx" ON "collection_items" USING btree ("catalog_item_id");--> statement-breakpoint
CREATE INDEX "collections_status_order_idx" ON "collections" USING btree ("status","display_order");--> statement-breakpoint
CREATE INDEX "collections_realm_idx" ON "collections" USING btree ("realm");--> statement-breakpoint
CREATE INDEX "editorial_section_active_order_idx" ON "editorial_placements" USING btree ("section_key","is_active","display_order");