import { db, legislators, legislatorMetrics, asc, eq } from "@politicos/database";
import { LegislatorExplorer, type ExplorerLegislatorItem } from "@/components/LegislatorExplorer";
import { Landmark } from "lucide-react";
import type { Chamber } from "@politicos/types";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ camara?: string }>;
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const rawCamara = (params.camara || "ALL").toUpperCase();
  const initialChamber: "ALL" | Chamber =
    rawCamara === "SENADO" || rawCamara === "CAMARA" ? rawCamara : "ALL";

  let list: ExplorerLegislatorItem[] = [];

  try {
    const rows = await db
      .select({
        id: legislators.id,
        chamber: legislators.chamber,
        parlId: legislators.parlId,
        slug: legislators.slug,
        fullName: legislators.fullName,
        firstName: legislators.firstName,
        lastNamePaternal: legislators.lastNamePaternal,
        party: legislators.party,
        region: legislators.region,
        constituency: legislators.constituency,
        communes: legislators.communes,
        email: legislators.email,
        photoUrl: legislators.photoUrl,
        attendanceRateAvg: legislatorMetrics.attendanceRateAvg,
        totalVotesCast: legislatorMetrics.totalVotesCast,
        totalBillsAuthored: legislatorMetrics.totalBillsAuthored,
        totalBillsPassed: legislatorMetrics.totalBillsPassed,
      })
      .from(legislators)
      .leftJoin(legislatorMetrics, eq(legislators.id, legislatorMetrics.legislatorId))
      .orderBy(asc(legislators.fullName));

    list = rows.map((r) => ({
      id: r.id,
      chamber: (r.chamber === "CAMARA" ? "CAMARA" : "SENADO") as Chamber,
      parlId: r.parlId,
      slug: r.slug,
      fullName: r.fullName,
      firstName: r.firstName,
      lastNamePaternal: r.lastNamePaternal,
      party: r.party,
      region: r.region,
      constituency: r.constituency,
      communes: r.communes,
      email: r.email,
      photoUrl: r.photoUrl,
      attendanceRateAvg: r.attendanceRateAvg ? Number(r.attendanceRateAvg) : null,
      totalVotesCast: r.totalVotesCast ?? 0,
      totalBillsAuthored: r.totalBillsAuthored ?? 0,
      totalBillsPassed: r.totalBillsPassed ?? 0,
    }));
  } catch (err) {
    console.error("Error al cargar parlamentarios en HomePage:", err);
  }

  return (
    <div className="space-y-8">
      {/* Hero institucional */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700">
            <Landmark className="w-3.5 h-3.5 text-zinc-900" />
            <span>Congreso Nacional de Chile — Senado y Cámara de Diputados</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Directorio y Auditoría de Labor Parlamentaria
          </h1>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Consulte la asistencia oficial a sesiones de Sala, proyectos de ley presentados y la postura en votaciones
            nominales de los 50 senadores y 155 diputados de Chile a partir de fuentes públicas del Estado.
          </p>
        </div>
      </div>

      {/* Explorador Unificado */}
      <section>
        <LegislatorExplorer initialLegislators={list} initialChamber={initialChamber} />
      </section>
    </div>
  );
}
