import {
  db,
  legislators,
  legislatorMetrics,
  attendances,
  ballots,
  billAuthors,
  bills,
  eq,
} from "@politicos/database";
import type { Chamber } from "@politicos/types";

/**
 * Recalcula y persiste las metricas consolidadas (asistencia, votos y mociones)
 * para todos los parlamentarios de una camara (o de todo el Congreso si se omite).
 */
export async function recalculateLegislatorMetrics(chamber?: Chamber): Promise<number> {
  const targetLegislators = chamber
    ? await db.select().from(legislators).where(eq(legislators.chamber, chamber))
    : await db.select().from(legislators);

  for (const leg of targetLegislators) {
    const [legBallots, legAttendances, legAuthored] = await Promise.all([
      db.select().from(ballots).where(eq(ballots.legislatorId, leg.id)),
      db.select().from(attendances).where(eq(attendances.legislatorId, leg.id)),
      db
        .select({
          bulletinNumber: billAuthors.bulletinNumber,
          currentStatus: bills.currentStatus,
        })
        .from(billAuthors)
        .innerJoin(bills, eq(billAuthors.bulletinNumber, bills.bulletinNumber))
        .where(eq(billAuthors.legislatorId, leg.id)),
    ]);

    // Calcular asistencia promedio real ponderada por sesiones si hay registros
    let attendanceRateAvg = "0.00";
    const totalSessions = legAttendances.reduce((acc, a) => acc + a.totalSessions, 0);
    const attendedSessions = legAttendances.reduce((acc, a) => acc + a.attendedSessions, 0);
    if (totalSessions > 0) {
      attendanceRateAvg = ((attendedSessions / totalSessions) * 100).toFixed(2);
    }

    const totalVotes = legBallots.length;
    const yesCount = legBallots.filter((b) => b.voteChoice.toUpperCase() === "SI").length;
    const noCount = legBallots.filter((b) => b.voteChoice.toUpperCase() === "NO").length;
    const abstainCount = legBallots.filter((b) => b.voteChoice.toUpperCase() === "ABSTENCION").length;
    const pairCount = legBallots.filter((b) => b.voteChoice.toUpperCase() === "PAREO").length;
    const absentCount = legBallots.filter((b) => b.voteChoice.toUpperCase() === "AUSENTE").length;

    const totalBillsAuthored = legAuthored.length;
    const totalBillsPassed = legAuthored.filter((b) =>
      (b.currentStatus || "").toLowerCase().includes("publicado")
    ).length;
    const legislativeEffectiveness =
      totalBillsAuthored > 0 ? ((totalBillsPassed / totalBillsAuthored) * 100).toFixed(2) : "0.00";

    await db
      .insert(legislatorMetrics)
      .values({
        legislatorId: leg.id,
        attendanceRateAvg,
        totalBillsAuthored,
        totalBillsPassed,
        legislativeEffectiveness,
        totalVotesCast: totalVotes,
        votesYesCount: yesCount,
        votesNoCount: noCount,
        votesAbstainCount: abstainCount,
        votesPairCount: pairCount,
        votesAbsentCount: absentCount,
      })
      .onConflictDoUpdate({
        target: legislatorMetrics.legislatorId,
        set: {
          attendanceRateAvg,
          totalBillsAuthored,
          totalBillsPassed,
          legislativeEffectiveness,
          totalVotesCast: totalVotes,
          votesYesCount: yesCount,
          votesNoCount: noCount,
          votesAbstainCount: abstainCount,
          votesPairCount: pairCount,
          votesAbsentCount: absentCount,
          updatedAt: new Date(),
        },
      });
  }

  return targetLegislators.length;
}
