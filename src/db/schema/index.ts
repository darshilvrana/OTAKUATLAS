import { relations } from "drizzle-orm";
import { auditLogs } from "./audit-logs";
import { accounts, sessions, users } from "./auth";
import { catalogItems } from "./catalog-items";
import { catalogItemCategories, categories } from "./categories";
import {
  catalogRatingAggregates,
  catalogReviews,
  catalogSubmissions,
  contentReports,
  moderationActions,
  userNotifications,
} from "./community";
import { collectionItems, collections } from "./collections";
import { editorialPlacements } from "./editorial";
import { catalogItemPlatforms, platforms } from "./platforms";
import {
  catalogItemRelations,
  userBookmarks,
  userPreferences,
} from "./recommendations";
import { catalogItemGenres, catalogItemTags, genres, tags } from "./tags";

export * from "./enums";
export * from "./auth";
export * from "./audit-logs";
export * from "./community";
export * from "./recommendations";
export * from "./catalog-items";
export * from "./categories";
export * from "./tags";
export * from "./platforms";
export * from "./collections";
export * from "./editorial";

export const catalogItemsRelations = relations(catalogItems, ({ many }) => ({
  categories: many(catalogItemCategories),
  tags: many(catalogItemTags),
  genres: many(catalogItemGenres),
  platforms: many(catalogItemPlatforms),
  collectionEntries: many(collectionItems),
  editorialPlacements: many(editorialPlacements),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "category_hierarchy",
  }),
  children: many(categories, { relationName: "category_hierarchy" }),
  items: many(catalogItemCategories),
}));

export const catalogItemCategoriesRelations = relations(
  catalogItemCategories,
  ({ one }) => ({
    catalogItem: one(catalogItems, {
      fields: [catalogItemCategories.catalogItemId],
      references: [catalogItems.id],
    }),
    category: one(categories, {
      fields: [catalogItemCategories.categoryId],
      references: [categories.id],
    }),
  }),
);

export const tagsRelations = relations(tags, ({ many }) => ({
  items: many(catalogItemTags),
}));

export const catalogItemTagsRelations = relations(catalogItemTags, ({ one }) => ({
  catalogItem: one(catalogItems, {
    fields: [catalogItemTags.catalogItemId],
    references: [catalogItems.id],
  }),
  tag: one(tags, {
    fields: [catalogItemTags.tagId],
    references: [tags.id],
  }),
}));

export const genresRelations = relations(genres, ({ many }) => ({
  items: many(catalogItemGenres),
}));

export const catalogItemGenresRelations = relations(
  catalogItemGenres,
  ({ one }) => ({
    catalogItem: one(catalogItems, {
      fields: [catalogItemGenres.catalogItemId],
      references: [catalogItems.id],
    }),
    genre: one(genres, {
      fields: [catalogItemGenres.genreId],
      references: [genres.id],
    }),
  }),
);

export const platformsRelations = relations(platforms, ({ many }) => ({
  items: many(catalogItemPlatforms),
}));

export const catalogItemPlatformsRelations = relations(
  catalogItemPlatforms,
  ({ one }) => ({
    catalogItem: one(catalogItems, {
      fields: [catalogItemPlatforms.catalogItemId],
      references: [catalogItems.id],
    }),
    platform: one(platforms, {
      fields: [catalogItemPlatforms.platformId],
      references: [platforms.id],
    }),
  }),
);

export const collectionsRelations = relations(collections, ({ many }) => ({
  entries: many(collectionItems),
  editorialPlacements: many(editorialPlacements),
}));

export const collectionItemsRelations = relations(
  collectionItems,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionItems.collectionId],
      references: [collections.id],
    }),
    catalogItem: one(catalogItems, {
      fields: [collectionItems.catalogItemId],
      references: [catalogItems.id],
    }),
  }),
);

export const editorialPlacementsRelations = relations(
  editorialPlacements,
  ({ one }) => ({
    catalogItem: one(catalogItems, {
      fields: [editorialPlacements.catalogItemId],
      references: [catalogItems.id],
    }),
    collection: one(collections, {
      fields: [editorialPlacements.collectionId],
      references: [collections.id],
    }),
  }),
);

export const usersRelations = relations(users, ({ one, many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  auditLogs: many(auditLogs),
  bookmarks: many(userBookmarks),
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId],
  }),
}));

export const userBookmarksRelations = relations(userBookmarks, ({ one }) => ({
  user: one(users, {
    fields: [userBookmarks.userId],
    references: [users.id],
  }),
  catalogItem: one(catalogItems, {
    fields: [userBookmarks.catalogItemId],
    references: [catalogItems.id],
  }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
}));

export const catalogItemRelationsDef = relations(catalogItemRelations, ({ one }) => ({
  source: one(catalogItems, {
    fields: [catalogItemRelations.sourceItemId],
    references: [catalogItems.id],
    relationName: "relation_source",
  }),
  target: one(catalogItems, {
    fields: [catalogItemRelations.targetItemId],
    references: [catalogItems.id],
    relationName: "relation_target",
  }),
}));

export const catalogReviewsRelations = relations(catalogReviews, ({ one, many }) => ({
  catalogItem: one(catalogItems, {
    fields: [catalogReviews.catalogItemId],
    references: [catalogItems.id],
  }),
  user: one(users, {
    fields: [catalogReviews.userId],
    references: [users.id],
  }),
  reports: many(contentReports),
}));

export const catalogRatingAggregatesRelations = relations(
  catalogRatingAggregates,
  ({ one }) => ({
    catalogItem: one(catalogItems, {
      fields: [catalogRatingAggregates.catalogItemId],
      references: [catalogItems.id],
    }),
  }),
);

export const catalogSubmissionsRelations = relations(catalogSubmissions, ({ one }) => ({
  user: one(users, {
    fields: [catalogSubmissions.userId],
    references: [users.id],
  }),
  targetCatalogItem: one(catalogItems, {
    fields: [catalogSubmissions.targetCatalogItemId],
    references: [catalogItems.id],
  }),
}));

export const contentReportsRelations = relations(contentReports, ({ one }) => ({
  reporter: one(users, {
    fields: [contentReports.reporterUserId],
    references: [users.id],
  }),
  targetReview: one(catalogReviews, {
    fields: [contentReports.targetReviewId],
    references: [catalogReviews.id],
  }),
  targetCatalogItem: one(catalogItems, {
    fields: [contentReports.targetCatalogItemId],
    references: [catalogItems.id],
  }),
}));

export const moderationActionsRelations = relations(moderationActions, ({ one }) => ({
  actor: one(users, {
    fields: [moderationActions.actorId],
    references: [users.id],
  }),
}));

export const userNotificationsRelations = relations(userNotifications, ({ one }) => ({
  user: one(users, {
    fields: [userNotifications.userId],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, {
    fields: [auditLogs.actorId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));
