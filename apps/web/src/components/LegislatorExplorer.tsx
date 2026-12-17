"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Mail,
  ChevronRight,
  Users,
  Filter,
  Calendar,
  FileText,
  ArrowUpDown,
  Building2,
  Landmark,
} from "lucide-react";
import type { Chamber } from "@politicos/types";

export interface ExplorerLegislatorItem {
  id: number;
  chamber: Chamber;
  parlId: number;
  slug: string;
  fullName: string;
  firstName: string;
  lastNamePaternal: string;
  party: string;
  region: string;
  constituency: number;
  communes: string | null;
  email: string | null;
  photoUrl: string | null;
  attendanceRateAvg: number | null;
  totalVotesCast: number;
  totalBillsAuthored: number;
  totalBillsPassed: number;
}

type ChamberFilter = "ALL" | Chamber;
type SortOption = "NAME_ASC" | "ATTENDANCE_DESC" | "ATTENDANCE_ASC" | "BILLS_DESC" | "BILLS_ASC";
type NumericOperator = "ANY" | "GT" | "GTE" | "LT" | "LTE";

interface Props {
  initialLegislators: ExplorerLegislatorItem[];
  initialChamber?: ChamberFilter;
}

function getInitials(firstName: string, lastNamePaternal: string, fullName: string): string {
  const f = firstName.trim()[0] || "";
  const l = lastNamePaternal.trim()[0] || "";
  if (f && l) return `${f}${l}`.toUpperCase();
  const parts = fullName.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

export function LegislatorExplorer({ initialLegislators, initialChamber = "ALL" }: Props) {
  const [selectedChamber, setSelectedChamber] = useState<ChamberFilter>(initialChamber);
  const [query, setQuery] = useState("");
  const [selectedParty, setSelectedParty] = useState<string>("ALL");
  const [selectedRegion, setSelectedRegion] = useState<string>("ALL");
  const [attendanceOp, setAttendanceOp] = useState<NumericOperator>("ANY");
  const [attendanceThreshold, setAttendanceThreshold] = useState<string>("");
  const [billsOp, setBillsOp] = useState<NumericOperator>("ANY");
  const [billsThreshold, setBillsThreshold] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("NAME_ASC");

  useEffect(() => {
    setSelectedChamber(initialChamber);
  }, [initialChamber]);

  const counts = useMemo(() => {
    let senado = 0;
    let camara = 0;
    for (const l of initialLegislators) {
      if (l.chamber === "SENADO") senado++;
      else if (l.chamber === "CAMARA") camara++;
    }
    return { all: initialLegislators.length, senado, camara };
  }, [initialLegislators]);

  const chamberScoped = useMemo(() => {
    if (selectedChamber === "ALL") return initialLegislators;
    return initialLegislators.filter((l) => l.chamber === selectedChamber);
  }, [initialLegislators, selectedChamber]);

  const parties = useMemo(() => {
    const set = new Set(chamberScoped.map((s) => s.party).filter(Boolean));
    return Array.from(set).sort();
  }, [chamberScoped]);

  const regions = useMemo(() => {
    const set = new Set(chamberScoped.map((s) => s.region).filter(Boolean));
    return Array.from(set).sort();
  }, [chamberScoped]);

  const filteredLegislators = useMemo(() => {
    const q = query
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

    const parsedThreshold =
      attendanceOp !== "ANY" && attendanceThreshold.trim() !== ""
        ? Number(attendanceThreshold.replace(",", "."))
        : null;
    const hasValidThreshold =
      parsedThreshold !== null && Number.isFinite(parsedThreshold) && parsedThreshold >= 0 && parsedThreshold <= 100;

    const parsedBillsThreshold =
      billsOp !== "ANY" && billsThreshold.trim() !== "" ? Number(billsThreshold) : null;
    const hasValidBillsThreshold =
      parsedBillsThreshold !== null && Number.isFinite(parsedBillsThreshold) && parsedBillsThreshold >= 0;

    const filtered = chamberScoped.filter((leg) => {
      if (selectedParty !== "ALL" && leg.party !== selectedParty) return false;
      if (selectedRegion !== "ALL" && leg.region !== selectedRegion) return false;

      if (hasValidThreshold) {
        if (leg.attendanceRateAvg === null || leg.attendanceRateAvg <= 0) return false;
        if (attendanceOp === "GT" && !(leg.attendanceRateAvg > parsedThreshold)) return false;
        if (attendanceOp === "GTE" && !(leg.attendanceRateAvg >= parsedThreshold)) return false;
        if (attendanceOp === "LT" && !(leg.attendanceRateAvg < parsedThreshold)) return false;
        if (attendanceOp === "LTE" && !(leg.attendanceRateAvg <= parsedThreshold)) return false;
      }

      if (hasValidBillsThreshold) {
        const count = leg.totalBillsAuthored;
        if (billsOp === "GT" && !(count > parsedBillsThreshold)) return false;
        if (billsOp === "GTE" && !(count >= parsedBillsThreshold)) return false;
        if (billsOp === "LT" && !(count < parsedBillsThreshold)) return false;
        if (billsOp === "LTE" && !(count <= parsedBillsThreshold)) return false;
      }

      if (!q) return true;

      const territoryLabel =
        leg.chamber === "CAMARA" ? `distrito ${leg.constituency}` : `circunscripcion ${leg.constituency}`;
      const haystack = `${leg.fullName} ${leg.party} ${leg.region} ${territoryLabel} ${leg.communes || ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      return haystack.includes(q);
    });

    if (sortBy === "ATTENDANCE_DESC") {
      return [...filtered].sort((a, b) => (b.attendanceRateAvg ?? -1) - (a.attendanceRateAvg ?? -1));
    }
    if (sortBy === "ATTENDANCE_ASC") {
      return [...filtered].sort((a, b) => (a.attendanceRateAvg ?? 101) - (b.attendanceRateAvg ?? 101));
    }
    if (sortBy === "BILLS_DESC") {
      return [...filtered].sort((a, b) => b.totalBillsAuthored - a.totalBillsAuthored);
    }
    if (sortBy === "BILLS_ASC") {
      return [...filtered].sort((a, b) => a.totalBillsAuthored - b.totalBillsAuthored);
    }
    return [...filtered].sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));
  }, [
    chamberScoped,
    query,
    selectedParty,
    selectedRegion,
    attendanceOp,
    attendanceThreshold,
    billsOp,
    billsThreshold,
    sortBy,
  ]);

  return (
    <div className="space-y-6">
      {/* Selector de Camara */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedChamber("ALL");
            setSelectedParty("ALL");
            setSelectedRegion("ALL");
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            selectedChamber === "ALL"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Congreso Completo</span>
          <span
            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
              selectedChamber === "ALL" ? "bg-zinc-800 text-zinc-200" : "bg-zinc-100 text-zinc-600"
            }`}
          >
            {counts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedChamber("SENADO");
            setSelectedParty("ALL");
            setSelectedRegion("ALL");
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            selectedChamber === "SENADO"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Landmark className="w-3.5 h-3.5" />
          <span>Senado</span>
          <span
            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
              selectedChamber === "SENADO" ? "bg-zinc-800 text-zinc-200" : "bg-zinc-100 text-zinc-600"
            }`}
          >
            {counts.senado}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedChamber("CAMARA");
            setSelectedParty("ALL");
            setSelectedRegion("ALL");
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            selectedChamber === "CAMARA"
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Cámara de Diputados</span>
          <span
            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
              selectedChamber === "CAMARA" ? "bg-zinc-800 text-zinc-200" : "bg-zinc-100 text-zinc-600"
            }`}
          >
            {counts.camara}
          </span>
        </button>
      </div>

      {/* Controles de Busqueda y Filtros */}
      <div className="bg-white p-4 rounded-lg border border-zinc-200 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, partido, región, distrito o comuna..."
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

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Condición de asistencia"
              value={attendanceOp}
              onChange={(e) => {
                const nextOp = e.target.value as NumericOperator;
                setAttendanceOp(nextOp);
                if (nextOp === "ANY") {
                  setAttendanceThreshold("");
                } else if (attendanceThreshold.trim() === "") {
                  setAttendanceThreshold(nextOp === "LT" || nextOp === "LTE" ? "80" : "90");
                }
              }}
              className="px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            >
              <option value="ANY">Asistencia: Todas</option>
              <option value="GTE">Asistencia ≥ (al menos)</option>
              <option value="GT">Asistencia &gt; (más de)</option>
              <option value="LTE">Asistencia ≤ (como máximo)</option>
              <option value="LT">Asistencia &lt; (menos de)</option>
            </select>

            {attendanceOp !== "ANY" && (
              <div className="relative flex items-center">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  aria-label="Porcentaje de asistencia"
                  value={attendanceThreshold}
                  onChange={(e) => setAttendanceThreshold(e.target.value)}
                  placeholder="85"
                  className="w-20 pl-2.5 pr-6 py-1.5 bg-white border border-zinc-300 rounded font-mono text-xs text-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                />
                <span className="absolute right-2 text-zinc-500 font-mono text-[11px] pointer-events-none">%</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Condición de proyectos de ley o mociones"
              value={billsOp}
              onChange={(e) => {
                const nextOp = e.target.value as NumericOperator;
                setBillsOp(nextOp);
                if (nextOp === "ANY") {
                  setBillsThreshold("");
                } else if (billsThreshold.trim() === "") {
                  setBillsThreshold(nextOp === "LT" || nextOp === "LTE" ? "5" : "10");
                }
              }}
              className="px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            >
              <option value="ANY">Mociones: Todas</option>
              <option value="GTE">Mociones ≥ (al menos)</option>
              <option value="GT">Mociones &gt; (más de)</option>
              <option value="LTE">Mociones ≤ (como máximo)</option>
              <option value="LT">Mociones &lt; (menos de)</option>
            </select>

            {billsOp !== "ANY" && (
              <input
                type="number"
                min={0}
                step="1"
                aria-label="Cantidad de proyectos o mociones"
                value={billsThreshold}
                onChange={(e) => setBillsThreshold(e.target.value)}
                placeholder="10"
                className="w-20 px-2.5 py-1.5 bg-white border border-zinc-300 rounded font-mono text-xs text-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
            )}
          </div>

          <div className="flex items-center gap-1.5 text-zinc-500 font-medium sm:ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            >
              <option value="NAME_ASC">Ordenar: Nombre (A-Z)</option>
              <option value="ATTENDANCE_DESC">Ordenar: Mayor asistencia</option>
              <option value="ATTENDANCE_ASC">Ordenar: Menor asistencia</option>
              <option value="BILLS_DESC">Ordenar: Más mociones</option>
              <option value="BILLS_ASC">Ordenar: Menos mociones</option>
            </select>
          </div>

          {(query ||
            selectedParty !== "ALL" ||
            selectedRegion !== "ALL" ||
            attendanceOp !== "ANY" ||
            billsOp !== "ANY") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedParty("ALL");
                setSelectedRegion("ALL");
                setAttendanceOp("ANY");
                setAttendanceThreshold("");
                setBillsOp("ANY");
                setBillsThreshold("");
              }}
              className="text-zinc-500 hover:text-zinc-900 underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Contador */}
      <div className="flex items-center justify-between text-xs text-zinc-500 px-1">
        <span>
          Mostrando <strong className="text-zinc-800">{filteredLegislators.length}</strong> de {chamberScoped.length}{" "}
          {selectedChamber === "SENADO"
            ? "senadores"
            : selectedChamber === "CAMARA"
            ? "diputados"
            : "parlamentarios"}
        </span>
      </div>

      {filteredLegislators.length === 0 ? (
        <div className="bg-white rounded-lg border border-dashed border-zinc-300 p-12 text-center">
          <Users className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
          <p className="text-zinc-700 font-medium text-sm">
            No se encontraron parlamentarios con los criterios aplicados.
          </p>
          <p className="text-zinc-500 text-xs mt-1">
            Prueba borrando los filtros o ajustando el texto de búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLegislators.map((leg) => {
            const href = leg.chamber === "CAMARA" ? `/diputados/${leg.slug}` : `/senadores/${leg.slug}`;
            const territory =
              leg.chamber === "CAMARA"
                ? `Distrito ${leg.constituency}`
                : `Circunscripción ${leg.constituency}`;
            const hasAttendance = leg.attendanceRateAvg !== null && leg.attendanceRateAvg > 0;

            return (
              <Link
                key={`${leg.chamber}-${leg.parlId}`}
                href={href}
                className="group bg-white rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3.5 mb-3">
                    <div className="w-12 h-14 bg-zinc-100 rounded border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {leg.photoUrl ? (
                        <img
                          src={leg.photoUrl}
                          alt={leg.fullName}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="text-xs font-semibold tracking-wider text-zinc-600">
                          {getInitials(leg.firstName, leg.lastNamePaternal, leg.fullName)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-zinc-900 text-sm leading-tight truncate group-hover:text-zinc-700">
                        {leg.fullName}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[11px] font-semibold rounded border ${
                            leg.chamber === "CAMARA"
                              ? "bg-slate-100 text-slate-800 border-slate-200"
                              : "bg-zinc-900 text-white border-zinc-900"
                          }`}
                        >
                          {leg.chamber === "CAMARA" ? "Cámara" : "Senado"}
                        </span>
                        <span className="inline-block px-2 py-0.5 text-[11px] font-medium rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                          {leg.party}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-zinc-600 mt-2 border-t border-zinc-100 pt-2.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">
                        {territory} — {leg.region}
                      </span>
                    </div>
                    {leg.communes && (
                      <p className="text-[11px] text-zinc-500 truncate pl-5" title={leg.communes}>
                        {leg.communes}
                      </p>
                    )}
                    {leg.email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="truncate font-mono text-[11px]">{leg.email}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasAttendance ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-200 px-1.5 py-0.5 rounded">
                        <Calendar className="w-3 h-3 text-zinc-500" />
                        <span>{leg.attendanceRateAvg?.toFixed(1)}%</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-zinc-400">Sin asistencia</span>
                    )}

                    <span
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-200 px-1.5 py-0.5 rounded"
                      title="Mociones y proyectos de ley presentados como autor o coautor"
                    >
                      <FileText className="w-3 h-3 text-zinc-500" />
                      <span>{leg.totalBillsAuthored} moc.</span>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-0.5 font-medium text-zinc-800 group-hover:translate-x-0.5 transition-transform shrink-0">
                    <span>Ver ficha</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
