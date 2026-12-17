import { db, legislators, attendances, pool, eq } from "@politicos/database";
import { CamaraClient } from "./clients/camara-client";
import { recalculateLegislatorMetrics } from "./utils/metrics";

function parseYearArg(): number {
  const arg = process.argv.find((a) => a.startsWith("--year="));
  if (arg) {
    const parsed = Number(arg.split("=")[1]);
    if (Number.isFinite(parsed) && parsed >= 2002 && parsed <= 2100) return parsed;
  }
  const envYear = Number(process.env.CAMARA_ATTENDANCE_YEAR);
  if (Number.isFinite(envYear) && envYear >= 2002 && envYear <= 2100) return envYear;
  return new Date().getFullYear();
}

async function main() {
  const year = parseYearArg();
  console.log(`Iniciando sincronizacion de asistencia real de la Camara de Diputados (${year})...`);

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

  const sessions = await client.getSesionesByYear(year);
  const celebratedSessions = sessions.filter((s) => s.isCelebrated);
  console.log(`Sesiones encontradas en ${year}: ${sessions.length} (${celebratedSessions.length} celebradas).`);

  // Acumuladores por legislatorId (DB id)
  const stats = new Map<
    number,
    { total: number; attended: number; justified: number; unjustified: number }
  >();

  // Consultar asistencia en lotes controlados para no saturar opendata.camara.cl
  const BATCH_SIZE = 8;
  let processedSessions = 0;

  for (let i = 0; i < celebratedSessions.length; i += BATCH_SIZE) {
    const batch = celebratedSessions.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (session) => {
        try {
          return await client.getSesionAsistencia(session.id);
        } catch (err) {
          console.warn(`Error al obtener asistencia de sesion ${session.id}:`, err);
          return [];
        }
      })
    );

    for (const sessionAttendance of results) {
      for (const item of sessionAttendance) {
        const dbId = parlIdToDbId.get(item.diputadoId);
        if (!dbId) continue;

        const current = stats.get(dbId) || {
          total: 0,
          attended: 0,
          justified: 0,
          unjustified: 0,
        };

        current.total += 1;
        if (item.attended) {
          current.attended += 1;
        } else if (item.justified) {
          current.justified += 1;
        } else {
          current.unjustified += 1;
        }

        stats.set(dbId, current);
      }
    }

    processedSessions += batch.length;
    if (processedSessions % 24 === 0 || processedSessions === celebratedSessions.length) {
      console.log(`Progreso sesiones ${year}: ${processedSessions}/${celebratedSessions.length}`);
    }
  }

  let persistedRows = 0;
  for (const [legislatorId, s] of stats.entries()) {
    const rate = s.total > 0 ? ((s.attended / s.total) * 100).toFixed(2) : "0.00";
    const attendanceId = `${legislatorId}-${year}`;

    await db
      .insert(attendances)
      .values({
        id: attendanceId,
        legislatorId,
        year,
        totalSessions: s.total,
        attendedSessions: s.attended,
        justifiedAbsences: s.justified,
        unjustifiedAbsences: s.unjustified,
        attendanceRate: rate,
      })
      .onConflictDoUpdate({
        target: attendances.id,
        set: {
          totalSessions: s.total,
          attendedSessions: s.attended,
          justifiedAbsences: s.justified,
          unjustifiedAbsences: s.unjustified,
          attendanceRate: rate,
        },
      });

    persistedRows++;
  }

  console.log(`Recalculando metricas consolidadas de diputados...`);
  const updatedMetrics = await recalculateLegislatorMetrics("CAMARA");

  console.log(`Sincronizacion de asistencia Camara (${year}) completada:`);
  console.log(`- Sesiones celebradas procesadas: ${celebratedSessions.length}`);
  console.log(`- Registros anuales de asistencia guardados: ${persistedRows}`);
  console.log(`- Metricas consolidadas actualizadas: ${updatedMetrics}`);
}

main()
  .catch((err) => {
    console.error("Error critico en sync:camara-attendance:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
