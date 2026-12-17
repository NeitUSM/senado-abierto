import { pgTable, text, integer } from "drizzle-orm/pg-core";
import { votings } from "./votings";
import { legislators } from "./legislators";

export const ballots = pgTable("ballots", {
  id: text("id").primaryKey(), // votingId + "_" + legislatorId
  votingId: text("voting_id")
    .notNull()
    .references(() => votings.id, { onDelete: "cascade" }),
  legislatorId: integer("legislator_id")
    .notNull()
    .references(() => legislators.id, { onDelete: "cascade" }),
  voteChoice: text("vote_choice").notNull(), // SI, NO, ABSTENCION, PAREO, AUSENTE
});

export type BallotInsert = typeof ballots.$inferInsert;
export type BallotSelect = typeof ballots.$inferSelect;
