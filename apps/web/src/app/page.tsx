import { db, senators, asc } from "@politicos/database";
import { SenatorExplorer } from "@/components/SenatorExplorer";
import { Landmark, Users } from "lucide-react";
import type { Senator } from "@politicos/types";

// Forzar renderizado dinamico en servidor para leer la BD directamente
export const dynamic = "force-dynamic";

export default async function HomePage() {
  let list: Senator[] = [];

  try {
    const rawList = await db.select().from(senators).orderBy(asc(senators.fullName));
    list = rawList as Senator[];
  } catch (err) {
    console.error("Error al cargar senadores en HomePage:", err);
  }

  return (
    <div className="space-y-8">
      {/* Hero institucional */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700">
            <Landmark className="w-3.5 h-3.5 text-zinc-900" />
            <span>Senado de la República de Chile</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Directorio y Registro de Labor Parlamentaria
          </h1>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Consulte la asistencia oficial, proyectos de ley presentados y la postura en votaciones nominales de cada
            uno de los 50 integrantes del Senado de Chile durante el período legislativo actual.
          </p>
        </div>
      </div>

      {/* Explorador de Senadores */}
      <section>
        <SenatorExplorer initialSenators={list} />
      </section>
    </div>
  );
}
