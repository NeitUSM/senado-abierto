import {
  db,
  legislators,
  legislatorMetrics,
  attendances,
  bills,
  billAuthors,
  votings,
  ballots,
  eq,
  and,
  desc,
} from "@politicos/database";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Mail,
  Phone,
  ExternalLink,
  Award,
  Vote,
  Calendar,
  FileText,
  CheckCircle2,
  XCircle,
  MinusCircle,
  HelpCircle,
  Landmark,
  Building2,
} from "lucide-react";
import type { Metadata } from "next";
import type { Chamber } from "@politicos/types";

export async function generateLegislatorMetadata(
  slug: string,
  chamber: Chamber
): Promise<Metadata> {
  const legislator = await db.query.legislators.findFirst({
    where: and(eq(legislators.slug, slug), eq(legislators.chamber, chamber)),
  });

  const roleLabel = chamber === "CAMARA" ? "Diputado/a" : "Senador/a";
  const chamberLabel = chamber === "CAMARA" ? "Cámara de Diputados" : "Senado de Chile";

  if (!legislator) {
    return { title: `${roleLabel} no encontrado | Congreso Abierto Chile` };
  }

  return {
    title: `${legislator.fullName} (${legislator.party}) | Ficha Parlamentaria`,
    description: `Registro oficial de asistencia, proyectos presentados y votaciones nominales de ${legislator.fullName} en ${chamberLabel}.`,
  };
}

function getInitials(firstName: string, lastNamePaternal: string, fullName: string): string {
  const f = firstName.trim()[0] || "";
  const l = lastNamePaternal.trim()[0] || "";
  if (f && l) return `${f}${l}`.toUpperCase();
  const parts = fullName.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

interface Props {
  slug: string;
  chamber: Chamber;
}

export async function LegislatorProfileView({ slug, chamber }: Props) {
  const legislator = await db.query.legislators.findFirst({
    where: and(eq(legislators.slug, slug), eq(legislators.chamber, chamber)),
  });

  if (!legislator) {
    notFound();
  }

  const isCamara = chamber === "CAMARA";
  const chamberLabel = isCamara ? "Cámara de Diputadas y Diputados" : "Senado de la República";
  const territoryLabel = isCamara
    ? `Distrito ${legislator.constituency}`
    : `Circunscripción ${legislator.constituency}`;
  const portalName = isCamara ? "la Cámara de Diputados" : "el Senado";

  // Cargar metricas consolidadas
  const metrics = await db.query.legislatorMetrics.findFirst({
    where: eq(legislatorMetrics.legislatorId, legislator.id),
  });

  // Cargar historial de asistencia anual
  const attendanceList = await db.query.attendances.findMany({
    where: eq(attendances.legislatorId, legislator.id),
    orderBy: [desc(attendances.year)],
  });

  // Cargar proyectos en los que participa como autor
  const authoredBills = await db
    .select({
      bulletinNumber: bills.bulletinNumber,
      title: bills.title,
      entryDate: bills.entryDate,
      currentStatus: bills.currentStatus,
      currentUrgency: bills.currentUrgency,
      documentUrl: bills.documentUrl,
    })
    .from(billAuthors)
    .innerJoin(bills, eq(billAuthors.bulletinNumber, bills.bulletinNumber))
    .where(eq(billAuthors.legislatorId, legislator.id))
    .limit(20);

  // Cargar ultimos votos nominales
  const recentBallots = await db
    .select({
      votingId: votings.id,
      votingDate: votings.votingDate,
      subject: votings.subject,
      bulletinNumber: votings.bulletinNumber,
      result: votings.result,
      voteChoice: ballots.voteChoice,
    })
    .from(ballots)
    .innerJoin(votings, eq(ballots.votingId, votings.id))
    .where(eq(ballots.legislatorId, legislator.id))
    .orderBy(desc(votings.votingDate))
    .limit(25);

  const attendanceNumeric = metrics?.attendanceRateAvg ? Number(metrics.attendanceRateAvg) : 0;

  return (
    <div className="space-y-8">
      {/* Navegacion de retorno */}
      <div>
        <Link
          href={`/?camara=${chamber}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al Directorio ({isCamara ? "Cámara de Diputados" : "Senado"})</span>
        </Link>
      </div>

      {/* Encabezado del Perfil */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-28 h-36 bg-zinc-100 rounded-lg border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
            {legislator.photoUrl ? (
              <img
                src={legislator.photoUrl}
                alt={legislator.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold tracking-wider text-zinc-500">
                {getInitials(legislator.firstName, legislator.lastNamePaternal, legislator.fullName)}
              </span>
            )}
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded border ${
                  isCamara
                    ? "bg-slate-100 text-slate-800 border-slate-200"
                    : "bg-zinc-900 text-white border-zinc-900"
                }`}
              >
                {isCamara ? <Building2 className="w-3 h-3" /> : <Landmark className="w-3 h-3" />}
                <span>{chamberLabel}</span>
              </span>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                {legislator.party}
              </span>
              <span className="text-xs text-zinc-400">•</span>
              <span className="text-xs text-zinc-600 font-medium">{territoryLabel}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              {legislator.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600 pt-1">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>{legislator.region}</span>
              </div>
              {legislator.email && (
                <div className="flex items-center gap-1.5 font-mono">
                  <Mail className="w-4 h-4 text-zinc-400 shrink-0" />
                  <a href={`mailto:${legislator.email}`} className="hover:underline text-zinc-800">
                    {legislator.email}
                  </a>
                </div>
              )}
              {legislator.phone && (
                <div className="flex items-center gap-1.5 font-mono">
                  <Phone className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span>{legislator.phone}</span>
                </div>
              )}
            </div>

            {legislator.communes && (
              <p className="text-xs text-zinc-500 leading-relaxed">
                <strong className="font-medium text-zinc-700">Comunas del distrito:</strong> {legislator.communes}
              </p>
            )}

            {legislator.curriculumUrl && (
              <div className="pt-2">
                <a
                  href={legislator.curriculumUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-800 hover:text-zinc-950 font-medium underline underline-offset-2"
                >
                  <span>Ver perfil oficial en portal de {portalName}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tarjetas de Metricas KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Asistencia a Sala</span>
            <Calendar className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 font-mono">
            {attendanceNumeric > 0 ? `${attendanceNumeric.toFixed(1)}%` : "Sin registro"}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Promedio ponderado en sesiones</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Mociones de Autoría</span>
            <FileText className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 font-mono">
            {authoredBills.length > 0 ? authoredBills.length : metrics?.totalBillsAuthored || 0}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Proyectos ingresados como autor</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Votaciones en Sala</span>
            <Vote className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 font-mono">
            {metrics?.totalVotesCast || recentBallots.length}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Votaciones nominales registradas</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Efectividad Legislativa</span>
            <Award className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 font-mono">
            {metrics?.legislativeEffectiveness ? `${metrics.legislativeEffectiveness}%` : "0.00%"}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Mociones convertidas en Ley</p>
        </div>
      </div>

      {/* Historial de Asistencia a Sala */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Historial de Asistencia a Sala</h2>
            <p className="text-xs text-zinc-500">
              Desglose anual de sesiones celebradas, asistencias efectivas y ausencias registradas.
            </p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded font-mono">
            {attendanceList.length} {attendanceList.length === 1 ? "período" : "períodos"}
          </span>
        </div>

        {attendanceList.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            Aún no se han sincronizado registros anuales de asistencia para este parlamentario.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 pr-4 font-semibold">Año</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Sesiones</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Asistidas</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Justificadas</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Injustificadas</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Tasa de Asistencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono">
                {attendanceList.map((row) => {
                  const rate = Number(row.attendanceRate);
                  return (
                    <tr key={row.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 pr-4 font-semibold text-zinc-900">{row.year}</td>
                      <td className="py-3 px-3 text-right text-zinc-700">{row.totalSessions}</td>
                      <td className="py-3 px-3 text-right text-emerald-700 font-medium">
                        {row.attendedSessions}
                      </td>
                      <td className="py-3 px-3 text-right text-amber-700">{row.justifiedAbsences}</td>
                      <td className="py-3 px-3 text-right text-rose-700">{row.unjustifiedAbsences}</td>
                      <td className="py-3 pl-4 text-right">
                        <div className="inline-flex items-center gap-2.5 justify-end">
                          <div className="w-20 h-1.5 bg-zinc-100 rounded-full overflow-hidden hidden sm:block">
                            <div
                              className="h-full bg-zinc-900 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
                            />
                          </div>
                          <span className="font-semibold text-zinc-900 w-14 text-right">
                            {rate.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Historial de Votos Nominales */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Registro de Votaciones en Sala</h2>
            <p className="text-xs text-zinc-500">
              Postura oficial registrada en votaciones nominales de Sala.
            </p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded font-mono">
            {recentBallots.length} registros
          </span>
        </div>

        {recentBallots.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            Aún no se han indexado votaciones históricas para este parlamentario en la base de datos local.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentBallots.map((ballot) => (
              <div
                key={ballot.votingId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    {ballot.bulletinNumber && (
                      <span className="font-mono text-[11px] bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                        Boletín {ballot.bulletinNumber}
                      </span>
                    )}
                    <span className="text-[11px] text-zinc-400 font-mono">{ballot.votingDate}</span>
                  </div>
                  <p className="text-xs font-medium text-zinc-800 leading-snug">{ballot.subject}</p>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <VoteBadge choice={ballot.voteChoice} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Proyectos de Ley de su Autoria */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              Proyectos de Ley Presentados (Mociones)
            </h2>
            <p className="text-xs text-zinc-500">
              Iniciativas parlamentarias donde figura como autor o coautor.
            </p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded font-mono">
            {authoredBills.length} proyectos
          </span>
        </div>

        {authoredBills.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            No hay mociones registradas recientemente para este legislador.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {authoredBills.map((b) => (
              <div
                key={b.bulletinNumber}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                      Boletín {b.bulletinNumber}
                    </span>
                    {b.entryDate && (
                      <span className="text-[11px] text-zinc-400">Ingreso: {b.entryDate}</span>
                    )}
                    {b.currentStatus && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
                        {b.currentStatus}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-zinc-800 leading-snug">{b.title}</p>
                </div>

                {b.documentUrl && (
                  <a
                    href={b.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs text-zinc-800 hover:text-zinc-950 inline-flex items-center gap-1 font-medium underline underline-offset-2"
                  >
                    <span>Ver documento</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function VoteBadge({ choice }: { choice: string }) {
  const norm = choice.toUpperCase();
  if (norm === "SI" || norm === "A FAVOR" || norm === "AFIRMATIVO") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>A favor</span>
      </span>
    );
  }
  if (norm === "NO" || norm === "EN CONTRA") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
        <XCircle className="w-3.5 h-3.5" />
        <span>En contra</span>
      </span>
    );
  }
  if (norm === "ABSTENCION" || norm === "ABSTENCIÓN") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <MinusCircle className="w-3.5 h-3.5" />
        <span>Abstención</span>
      </span>
    );
  }
  if (norm === "PAREO") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-zinc-100 text-zinc-700 border border-zinc-200">
        <span>Pareo</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-zinc-100 text-zinc-600 border border-zinc-200">
      <HelpCircle className="w-3.5 h-3.5" />
      <span>{norm === "AUSENTE" ? "Ausente" : choice}</span>
    </span>
  );
}
