import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const legislators = pgTable(
  "legislators",
  {
    id: serial("id").primaryKey(),
    chamber: text("chamber").notNull().default("SENADO"), // "SENADO" | "CAMARA"
    parlId: integer("parl_id").notNull(),
    slug: text("slug").notNull(),
    firstName: text("first_name").notNull(),
    lastNamePaternal: text("last_name_paternal").notNull(),
    lastNameMaternal: text("last_name_maternal").notNull(),
    fullName: text("full_name").notNull(),
    party: text("party").notNull(),
    region: text("region").notNull(),
    constituency: integer("constituency").notNull(), // Circunscripcion (Senado) o Distrito (Camara)
    communes: text("communes"), // Comunas del distrito (Camara)
    email: text("email"),
    phone: text("phone"),
    curriculumUrl: text("curriculum_url"),
    photoUrl: text("photo_url"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("legislators_chamber_parl_id_idx").on(table.chamber, table.parlId),
    uniqueIndex("legislators_chamber_slug_idx").on(table.chamber, table.slug),
  ]
);

export type LegislatorInsert = typeof legislators.$inferInsert;
export type LegislatorSelect = typeof legislators.$inferSelect;
