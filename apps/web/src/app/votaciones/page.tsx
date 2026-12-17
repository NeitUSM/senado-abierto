import { db, votings, desc, eq } from "@politicos/database";
import { Vote, Calendar, CheckCircle2, XCircle, MinusCircle, Landmark, Building2 } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import type { Chamber } from "@politicos/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Votaciones en Sala | Congreso Abierto Chile",
  description:
    "Registro de votaciones nominales de proyectos de ley en la Sala del Senado y la Cámara de Diputadas y Diputados de Chile.",
};

interface Props {
  searchParams: Promise<{ camara?: string }>;
}

export default async function VotacionesPage({ searchParams }: Props) {
  const params = await searchParams;
  const rawCamara = (params.camara || "ALL").toUpperCase();
  const selectedChamber: "ALL" | Chamber =
    rawCamara === "SENADO" || rawCamara === "CAMARA" ? rawCamara : "ALL";

  const recentVotings =
    selectedChamber === "ALL"
      ? await db.query.votings.findMany({
          orderBy: [desc(votings.votingDate)],
          limit: 60,
        })
      : await db.query.votings.findMany({
          where: eq(votings.chamber, selectedChamber),
          orderBy: [desc(votings.votingDate)],
          limit: 60,
        });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700">
            <Vote className="w-3.5 h-3.5 text-zinc-900" />
            <span>Salas de Sesiones — Senado y Cámara de Diputados</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Votaciones Legislativas Nominales
          </h1>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Consulte el resultado oficial de las votaciones tratadas en Sala tanto en el Senado como en la Cámara de
            Diputadas y Diputados.
          </p>
        </div>
      </div>

      {/* Filtro Server-Side por Camara */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/votaciones"
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
            selectedChamber === "ALL"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Vote className="w-3.5 h-3.5" />
          <span>Ambas Cámaras</span>
        </Link>

        <Link
          href="/votaciones?camara=SENADO"
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
            selectedChamber === "SENADO"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Landmark className="w-3.5 h-3.5" />
          <span>Senado</span>
        </Link>

        <Link
          href="/votaciones?camara=CAMARA"
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
            selectedChamber === "CAMARA"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Cámara de Diputados</span>
        </Link>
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
            <p className="font-medium text-zinc-700">
              Aún no se han sincronizado votaciones para esta vista en la base de datos local.
            </p>
            <p className="text-xs text-zinc-500">
              Ejecute <code className="font-mono bg-zinc-100 px-1.5 py-0.5 rounded">pnpm scraper:votings</code> o{" "}
              <code className="font-mono bg-zinc-100 px-1.5 py-0.5 rounded">pnpm scraper:camara-votings</code> para
              poblar este módulo.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentVotings.map((voting) => {
              const isCamara = voting.chamber === "CAMARA";
              return (
                <div key={voting.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold text-[11px] border ${
                          isCamara
                            ? "bg-slate-100 text-slate-800 border-slate-200"
                            : "bg-zinc-900 text-white border-zinc-900"
                        }`}
                      >
                        {isCamara ? <Building2 className="w-3 h-3" /> : <Landmark className="w-3 h-3" />}
                        <span>{isCamara ? "Cámara" : "Senado"}</span>
                      </span>

                      {voting.bulletinNumber && (
                        <span className="font-mono bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-semibold">
                          Boletín {voting.bulletinNumber}
                        </span>
                      )}

                      <span className="text-zinc-500 flex items-center gap-1 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        {voting.votingDate}
                      </span>

                      {voting.sessionNumber && (
                        <>
                          <span className="text-zinc-400">•</span>
                          <span className="text-zinc-500">Sesión {voting.sessionNumber}</span>
                        </>
                      )}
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

                  {(voting.result || voting.quorum) && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {voting.result && (
                        <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
                          Resultado: {voting.result}
                        </span>
                      )}
                      {voting.quorum && (
                        <span className="inline-block text-[11px] px-2 py-0.5 rounded bg-zinc-50 text-zinc-600 border border-zinc-200">
                          {voting.quorum}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
