import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./index";
import path from "path";

async function runMigrations() {
  console.log("Iniciando ejecucion de migraciones SQL versionadas...");
  const migrationsFolder = path.resolve(__dirname, "../drizzle");

  console.log(`Buscando migraciones en: ${migrationsFolder}`);
  await migrate(db, { migrationsFolder });

  console.log("Migraciones aplicadas exitosamente en la base de datos.");
}

runMigrations()
  .catch((err) => {
    console.error("Error al ejecutar migraciones:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
