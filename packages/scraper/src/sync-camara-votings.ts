import { db, bills, billAuthors, votings, ballots, legislators, pool, eq } from "@politicos/database";
import { CamaraClient } from "./clients/camara-client";
import { recalculateLegislatorMetrics } from "./utils/metrics";

function parseNumberArg(flag: string, envVar: string, fallback: number): number {
  const arg = process.argv.find((a) => a.startsWith(`--${flag}=`));
  if (arg) {
    const parsed = Number(arg.split("=")[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envVal = Number(process.env[envVar]);
  if (Number.isFinite(envVal) && envVal > 0) return envVal;
  return fallback;
}

async function main() {
  const year = parseNumberArg("year", "CAMARA_VOTINGS_YEAR", new Date().getFullYear());
  const limit = parseNumberArg("limit", "CAMARA_VOTINGS_LIMIT", 60);

  console.log(
    `Iniciando sincronizacion de votaciones nominales de la Camara (${year}, ultimas ${limit} votaciones)...`
  );

  const client = new CamaraClient();
  const deputies = await db
    .select()
    .from(legislators)
    .where(eq(legislators.chamber, "CAMARA"));

  if (deputies.length === 0) {
    console.warn("No hay diputados cargados en la base de datos. Ejecute primero: pnpm scraper:deputies");
    return;
  }

  const parlIdToDbId = new Map<number, number>();
  for (const d of deputies) {
    parlIdToDbId.set(d.parlId, d.id);
  }

  const allYearVotings = await client.getVotacionesByYear(year);
  // Ordenar por fecha / ID descendente y tomar las mas recientes
  const targetVotings = [...allYearVotings]
    .sort((a, b) => b.votingDate.localeCompare(a.votingDate) || Number(b.id) - Number(a.id))
    .slice(0, limit);

  console.log(`Votaciones encontradas en ${year}: ${allYearVotings.length}. Procesando ${targetVotings.length}...`);

  const syncedBillTitles = new Map<string, string>();
  let totalVotings = 0;
  let totalBallots = 0;

  const BATCH_SIZE = 5;
  for (let i = 0; i < targetVotings.length; i += BATCH_SIZE) {
    const batch = targetVotings.slice(i, i + BATCH_SIZE);
    const details = await Promise.all(
      batch.map(async (v) => {
        try {
          return await client.getVotacionDetalle(v.id);
        } catch (err) {
          console.warn(`Error al obtener detalle de votacion ${v.id}:`, err);
          return null;
        }
      })
    );

    for (const detail of details) {
      if (!detail) continue;

      let linkedBulletin: string | null = null;
      let subject = detail.description;

      if (detail.bulletinNumber && detail.bulletinRaw) {
        linkedBulletin = detail.bulletinNumber;
        if (!syncedBillTitles.has(linkedBulletin)) {
          const billData = await client.getProyectoLey(linkedBulletin);
          const title = billData?.title || detail.description;

          await db
            .insert(bills)
            .values({
              bulletinNumber: linkedBulletin,
              bulletinRaw: detail.bulletinRaw,
              title,
              entryDate: billData?.entryDate || null,
              initiativeType: billData?.initiativeType || "Mocion",
              originChamber: billData?.originChamber || "C.Diputados",
              currentUrgency: null,
              currentStage: billData?.currentStage || null,
              currentStatus: billData?.currentStatus || null,
              documentUrl: `https://www.camara.cl/legislacion/ProyectosDeLey/tramitacion.aspx?prmBOLETIN=${linkedBulletin}`,
            })
            .onConflictDoUpdate({
              target: bills.bulletinNumber,
              set: {
                title,
                currentStage: billData?.currentStage || null,
                currentStatus: billData?.currentStatus || null,
                updatedAt: new Date(),
              },
            });

          if (billData?.authorIds.length) {
            for (const authorParlId of billData.authorIds) {
              const authorDbId = parlIdToDbId.get(authorParlId);
              if (authorDbId) {
                await db
                  .insert(billAuthors)
                  .values({
                    bulletinNumber: linkedBulletin,
                    legislatorId: authorDbId,
                  })
                  .onConflictDoNothing();
              }
            }
          }

          syncedBillTitles.set(linkedBulletin, billData?.title || "");
        }

        const cachedTitle = syncedBillTitles.get(linkedBulletin);
        if (cachedTitle) {
          subject = `${detail.description} — ${cachedTitle}`;
        }
      }

      const votingId = `camara_${detail.id}`;

      await db
        .insert(votings)
        .values({
          id: votingId,
          chamber: "CAMARA",
          externalId: detail.id,
          bulletinNumber: linkedBulletin,
          votingDate: detail.votingDate,
          sessionNumber: "Sala",
          subject,
          votesYes: detail.votesYes,
          votesNo: detail.votesNo,
          votesAbstain: detail.votesAbstain,
          votesPair: detail.votesPair,
          quorum: detail.quorum,
          votingType: detail.votingType,
          stage: null,
          result: detail.result,
        })
        .onConflictDoUpdate({
          target: votings.id,
          set: {
            subject,
            votesYes: detail.votesYes,
            votesNo: detail.votesNo,
            votesAbstain: detail.votesAbstain,
            votesPair: detail.votesPair,
            result: detail.result,
          },
        });

      totalVotings++;

      // Insertar ballots en lote para la votacion
      const ballotValues = detail.ballots
        .map((b) => {
          const dbId = parlIdToDbId.get(b.diputadoId);
          if (!dbId) return null;
          return {
            id: `${votingId}_${dbId}`,
            votingId,
            legislatorId: dbId,
            voteChoice: b.voteChoice,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      for (const bv of ballotValues) {
        await db
          .insert(ballots)
          .values(bv)
          .onConflictDoUpdate({
            target: ballots.id,
            set: {
              voteChoice: bv.voteChoice,
            },
          });
        totalBallots++;
      }
    }

    if ((i + batch.length) % 15 === 0 || i + batch.length >= targetVotings.length) {
      console.log(`Progreso votaciones Camara: ${Math.min(i + batch.length, targetVotings.length)}/${targetVotings.length}`);
    }
  }

  console.log("Recalculando metricas consolidadas de diputados...");
  const updatedMetrics = await recalculateLegislatorMetrics("CAMARA");

  console.log(`Sincronizacion de votaciones Camara (${year}) completada:`);
  console.log(`- Votaciones registradas: ${totalVotings}`);
  console.log(`- Votos nominales individuales procesados: ${totalBallots}`);
  console.log(`- Boletines vinculados: ${syncedBillTitles.size}`);
  console.log(`- Metricas actualizadas: ${updatedMetrics} diputados.`);
}

main()
  .catch((err) => {
    console.error("Error critico en sync:camara-votings:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
