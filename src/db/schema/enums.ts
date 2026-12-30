import { pgEnum } from "drizzle-orm/pg-core";

export const contentTypeEnum = pgEnum("content_type", [
  "ANIME",
  "MANGA",
  "NOVEL",
  "GAME",
]);

export const catalogStatusEnum = pgEnum("catalog_status", [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
]);

export const pricingModelEnum = pgEnum("pricing_model", [
  "FREE",
  "PAID",
  "FREE_TO_PLAY",
  "FREEMIUM",
  "SUBSCRIPTION",
  "MIXED",
]);

export const registrationRequirementEnum = pgEnum(
  "registration_requirement",
  ["NOT_REQUIRED", "OPTIONAL", "REQUIRED"],
);

export const verificationStatusEnum = pgEnum("verification_status", [
  "ILLUSTRATIVE",
  "PENDING",
  "VERIFIED",
  "NEEDS_REVIEW",
]);

export const playModeEnum = pgEnum("play_mode", [
  "SINGLE_PLAYER",
  "MULTIPLAYER",
  "BOTH",
]);

export const platformTypeEnum = pgEnum("platform_type", [
  "WEB",
  "MOBILE",
  "DESKTOP",
  "CONSOLE",
  "BROWSER",
  "E_READER",
]);

export const collectionStatusEnum = pgEnum("collection_status", [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
]);

export const editorialSectionEnum = pgEnum("editorial_section", [
  "FEATURED_DISCOVERIES",
  "TRENDING_EDITORIAL",
  "NEW_DISCOVERIES",
  "CURATED_COLLECTIONS",
]);

export const userRoleEnum = pgEnum("user_role", [
  "USER",
  "MODERATOR",
  "ADMIN",
  "OWNER",
]);

export const userStatusEnum = pgEnum("user_status", [
  "ACTIVE",
  "SUSPENDED",
  "DISABLED",
]);

export type ContentType = (typeof contentTypeEnum.enumValues)[number];
export type CatalogStatus = (typeof catalogStatusEnum.enumValues)[number];
export type PricingModelDb = (typeof pricingModelEnum.enumValues)[number];
export type RegistrationRequirementDb =
  (typeof registrationRequirementEnum.enumValues)[number];
export type VerificationStatusDb =
  (typeof verificationStatusEnum.enumValues)[number];
export type PlayModeDb = (typeof playModeEnum.enumValues)[number];
export type PlatformTypeDb = (typeof platformTypeEnum.enumValues)[number];
export type CollectionStatusDb = (typeof collectionStatusEnum.enumValues)[number];
export type EditorialSectionKey =
  (typeof editorialSectionEnum.enumValues)[number];
export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type UserStatus = (typeof userStatusEnum.enumValues)[number];
