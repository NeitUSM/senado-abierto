import { pgTable, text, integer } from "drizzle-orm/pg-core";
import { bills } from "./bills";

export const votings = pgTable("votings", {
  id: text("id").primaryKey(), // Hash o identificador unico compuesto
  chamber: text("chamber").notNull().default("SENADO"), // "SENADO" | "CAMARA"
  externalId: text("external_id"), // ID oficial en OpenData (ej. Votacion.Id de Camara)
  bulletinNumber: text("bulletin_number").references(() => bills.bulletinNumber, {
    onDelete: "set null",
  }),
  votingDate: text("voting_date").notNull(),
  sessionNumber: text("session_number").notNull(),
  subject: text("subject").notNull(),
  votesYes: integer("votes_yes").default(0).notNull(),
  votesNo: integer("votes_no").default(0).notNull(),
  votesAbstain: integer("votes_abstain").default(0).notNull(),
  votesPair: integer("votes_pair").default(0).notNull(),
  quorum: text("quorum"),
  votingType: text("voting_type"),
  stage: text("stage"),
  result: text("result"),
});

export type VotingInsert = typeof votings.$inferInsert;
export type VotingSelect = typeof votings.$inferSelect;
