import { db, bills, billAuthors, legislators, pool, eq } from "@politicos/database";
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
  const year = parseNumberArg("year", "CAMARA_BILLS_YEAR", new Date().getFullYear());
  const limit = parseNumberArg("limit", "CAMARA_BILLS_LIMIT", 1000);

  console.log(`Iniciando sincronizacion de mociones de la Camara de Diputados (${year})...`);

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

  const allMotions = await client.getMocionesByYear(year);
  const camaraMotions = allMotions.filter((m) => m.isCamaraOrigin).slice(0, limit);
  console.log(
    `Mociones encontradas en ${year}: ${allMotions.length} (${camaraMotions.length} con origen en Camara a procesar).`
  );

  let savedBills = 0;
  let savedAuthors = 0;

  const BATCH_SIZE = 12;
  for (let i = 0; i < camaraMotions.length; i += BATCH_SIZE) {
    const batch = camaraMotions.slice(i, i + BATCH_SIZE);

    const details = await Promise.all(
      batch.map(async (m) => {
        const detail = await client.getProyectoLey(m.bulletinNumber);
        return { summary: m, detail };
      })
    );

    for (const { summary, detail } of details) {
      const title = detail?.title || summary.title;
      await db
        .insert(bills)
        .values({
          bulletinNumber: summary.bulletinNumber,
          bulletinRaw: summary.bulletinRaw,
          title,
          entryDate: detail?.entryDate || summary.entryDate,
          initiativeType: detail?.initiativeType || summary.initiativeType,
          originChamber: detail?.originChamber || summary.originChamber,
          currentUrgency: null,
          currentStage: detail?.currentStage || null,
          currentStatus: detail?.currentStatus || "En tramitación",
          documentUrl: `https://www.camara.cl/legislacion/ProyectosDeLey/tramitacion.aspx?prmBOLETIN=${summary.bulletinNumber}`,
        })
        .onConflictDoUpdate({
          target: bills.bulletinNumber,
          set: {
            title,
            currentStage: detail?.currentStage || null,
            currentStatus: detail?.currentStatus || "En tramitación",
            updatedAt: new Date(),
          },
        });

      savedBills++;

      const authorRows = (detail?.authorIds || [])
        .map((parlId) => parlIdToDbId.get(parlId))
        .filter((dbId): dbId is number => dbId !== undefined)
        .map((legislatorId) => ({
          bulletinNumber: summary.bulletinNumber,
          legislatorId,
        }));

      if (authorRows.length > 0) {
        await db.insert(billAuthors).values(authorRows).onConflictDoNothing();
        savedAuthors += authorRows.length;
      }
    }

    const done = Math.min(i + batch.length, camaraMotions.length);
    if (done % 60 === 0 || done === camaraMotions.length) {
      console.log(`Progreso mociones ${year}: ${done}/${camaraMotions.length}`);
    }
  }

  console.log("Recalculando metricas consolidadas de diputados...");
  const updatedMetrics = await recalculateLegislatorMetrics("CAMARA");

  console.log(`Sincronizacion de mociones Camara (${year}) completada:`);
  console.log(`- Proyectos/mociones guardados: ${savedBills}`);
  console.log(`- Vinculos de autoria procesados: ${savedAuthors}`);
  console.log(`- Metricas actualizadas: ${updatedMetrics} diputados.`);
}

main()
  .catch((err) => {
    console.error("Error critico en sync:camara-bills:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
