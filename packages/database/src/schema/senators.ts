import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const senators = pgTable("senators", {
  id: serial("id").primaryKey(),
  parlId: integer("parl_id").notNull().unique(),
  slug: text("slug").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastNamePaternal: text("last_name_paternal").notNull(),
  lastNameMaternal: text("last_name_maternal").notNull(),
  fullName: text("full_name").notNull(),
  party: text("party").notNull(),
  region: text("region").notNull(),
  constituency: integer("constituency").notNull(),
  email: text("email"),
  phone: text("phone"),
  curriculumUrl: text("curriculum_url"),
  photoUrl: text("photo_url"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type SenatorInsert = typeof senators.$inferInsert;
export type SenatorSelect = typeof senators.$inferSelect;
