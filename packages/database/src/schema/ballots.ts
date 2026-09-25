import { pgTable, text, integer } from "drizzle-orm/pg-core";
import { votings } from "./votings";
import { senators } from "./senators";

export const ballots = pgTable("ballots", {
  id: text("id").primaryKey(), // votingId + "-" + senatorId
  votingId: text("voting_id")
    .notNull()
    .references(() => votings.id, { onDelete: "cascade" }),
  senatorId: integer("senator_id")
    .notNull()
    .references(() => senators.id, { onDelete: "cascade" }),
  voteChoice: text("vote_choice").notNull(), // SI, NO, ABSTENCION, PAREO, AUSENTE
});

export type BallotInsert = typeof ballots.$inferInsert;
export type BallotSelect = typeof ballots.$inferSelect;
