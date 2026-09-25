"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, MapPin, Mail, ChevronRight, Users, Filter } from "lucide-react";
import type { Senator } from "@politicos/types";

interface Props {
  initialSenators: Senator[];
}

export function SenatorExplorer({ initialSenators }: Props) {
  const [query, setQuery] = useState("");
  const [selectedParty, setSelectedParty] = useState<string>("ALL");
  const [selectedRegion, setSelectedRegion] = useState<string>("ALL");

  const parties = useMemo(() => {
    const set = new Set(initialSenators.map((s) => s.party).filter(Boolean));
    return Array.from(set).sort();
  }, [initialSenators]);

  const regions = useMemo(() => {
    const set = new Set(initialSenators.map((s) => s.region).filter(Boolean));
    return Array.from(set).sort();
  }, [initialSenators]);

  const filteredSenators = useMemo(() => {
    const q = query.toLowerCase().trim();
    return initialSenators.filter((senator) => {
      const matchesText =
        !q ||
        senator.fullName.toLowerCase().includes(q) ||
        senator.party.toLowerCase().includes(q) ||
        senator.region.toLowerCase().includes(q);

      const matchesParty = selectedParty === "ALL" || senator.party === selectedParty;
      const matchesRegion = selectedRegion === "ALL" || senator.region === selectedRegion;

      return matchesText && matchesParty && matchesRegion;
    });
  }, [initialSenators, query, selectedParty, selectedRegion]);

  return (
    <div className="space-y-6">
      {/* Controles de Búsqueda y Filtros */}
      <div className="bg-white p-4 rounded-lg border border-zinc-200 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, partido o región..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:bg-white text-zinc-900 placeholder-zinc-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-zinc-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtros:</span>
          </div>

          <select
            value={selectedParty}
            onChange={(e) => setSelectedParty(e.target.value)}
            className="px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          >
            <option value="ALL">Todos los partidos ({parties.length})</option>
            {parties.map((party) => (
              <option key={party} value={party}>
                {party}
              </option>
            ))}
          </select>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          >
            <option value="ALL">Todas las regiones ({regions.length})</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          {(query || selectedParty !== "ALL" || selectedRegion !== "ALL") && (
            <button
              onClick={() => {
                setQuery("");
                setSelectedParty("ALL");
                setSelectedRegion("ALL");
              }}
              className="text-zinc-500 hover:text-zinc-900 underline ml-auto cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Resultados de Senadores */}
      <div className="flex items-center justify-between text-xs text-zinc-500 px-1">
        <span>Mostrando {filteredSenators.length} de {initialSenators.length} senadores</span>
      </div>

      {filteredSenators.length === 0 ? (
        <div className="bg-white rounded-lg border border-dashed border-zinc-300 p-12 text-center">
          <Users className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
          <p className="text-zinc-700 font-medium text-sm">No se encontraron senadores con los criterios aplicados.</p>
          <p className="text-zinc-500 text-xs mt-1">Prueba borrando los filtros o ajustando el texto de búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSenators.map((senator) => (
            <Link
              key={senator.parlId}
              href={`/senadores/${senator.slug}`}
              className="group bg-white rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3.5 mb-3">
                  <div className="w-12 h-14 bg-zinc-100 rounded border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {senator.photoUrl ? (
                      <img
                        src={senator.photoUrl}
                        alt={senator.fullName}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          // Si la imagen falla, muestra iniciales
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <Users className="w-5 h-5 text-zinc-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-zinc-900 text-sm leading-tight truncate group-hover:text-institutional-700">
                      {senator.fullName}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="inline-block px-2 py-0.5 text-xs font-medium rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                        {senator.party}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-zinc-600 mt-2 border-t border-zinc-100 pt-2.5">
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{senator.region}</span>
                  </div>
                  {senator.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate font-mono text-[11px]">{senator.email}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-xs font-medium text-institutional-700 group-hover:translate-x-0.5 transition-transform">
                <span>Ver expediente legislativo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
