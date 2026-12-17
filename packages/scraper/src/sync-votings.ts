import { db, bills, billAuthors, votings, ballots, legislators, pool, eq } from "@politicos/database";
import { SenadoClient } from "./clients/senado-client";
import { recalculateLegislatorMetrics } from "./utils/metrics";
import crypto from "crypto";

// Lista de boletines legislativos relevantes y recientes con votaciones nominales en Sala
const NOTABLE_BULLETINS = [
  14838, // Regula plataformas de apuestas en linea
  15627, // Modifica ley de fomento a la marina mercante
  16741, // Reajuste del sector publico
  17042, // Fortalecimiento de la seguridad ciudadana
  17355, // Ley de presupuesto y finanzas publicas
  17662, // Medidas contra el crimen organizado
  18429, // Tratado penal internacional
];

async function main() {
  console.log("Iniciando sincronizacion de proyectos y votaciones nominales del Senado...");

  const client = new SenadoClient();
  const allSenators = await db
    .select()
    .from(legislators)
    .where(eq(legislators.chamber, "SENADO"));
  console.log(`Cargados ${allSenators.length} senadores desde la base de datos para vinculacion.`);

  // Mapa de busqueda flexible por apellidos
  function findSenator(name: string) {
    const norm = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z\s]/g, " ")
      .trim();

    return allSenators.find((s) => {
      const sNorm = s.fullName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      const lastNameP = s.lastNamePaternal
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      return sNorm.includes(lastNameP) && norm.includes(lastNameP);
    });
  }

  let totalVotings = 0;
  let totalBallots = 0;

  for (const bRaw of NOTABLE_BULLETINS) {
    try {
      console.log(`Consultando boletin ${bRaw}...`);
      const rawProject = await client.getTramitacion(bRaw);
      if (!rawProject) {
        console.log(`Boletin ${bRaw} no encontrado o sin datos publicos.`);
        continue;
      }

      const desc = rawProject.descripcion;
      if (!desc) continue;

      const bulletinNumber = String(desc.boletin || `${bRaw}-00`).trim();
      const title = String(desc.titulo || "").trim();
      const entryDate = desc.fecha_ingreso ? String(desc.fecha_ingreso).trim() : null;
      const initiativeType = String(desc.iniciativa || "Mocion").trim();
      const originChamber = desc.camara_origen ? String(desc.camara_origen).trim() : null;
      const currentUrgency = desc.urgencia_actual ? String(desc.urgencia_actual).trim() : null;
      const currentStage = desc.etapa ? String(desc.etapa).trim() : null;
      const currentStatus = desc.estado ? String(desc.estado).trim() : null;
      const documentUrl = desc.link_mensaje_mocion ? String(desc.link_mensaje_mocion).trim() : null;

      // 1. Guardar Proyecto
      await db
        .insert(bills)
        .values({
          bulletinNumber,
          bulletinRaw: bRaw,
          title,
          entryDate,
          initiativeType,
          originChamber,
          currentUrgency,
          currentStage,
          currentStatus,
          documentUrl,
        })
        .onConflictDoUpdate({
          target: bills.bulletinNumber,
          set: {
            title,
            currentUrgency,
            currentStage,
            currentStatus,
            documentUrl,
            updatedAt: new Date(),
          },
        });

      // 2. Procesar Autores si existen
      const rawAutores = rawProject.autores?.parlamentario;
      if (rawAutores) {
        const autoresArr = Array.isArray(rawAutores) ? rawAutores : [rawAutores];
        for (const autorName of autoresArr) {
          const matched = findSenator(String(autorName));
          if (matched) {
            await db
              .insert(billAuthors)
              .values({
                bulletinNumber,
                legislatorId: matched.id,
              })
              .onConflictDoNothing();
          }
        }
      }

      // 3. Procesar Votaciones
      const rawVotaciones = rawProject.votaciones?.votacion;
      if (rawVotaciones) {
        const votacionesArr = Array.isArray(rawVotaciones) ? rawVotaciones : [rawVotaciones];

        for (const v of votacionesArr) {
          const votingDate = String(v.FECHA || "").trim();
          const sessionNumber = String(v.SESION || "").trim();
          const subject = String(v.TEMA || "").trim();
          const votesYes = Number(v.SI) || 0;
          const votesNo = Number(v.NO) || 0;
          const votesAbstain = Number(v.ABSTENCION) || 0;
          const votesPair = Number(v.PAREO) || 0;
          const quorum = v.QUORUM ? String(v.QUORUM).trim() : null;
          const votingType = v.TIPOVOTACION ? String(v.TIPOVOTACION).trim() : null;
          const stage = v.ETAPA ? String(v.ETAPA).trim() : null;
          const result = subject.includes("APROBADO")
            ? "Aprobado"
            : subject.includes("RECHAZADO")
            ? "Rechazado"
            : "Concluido";

          // Generar ID determinista basado en camara + boletin + sesion + fecha
          const votingId = crypto
            .createHash("md5")
            .update(`SENADO_${bulletinNumber}_${sessionNumber}_${votingDate}`)
            .digest("hex");

          await db
            .insert(votings)
            .values({
              id: votingId,
              chamber: "SENADO",
              externalId: null,
              bulletinNumber,
              votingDate,
              sessionNumber,
              subject,
              votesYes,
              votesNo,
              votesAbstain,
              votesPair,
              quorum,
              votingType,
              stage,
              result,
            })
            .onConflictDoUpdate({
              target: votings.id,
              set: {
                votesYes,
                votesNo,
                votesAbstain,
                votesPair,
                result,
              },
            });

          totalVotings++;

          // 4. Procesar Votos Individuales (Ballots)
          const rawVotos = v.DETALLE_VOTACION?.VOTO;
          if (rawVotos) {
            const votosArr = Array.isArray(rawVotos) ? rawVotos : [rawVotos];

            for (const item of votosArr) {
              const parlName = String(item.PARLAMENTARIO || "");
              const selection = String(item.SELECCION || "AUSENTE").trim().toUpperCase();
              const matchedSenator = findSenator(parlName);

              if (matchedSenator) {
                const ballotId = `${votingId}_${matchedSenator.id}`;
                await db
                  .insert(ballots)
                  .values({
                    id: ballotId,
                    votingId,
                    legislatorId: matchedSenator.id,
                    voteChoice: selection,
                  })
                  .onConflictDoUpdate({
                    target: ballots.id,
                    set: {
                      voteChoice: selection,
                    },
                  });

                totalBallots++;
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn(`Error al procesar boletin ${bRaw}:`, err);
    }
  }

  // 5. Consolidar Legislator Metrics (Pre-calculo)
  console.log("Calculando y consolidando metricas agregadas de senadores...");
  const updatedCount = await recalculateLegislatorMetrics("SENADO");

  console.log("Sincronizacion de Senado finalizada con exito:");
  console.log(`- Votaciones registradas: ${totalVotings}`);
  console.log(`- Votos nominales individuales procesados: ${totalBallots}`);
  console.log(`- Metricas actualizadas: ${updatedCount} senadores.`);
}

main()
  .catch((err) => {
    console.error("Error critico en sync:votings:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
