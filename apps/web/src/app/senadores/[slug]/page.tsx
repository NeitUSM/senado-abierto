import { db, senators, senatorMetrics, attendances, bills, billAuthors, votings, ballots, eq, desc } from "@politicos/database";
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
  Users,
} from "lucide-react";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const senator = await db.query.senators.findFirst({
    where: eq(senators.slug, slug),
  });

  if (!senator) {
    return { title: "Senador no encontrado | Senado Abierto" };
  }

  return {
    title: `${senator.fullName} (${senator.party}) | Ficha Parlamentaria`,
    description: `Registro oficial de asistencia, proyectos presentados y votaciones nominales de ${senator.fullName} en el Senado de Chile.`,
  };
}

export default async function SenatorProfilePage({ params }: Props) {
  const { slug } = await params;

  const senator = await db.query.senators.findFirst({
    where: eq(senators.slug, slug),
  });

  if (!senator) {
    notFound();
  }

  // Cargar métricas consolidadas si existen
  const metrics = await db.query.senatorMetrics.findFirst({
    where: eq(senatorMetrics.senatorId, senator.id),
  });

  // Cargar asistencias históricas
  const attendanceList = await db.query.attendances.findMany({
    where: eq(attendances.senatorId, senator.id),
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
    .where(eq(billAuthors.senatorId, senator.id))
    .limit(20);

  // Cargar últimos votos individuales del senador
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
    .where(eq(ballots.senatorId, senator.id))
    .orderBy(desc(votings.votingDate))
    .limit(25);

  return (
    <div className="space-y-8">
      {/* Navegación de retorno */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al Directorio de Senadores</span>
        </Link>
      </div>

      {/* Encabezado del Perfil */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-28 h-36 bg-zinc-100 rounded-lg border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
            {senator.photoUrl ? (
              <img
                src={senator.photoUrl}
                alt={senator.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              <Users className="w-10 h-10 text-zinc-400" />
            )}
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                {senator.party}
              </span>
              <span className="text-xs text-zinc-500">•</span>
              <span className="text-xs text-zinc-600 font-medium">
                Circunscripción {senator.constituency}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              {senator.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600 pt-1">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>{senator.region}</span>
              </div>
              {senator.email && (
                <div className="flex items-center gap-1.5 font-mono">
                  <Mail className="w-4 h-4 text-zinc-400 shrink-0" />
                  <a href={`mailto:${senator.email}`} className="hover:underline text-zinc-800">
                    {senator.email}
                  </a>
                </div>
              )}
              {senator.phone && (
                <div className="flex items-center gap-1.5 font-mono">
                  <Phone className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span>{senator.phone}</span>
                </div>
              )}
            </div>

            {senator.curriculumUrl && (
              <div className="pt-2">
                <a
                  href={senator.curriculumUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-institutional-700 hover:text-institutional-900 font-medium hover:underline"
                >
                  <span>Ver perfil oficial en portal del Senado</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tarjetas de Métricas KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Asistencia a Sala</span>
            <Calendar className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900">
            {metrics?.attendanceRateAvg ? `${metrics.attendanceRateAvg}%` : "En proceso"}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Promedio de asistencia a sesiones</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Mociones de Autoría</span>
            <FileText className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900">
            {authoredBills.length > 0 ? authoredBills.length : metrics?.totalBillsAuthored || 0}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Proyectos ingresados como autor</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Votaciones en Sala</span>
            <Vote className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900">
            {metrics?.totalVotesCast || recentBallots.length}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Votaciones nominales registradas</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 mb-2">
            <span className="text-xs font-medium">Efectividad Legislativa</span>
            <Award className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900">
            {metrics?.legislativeEffectiveness ? `${metrics.legislativeEffectiveness}%` : "0%"}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Mociones convertidas en Ley</p>
        </div>
      </div>

      {/* Historial de Votos Nominales */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Registro de Votaciones en Sala</h2>
            <p className="text-xs text-zinc-500">Postura oficial del senador en debates legislativos de Sala.</p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded font-mono">
            {recentBallots.length} registros
          </span>
        </div>

        {recentBallots.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            Aún no se han indexado votaciones históricas para este senador en la base de datos local.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentBallots.map((ballot) => (
              <div key={ballot.votingId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                      Boletín {ballot.bulletinNumber}
                    </span>
                    <span className="text-[11px] text-zinc-400">{ballot.votingDate}</span>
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

      {/* Proyectos de Ley de su Autoría */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Proyectos de Ley Presentados (Mociones)</h2>
            <p className="text-xs text-zinc-500">Iniciativas parlamentarias donde figura como autor o coautor.</p>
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
              <div key={b.bulletinNumber} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                      Boletín {b.bulletinNumber}
                    </span>
                    {b.entryDate && <span className="text-[11px] text-zinc-400">Ingreso: {b.entryDate}</span>}
                    {b.currentStatus && (
                      <span className="text-[11px] px-1.5 py-0.2 rounded bg-zinc-100 text-zinc-600">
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
                    className="shrink-0 text-xs text-institutional-700 hover:text-institutional-900 inline-flex items-center gap-1 font-medium"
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
  if (norm === "SI" || norm === "A FAVOR") {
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
  if (norm === "ABSTENCION") {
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
      <span>{choice}</span>
    </span>
  );
}
