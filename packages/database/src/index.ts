import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema/index";
import * as dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://politicos_admin:politicos_secret_local@localhost:5432/politicos_db";

const pool = new Pool({
  connectionString,
});

export const db = drizzle(pool, { schema });
export * from "./schema/index";
export * from "drizzle-orm";
export { pool };
