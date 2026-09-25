import { pgTable, text, integer, timestamp, serial } from "drizzle-orm/pg-core";
import { senators } from "./senators";

export const bills = pgTable("bills", {
  bulletinNumber: text("bulletin_number").primaryKey(), // ej: "14838-03"
  bulletinRaw: integer("bulletin_raw").notNull(),       // ej: 14838
  title: text("title").notNull(),
  entryDate: text("entry_date"),
  initiativeType: text("initiative_type").notNull(),     // Mocion, Mensaje
  originChamber: text("origin_chamber"),
  currentUrgency: text("current_urgency"),
  currentStage: text("current_stage"),
  currentStatus: text("current_status"),
  documentUrl: text("document_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const billAuthors = pgTable("bill_authors", {
  id: serial("id").primaryKey(),
  bulletinNumber: text("bulletin_number")
    .notNull()
    .references(() => bills.bulletinNumber, { onDelete: "cascade" }),
  senatorId: integer("senator_id")
    .notNull()
    .references(() => senators.id, { onDelete: "cascade" }),
});

export type BillInsert = typeof bills.$inferInsert;
export type BillSelect = typeof bills.$inferSelect;
