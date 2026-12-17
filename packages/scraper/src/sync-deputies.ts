import { db, legislators, pool } from "@politicos/database";
import { CamaraClient } from "./clients/camara-client";
import { generateSlug } from "./utils/slug";

async function main() {
  console.log("Iniciando sincronizacion de diputados desde opendata.camara.cl...");

  const client = new CamaraClient();
  const diputadosList = await client.getDiputadosPeriodoActual();

  console.log(`Se obtuvieron ${diputadosList.length} diputados oficiales en ejercicio.`);
  console.log("Resolviendo retratos oficiales desde Biblioteca del Congreso Nacional (BCN)...");

  // Resolver fotos oficiales en lotes controlados
  const PHOTO_BATCH_SIZE = 10;
  let photosFound = 0;

  for (let i = 0; i < diputadosList.length; i += PHOTO_BATCH_SIZE) {
    const batch = diputadosList.slice(i, i + PHOTO_BATCH_SIZE);
    await Promise.all(
      batch.map(async (d) => {
        const photoUrl = await client.resolveBcnPhotoUrl(d);
        d.photoUrl = photoUrl;
        if (photoUrl) photosFound++;
      })
    );
  }

  console.log(`Retratos oficiales BCN encontrados: ${photosFound}/${diputadosList.length}`);

  // Evitar colisiones de slug en caso de homonimia dentro de la Camara
  const usedSlugs = new Set<string>();
  let upsertedCount = 0;

  for (const d of diputadosList) {
    let slug = generateSlug(d.fullName);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${d.parlId}`;
    }
    usedSlugs.add(slug);

    await db
      .insert(legislators)
      .values({
        chamber: "CAMARA",
        parlId: d.parlId,
        slug,
        firstName: d.firstName,
        lastNamePaternal: d.lastNamePaternal,
        lastNameMaternal: d.lastNameMaternal,
        fullName: d.fullName,
        party: d.party,
        region: d.region,
        constituency: d.constituency,
        communes: d.communes,
        email: d.email,
        phone: d.phone,
        curriculumUrl: d.curriculumUrl,
        photoUrl: d.photoUrl,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [legislators.chamber, legislators.parlId],
        set: {
          slug,
          firstName: d.firstName,
          lastNamePaternal: d.lastNamePaternal,
          lastNameMaternal: d.lastNameMaternal,
          fullName: d.fullName,
          party: d.party,
          region: d.region,
          constituency: d.constituency,
          communes: d.communes,
          curriculumUrl: d.curriculumUrl,
          photoUrl: d.photoUrl,
          isActive: true,
          updatedAt: new Date(),
        },
      });

    upsertedCount++;
  }

  console.log(
    `Sincronizacion exitosa: ${upsertedCount} diputados persistidos en PostgreSQL (${photosFound} con retrato oficial BCN).`
  );
}

main()
  .catch((err) => {
    console.error("Error en sync:deputies:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
