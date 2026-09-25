import { pgTable, text, integer, numeric } from "drizzle-orm/pg-core";
import { senators } from "./senators";

export const attendances = pgTable("attendances", {
  id: text("id").primaryKey(), // senatorId + "-" + year
  senatorId: integer("senator_id")
    .notNull()
    .references(() => senators.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  totalSessions: integer("total_sessions").default(0).notNull(),
  attendedSessions: integer("attended_sessions").default(0).notNull(),
  justifiedAbsences: integer("justified_absences").default(0).notNull(),
  unjustifiedAbsences: integer("unjustified_absences").default(0).notNull(),
  attendanceRate: numeric("attendance_rate", { precision: 5, scale: 2 }).default("0.00").notNull(),
});

export type AttendanceInsert = typeof attendances.$inferInsert;
export type AttendanceSelect = typeof attendances.$inferSelect;
