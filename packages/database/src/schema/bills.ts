import { pgTable, text, integer, timestamp, serial, uniqueIndex } from "drizzle-orm/pg-core";
import { legislators } from "./legislators";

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

export const billAuthors = pgTable(
  "bill_authors",
  {
    id: serial("id").primaryKey(),
    bulletinNumber: text("bulletin_number")
      .notNull()
      .references(() => bills.bulletinNumber, { onDelete: "cascade" }),
    legislatorId: integer("legislator_id")
      .notNull()
      .references(() => legislators.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("bill_authors_bulletin_legislator_idx").on(table.bulletinNumber, table.legislatorId),
  ]
);

export type BillInsert = typeof bills.$inferInsert;
export type BillSelect = typeof bills.$inferSelect;
