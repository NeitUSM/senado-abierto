import { pgTable, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { legislators } from "./legislators";

export const legislatorMetrics = pgTable("legislator_metrics", {
  legislatorId: integer("legislator_id")
    .primaryKey()
    .references(() => legislators.id, { onDelete: "cascade" }),
  attendanceRateAvg: numeric("attendance_rate_avg", { precision: 5, scale: 2 }).default("0.00").notNull(),
  totalBillsAuthored: integer("total_bills_authored").default(0).notNull(),
  totalBillsPassed: integer("total_bills_passed").default(0).notNull(),
  legislativeEffectiveness: numeric("legislative_effectiveness", { precision: 5, scale: 2 }).default("0.00").notNull(),
  totalVotesCast: integer("total_votes_cast").default(0).notNull(),
  votesYesCount: integer("votes_yes_count").default(0).notNull(),
  votesNoCount: integer("votes_no_count").default(0).notNull(),
  votesAbstainCount: integer("votes_abstain_count").default(0).notNull(),
  votesPairCount: integer("votes_pair_count").default(0).notNull(),
  votesAbsentCount: integer("votes_absent_count").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type LegislatorMetricsInsert = typeof legislatorMetrics.$inferInsert;
export type LegislatorMetricsSelect = typeof legislatorMetrics.$inferSelect;
