import { pgTable, text, integer, numeric } from "drizzle-orm/pg-core";
import { legislators } from "./legislators";

export const attendances = pgTable("attendances", {
  id: text("id").primaryKey(), // legislatorId + "-" + year
  legislatorId: integer("legislator_id")
    .notNull()
    .references(() => legislators.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  totalSessions: integer("total_sessions").default(0).notNull(),
  attendedSessions: integer("attended_sessions").default(0).notNull(),
  justifiedAbsences: integer("justified_absences").default(0).notNull(),
  unjustifiedAbsences: integer("unjustified_absences").default(0).notNull(),
  attendanceRate: numeric("attendance_rate", { precision: 5, scale: 2 }).default("0.00").notNull(),
});

export type AttendanceInsert = typeof attendances.$inferInsert;
export type AttendanceSelect = typeof attendances.$inferSelect;
