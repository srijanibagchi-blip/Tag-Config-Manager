import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tagsTable = pgTable("tags", {
  id: serial("id").primaryKey(),
  tagName: text("tag_name").notNull(),
  tagIdentifier: text("tag_identifier").notNull().unique(),
  description: text("description"),
  defaultConfig: jsonb("default_config"),
  regionConfigs: jsonb("region_configs").notNull().default([]),
  usersCount: integer("users_count").notNull().default(0),
  status: text("status").notNull().default("DRAFT"),
  rejectionComment: text("rejection_comment"),
  createdBy: text("created_by").default("maker@example.com"),
  updatedBy: text("updated_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTagSchema = createInsertSchema(tagsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tagsTable.$inferSelect;

export const tagUsersTable = pgTable("tag_users", {
  id: serial("id").primaryKey(),
  tagId: integer("tag_id").notNull().references(() => tagsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  mobile: text("mobile"),
  region: text("region").notNull(),
  status: text("status").notNull().default("ACTIVE"),
  addedBy: text("added_by").default("maker@example.com"),
  addedAt: timestamp("added_at").notNull().defaultNow(),
});

export const insertTagUserSchema = createInsertSchema(tagUsersTable).omit({ id: true, addedAt: true });
export type InsertTagUser = z.infer<typeof insertTagUserSchema>;
export type TagUser = typeof tagUsersTable.$inferSelect;

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  name: text("name").notNull(),
  mobile: text("mobile"),
  region: text("region").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
