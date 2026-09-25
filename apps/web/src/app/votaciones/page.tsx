import { db, votings, desc } from "@politicos/database";
import { Vote, Calendar, CheckCircle2, XCircle, MinusCircle, FileText } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Votaciones en Sala | Senado Abierto Chile",
  description: "Registro de votaciones nominales de proyectos de ley en la Sala del Senado de Chile.",
};

export default async function VotacionesPage() {
  const recentVotings = await db.query.votings.findMany({
    orderBy: [desc(votings.votingDate)],
    limit: 50,
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700">
            <Vote className="w-3.5 h-3.5 text-zinc-900" />
            <span>Sala de Sesiones del Senado</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Votaciones Legislativas Nominales
          </h1>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Consulte el resultado oficial de las votaciones de proyectos de ley tratados en la Sala del Senado y el
            desglose individual de votos de cada parlamentario.
          </p>
        </div>
      </div>

      {/* Listado de Votaciones */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <h2 className="text-base font-semibold text-zinc-900">Votaciones Recientes</h2>
          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-1 rounded font-mono">
            {recentVotings.length} registradas
          </span>
        </div>

        {recentVotings.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-sm space-y-2">
            <p className="font-medium text-zinc-700">Aún no se han sincronizado votaciones en la base de datos local.</p>
            <p className="text-xs text-zinc-500">
              Ejecute el comando de sincronización de proyectos y votaciones para poblar este módulo con los boletines del Senado.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentVotings.map((voting) => (
              <div key={voting.id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-semibold">
                      Boletín {voting.bulletinNumber}
                    </span>
                    <span className="text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      {voting.votingDate}
                    </span>
                    <span className="text-zinc-400">•</span>
                    <span className="text-zinc-500">Sesión {voting.sessionNumber}</span>
                  </div>

                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {voting.votesYes} Sí
                    </span>
                    <span className="text-rose-700 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> {voting.votesNo} No
                    </span>
                    <span className="text-amber-700 flex items-center gap-1">
                      <MinusCircle className="w-3.5 h-3.5" /> {voting.votesAbstain} Abst.
                    </span>
                  </div>
                </div>

                <p className="text-sm font-medium text-zinc-900 leading-snug">{voting.subject}</p>

                {voting.result && (
                  <div className="pt-1">
                    <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
                      Resultado: {voting.result}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
