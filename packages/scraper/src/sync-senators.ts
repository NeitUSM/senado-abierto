import { db, legislators, pool } from "@politicos/database";
import { SenadoClient } from "./clients/senado-client";
import { generateSlug } from "./utils/slug";

async function main() {
  console.log("Iniciando sincronizacion integral de senadores desde senado.cl...");

  const client = new SenadoClient();
  const senadoresList = await client.getSenadores();

  console.log(`Se obtuvieron ${senadoresList.length} senadores oficiales.`);

  let upsertedCount = 0;

  for (const s of senadoresList) {
    const slug = generateSlug(s.fullName);

    await db
      .insert(legislators)
      .values({
        chamber: "SENADO",
        parlId: s.parlId,
        slug,
        firstName: s.firstName,
        lastNamePaternal: s.lastNamePaternal,
        lastNameMaternal: s.lastNameMaternal,
        fullName: s.fullName,
        party: s.party,
        region: s.region,
        constituency: s.constituency,
        communes: null,
        email: s.email,
        phone: s.phone,
        curriculumUrl: s.curriculumUrl,
        photoUrl: s.photoUrl,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [legislators.chamber, legislators.parlId],
        set: {
          slug,
          firstName: s.firstName,
          lastNamePaternal: s.lastNamePaternal,
          lastNameMaternal: s.lastNameMaternal,
          fullName: s.fullName,
          party: s.party,
          region: s.region,
          constituency: s.constituency,
          email: s.email,
          phone: s.phone,
          curriculumUrl: s.curriculumUrl,
          photoUrl: s.photoUrl,
          isActive: true,
          updatedAt: new Date(),
        },
      });

    upsertedCount++;
  }

  console.log(`Sincronizacion exitosa: ${upsertedCount} senadores persistidos en PostgreSQL.`);
}

main()
  .catch((err) => {
    console.error("Error en sync:senators:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
