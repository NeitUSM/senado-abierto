import { XMLParser } from "fast-xml-parser";
import type { VoteChoice } from "@politicos/types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: true,
});

// Mapeo oficial de los 28 distritos electorales de Chile (Ley N° 20.840) a su region
const DISTRICT_TO_REGION: Record<number, string> = {
  1: "Región de Arica y Parinacota",
  2: "Región de Tarapacá",
  3: "Región de Antofagasta",
  4: "Región de Atacama",
  5: "Región de Coquimbo",
  6: "Región de Valparaíso",
  7: "Región de Valparaíso",
  8: "Región Metropolitana de Santiago",
  9: "Región Metropolitana de Santiago",
  10: "Región Metropolitana de Santiago",
  11: "Región Metropolitana de Santiago",
  12: "Región Metropolitana de Santiago",
  13: "Región Metropolitana de Santiago",
  14: "Región Metropolitana de Santiago",
  15: "Región del Libertador General Bernardo O'Higgins",
  16: "Región del Libertador General Bernardo O'Higgins",
  17: "Región del Maule",
  18: "Región del Maule",
  19: "Región de Ñuble",
  20: "Región del Biobío",
  21: "Región del Biobío",
  22: "Región de La Araucanía",
  23: "Región de La Araucanía",
  24: "Región de Los Ríos",
  25: "Región de Los Lagos",
  26: "Región de Los Lagos",
  27: "Región de Aysén del General Carlos Ibáñez del Campo",
  28: "Región de Magallanes y de la Antártica Chilena",
};

const LOWERCASE_PARTICLES = new Set(["de", "del", "la", "las", "los", "y", "e", "von", "van", "san", "santa"]);

function formatSpanishTitleCase(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  return cleaned
    .toLowerCase()
    .split(" ")
    .map((word, index) => {
      if (index > 0 && LOWERCASE_PARTICLES.has(word)) {
        return word;
      }
      if (word.includes("'")) {
        return word
          .split("'")
          .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
          .join("'");
      }
      return word[0].toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function extractText(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "object" && "#text" in (val as Record<string, unknown>)) {
    return String((val as Record<string, unknown>)["#text"] ?? "").trim();
  }
  return String(val).trim();
}

function extractAttr(val: unknown, attr: string): string | null {
  if (val && typeof val === "object") {
    const record = val as Record<string, unknown>;
    const key = `@_${attr}`;
    if (record[key] !== undefined && record[key] !== null) {
      return String(record[key]).trim();
    }
  }
  return null;
}

export interface NormalizedDiputado {
  parlId: number;
  primaryFirstName: string;
  firstName: string;
  lastNamePaternal: string;
  lastNameMaternal: string;
  fullName: string;
  party: string;
  region: string;
  constituency: number; // Numero de Distrito (1..28)
  communes: string | null;
  email: string | null;
  phone: string | null;
  curriculumUrl: string;
  photoUrl: string | null;
}

export interface CamaraSession {
  id: number;
  number: string;
  startDate: string;
  type: string;
  status: string;
  isCelebrated: boolean;
}

export interface CamaraSessionAttendanceItem {
  diputadoId: number;
  attended: boolean;
  justified: boolean;
  justification: string | null;
}

export interface CamaraVotingSummary {
  id: string;
  description: string;
  bulletinNumber: string | null;
  bulletinRaw: number | null;
  votingDate: string;
  votesYes: number;
  votesNo: number;
  votesAbstain: number;
  votesDispensado: number;
  quorum: string | null;
  result: string | null;
  votingType: string | null;
}

export interface CamaraVotingDetail extends CamaraVotingSummary {
  ballots: Array<{
    diputadoId: number;
    voteChoice: VoteChoice;
  }>;
  votesPair: number;
}

export class CamaraClient {
  private baseUrl = "https://opendata.camara.cl/camaradiputados/WServices";

  private async fetchXml(service: string, method: string, params?: Record<string, string | number>): Promise<any> {
    const query = params
      ? "?" +
        Object.entries(params)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join("&")
      : "";
    const url = `${this.baseUrl}/${service}/${method}${query}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CongresoAbiertoChileBot/1.0)",
        Accept: "application/xml, text/xml",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} al consultar ${url}`);
    }

    const xmlText = await res.text();
    return parser.parse(xmlText);
  }

  /**
   * Obtiene los 155 diputados en ejercicio del periodo legislativo actual.
   */
  async getDiputadosPeriodoActual(): Promise<NormalizedDiputado[]> {
    const parsed = await this.fetchXml("WSDiputado.asmx", "retornarDiputadosPeriodoActual");
    const items = asArray(parsed?.DiputadosPeriodoColeccion?.DiputadoPeriodo);

    return items
      .map((item: any): NormalizedDiputado | null => {
        const dip = item?.Diputado;
        if (!dip || !dip.Id) return null;

        const parlId = Number(dip.Id);
        const rawFirst1 = extractText(dip.Nombre);
        const rawFirst2 = extractText(dip.Nombre2);
        const primaryFirstName = formatSpanishTitleCase(rawFirst1);
        const firstName = formatSpanishTitleCase([rawFirst1, rawFirst2].filter(Boolean).join(" "));
        const lastNamePaternal = formatSpanishTitleCase(extractText(dip.ApellidoPaterno));
        const lastNameMaternal = formatSpanishTitleCase(extractText(dip.ApellidoMaterno));
        const fullName = [firstName, lastNamePaternal, lastNameMaternal].filter(Boolean).join(" ").trim();

        // Tomar la militancia mas reciente
        const militancias = asArray(dip.Militancias?.Militancia);
        let party = "Independiente";
        if (militancias.length > 0) {
          const sorted = [...militancias].sort((a, b) =>
            String(b?.FechaInicio || "").localeCompare(String(a?.FechaInicio || ""))
          );
          const latest = sorted[0]?.Partido;
          const alias = extractText(latest?.Alias);
          const nombre = extractText(latest?.Nombre);
          party = alias || nombre || "Independiente";
        }

        const districtNum = Number(item?.Distrito?.Numero) || 0;
        const region = DISTRICT_TO_REGION[districtNum] || "Región no especificada";

        const comunasArr = asArray(item?.Distrito?.Comunas?.Comuna)
          .map((c: any) => formatSpanishTitleCase(extractText(c?.Nombre)))
          .filter(Boolean);
        const communes = comunasArr.length > 0 ? comunasArr.join(", ") : null;

        return {
          parlId,
          primaryFirstName,
          firstName,
          lastNamePaternal,
          lastNameMaternal,
          fullName,
          party,
          region,
          constituency: districtNum,
          communes,
          email: null,
          phone: null,
          curriculumUrl: `https://www.camara.cl/diputados/detalle/mociones.aspx?prmID=${parlId}`,
          photoUrl: null,
        };
      })
      .filter((d): d is NormalizedDiputado => d !== null);
  }

  /**
   * Resuelve el retrato oficial del parlamentario desde la Biblioteca del Congreso Nacional (BCN).
   * Filtra automaticamente la silueta generica de 4.686 bytes que devuelve la BCN cuando no existe foto.
   */
  async resolveBcnPhotoUrl(
    diputado: Pick<NormalizedDiputado, "primaryFirstName" | "firstName" | "lastNamePaternal" | "lastNameMaternal">
  ): Promise<string | null> {
    const toUnderscore = (parts: string[]) =>
      parts
        .filter(Boolean)
        .join(" ")
        .trim()
        .replace(/\s+/g, "_");

    const candidates = new Set<string>();
    const c1 = toUnderscore([diputado.primaryFirstName, diputado.lastNamePaternal, diputado.lastNameMaternal]);
    if (c1) candidates.add(c1);

    const c2 = toUnderscore([diputado.firstName, diputado.lastNamePaternal, diputado.lastNameMaternal]);
    if (c2) candidates.add(c2);

    const firstWord = diputado.primaryFirstName.split(/\s+/)[0] || "";
    const c3 = toUnderscore([firstWord, diputado.lastNamePaternal, diputado.lastNameMaternal]);
    if (c3) candidates.add(c3);

    const c4 = toUnderscore([diputado.primaryFirstName, diputado.lastNamePaternal]);
    if (c4) candidates.add(c4);

    // La BCN retorna exactamente una imagen generica de 4686 bytes cuando no hay retrato
    const MIN_REAL_PORTRAIT_BYTES = 5500;

    for (const baseName of candidates) {
      const url = `https://www.bcn.cl/historiapolitica/getimagenbiografia/${encodeURIComponent(baseName)}.jpg`;
      try {
        // Primero intentar HEAD para evitar descargar si ya trae Content-Length valido
        const headRes = await fetch(url, {
          method: "HEAD",
          headers: { "User-Agent": "Mozilla/5.0 (compatible; CongresoAbiertoChileBot/1.0)" },
        });
        if (!headRes.ok) continue;

        const ct = headRes.headers.get("content-type") || "";
        if (!ct.startsWith("image/")) continue;

        const contentLengthHeader = headRes.headers.get("content-length");
        if (contentLengthHeader) {
          const len = Number(contentLengthHeader);
          if (len >= MIN_REAL_PORTRAIT_BYTES) {
            return url;
          }
          continue;
        }

        // Si vino con Transfer-Encoding chunked sin Content-Length, verificar tamano real con GET
        const getRes = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; CongresoAbiertoChileBot/1.0)" },
        });
        if (!getRes.ok) continue;
        const buf = await getRes.arrayBuffer();
        if (buf.byteLength >= MIN_REAL_PORTRAIT_BYTES) {
          return url;
        }
      } catch {
        // Ignorar errores puntuales de red y probar siguiente candidato
      }
    }

    return null;
  }

  /**
   * Obtiene todas las sesiones de Sala de la Camara para un anno calendario.
   */
  async getSesionesByYear(year: number): Promise<CamaraSession[]> {
    const parsed = await this.fetchXml("WSSala.asmx", "retornarSesionesXAnno", { prmAnno: year });
    const items = asArray(parsed?.SesionesSalaColeccion?.Sesion);

    return items.map((s: any) => {
      const estadoVal = extractAttr(s.Estado, "Valor");
      const estadoText = extractText(s.Estado);
      return {
        id: Number(s.Id),
        number: String(s.Numero ?? ""),
        startDate: extractText(s.FechaInicio),
        type: extractText(s.Tipo),
        status: estadoText,
        isCelebrated: estadoVal === "1" || estadoText.toLowerCase() === "celebrada",
      };
    });
  }

  /**
   * Obtiene la asistencia nominal de cada diputado en una sesion especifica de Sala.
   */
  async getSesionAsistencia(sesionId: number): Promise<CamaraSessionAttendanceItem[]> {
    const parsed = await this.fetchXml("WSSala.asmx", "retornarSesionAsistencia", { prmSesionId: sesionId });
    const items = asArray(parsed?.SesionSala?.ListadoAsistencia?.Asistencia);

    return items
      .map((a: any): CamaraSessionAttendanceItem | null => {
        const diputadoId = Number(a?.Diputado?.Id);
        if (!diputadoId) return null;

        const tipoVal = extractAttr(a?.TipoAsistencia, "Valor");
        const tipoText = extractText(a?.TipoAsistencia).toLowerCase();
        const attended = tipoVal === "1" || tipoText === "asiste";

        const justification =
          extractText(a?.Justificacion?.Nombre) ||
          extractText(a?.Justificacion?.Descripcion) ||
          extractText(a?.Justificacion) ||
          null;

        const justified = !attended && Boolean(justification);

        return {
          diputadoId,
          attended,
          justified,
          justification,
        };
      })
      .filter((x): x is CamaraSessionAttendanceItem => x !== null);
  }

  /**
   * Obtiene el listado de votaciones de Sala de la Camara para un anno calendario.
   */
  async getVotacionesByYear(year: number): Promise<CamaraVotingSummary[]> {
    const parsed = await this.fetchXml("WSLegislativo.asmx", "retornarVotacionesXAnno", { prmAnno: year });
    const items = asArray(parsed?.VotacionesColeccion?.Votacion);

    return items.map((v: any) => this.parseVotingSummary(v));
  }

  /**
   * Obtiene el detalle nominal de votos y pareos de una votacion de la Camara.
   */
  async getVotacionDetalle(votacionId: string): Promise<CamaraVotingDetail | null> {
    const parsed = await this.fetchXml("WSLegislativo.asmx", "retornarVotacionDetalle", {
      prmVotacionId: votacionId,
    });
    const v = parsed?.Votacion;
    if (!v || !v.Id) return null;

    const summary = this.parseVotingSummary(v);
    const rawVotos = asArray(v?.Votos?.Voto);
    const rawPareos = asArray(v?.Pareos?.Pareo);

    const pairedDiputadoIds = new Set<number>();
    for (const p of rawPareos) {
      const id1 = Number(p?.Diputado1?.Id);
      const id2 = Number(p?.Diputado2?.Id);
      if (id1) pairedDiputadoIds.add(id1);
      if (id2) pairedDiputadoIds.add(id2);
    }

    const ballotsMap = new Map<number, VoteChoice>();

    for (const item of rawVotos) {
      const diputadoId = Number(item?.Diputado?.Id);
      if (!diputadoId) continue;

      const optVal = extractAttr(item?.OpcionVoto, "Valor");
      const optText = extractText(item?.OpcionVoto).toLowerCase();

      let choice: VoteChoice = "AUSENTE";
      if (pairedDiputadoIds.has(diputadoId)) {
        choice = "PAREO";
      } else if (optVal === "1" || optText.includes("afirmativo") || optText === "si") {
        choice = "SI";
      } else if (optVal === "0" || optText.includes("contra") || optText === "no") {
        choice = "NO";
      } else if (optVal === "2" || optText.includes("abstenc")) {
        choice = "ABSTENCION";
      } else if (optVal === "3" || optText.includes("dispens") || optText.includes("pareo")) {
        choice = "PAREO";
      } else {
        choice = "AUSENTE";
      }

      ballotsMap.set(diputadoId, choice);
    }

    // Asegurar que diputados pareados que no aparecieron en Votos queden registrados como PAREO
    for (const id of pairedDiputadoIds) {
      if (!ballotsMap.has(id)) {
        ballotsMap.set(id, "PAREO");
      }
    }

    const ballots = Array.from(ballotsMap.entries()).map(([diputadoId, voteChoice]) => ({
      diputadoId,
      voteChoice,
    }));

    return {
      ...summary,
      ballots,
      votesPair: pairedDiputadoIds.size || summary.votesDispensado,
    };
  }

  /**
   * Obtiene el listado de mociones parlamentarias ingresadas en un anno calendario.
   */
  async getMocionesByYear(year: number): Promise<
    Array<{
      id: number;
      bulletinNumber: string;
      bulletinRaw: number;
      title: string;
      entryDate: string | null;
      initiativeType: string;
      originChamber: string;
      isCamaraOrigin: boolean;
    }>
  > {
    const parsed = await this.fetchXml("WSLegislativo.asmx", "retornarMocionesXAnno", { prmAnno: year });
    const items = asArray(parsed?.ProyectosLeyColeccion?.ProyectoLey);

    return items
      .map((p: any) => {
        const bulletinNumber = extractText(p.NumeroBoletin);
        if (!bulletinNumber) return null;
        const bulletinRaw = Number(bulletinNumber.split("-")[0]) || 0;
        const originVal = extractAttr(p.CamaraOrigen, "Valor");
        const originText = extractText(p.CamaraOrigen) || "Cámara de Diputados";

        return {
          id: Number(p.Id) || 0,
          bulletinNumber,
          bulletinRaw,
          title: extractText(p.Nombre) || `Boletín ${bulletinNumber}`,
          entryDate: extractText(p.FechaIngreso) ? extractText(p.FechaIngreso).slice(0, 10) : null,
          initiativeType: extractText(p.TipoIniciativa) || "Moción",
          originChamber: originText,
          isCamaraOrigin: originVal === "1" || originText.toLowerCase().includes("diputad"),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  /**
   * Consulta metadata basica de un proyecto de ley por numero de boletin (ej: "15589-07").
   */
  async getProyectoLey(bulletinNumber: string): Promise<{
    bulletinNumber: string;
    bulletinRaw: number;
    title: string;
    entryDate: string | null;
    initiativeType: string;
    originChamber: string | null;
    currentStage: string | null;
    currentStatus: string | null;
    authorIds: number[];
  } | null> {
    try {
      const parsed = await this.fetchXml("WSLegislativo.asmx", "retornarProyectoLey", {
        prmNumeroBoletin: bulletinNumber,
      });
      const p = parsed?.ProyectoLey;
      if (!p) return null;

      const rawNum = Number(bulletinNumber.split("-")[0]) || 0;
      const title = extractText(p.Nombre) || `Proyecto de Ley Boletín ${bulletinNumber}`;
      const entryDate = extractText(p.FechaIngreso) ? extractText(p.FechaIngreso).slice(0, 10) : null;
      const initiativeType = extractText(p.TipoIniciativa) || "Mocion";
      const originChamber = extractText(p.CamaraOrigen) || "C.Diputados";
      const currentStage = extractText(p.Etapa) || null;
      const currentStatus = extractText(p.Estado) || null;

      const autores = asArray(p?.Autores?.ParlamentarioAutor);
      const authorIds = autores
        .map((a: any) => Number(a?.Diputado?.Id))
        .filter((id: number) => Number.isFinite(id) && id > 0);

      return {
        bulletinNumber,
        bulletinRaw: rawNum,
        title,
        entryDate,
        initiativeType,
        originChamber,
        currentStage,
        currentStatus,
        authorIds,
      };
    } catch {
      return null;
    }
  }

  private parseVotingSummary(v: any): CamaraVotingSummary {
    const id = String(v.Id);
    const description = extractText(v.Descripcion) || `Votación Cámara #${id}`;
    const rawDate = extractText(v.Fecha);
    const votingDate = rawDate ? rawDate.slice(0, 10) : "";

    // Detectar numero de boletin (ej. "Boletín N° 15589-07" o "Boletin 15589-07")
    const bulletinMatch = description.match(/(\d{3,6}-\d{2})/);
    const bulletinNumber = bulletinMatch ? bulletinMatch[1] : null;
    const bulletinRaw = bulletinNumber ? Number(bulletinNumber.split("-")[0]) : null;

    return {
      id,
      description,
      bulletinNumber,
      bulletinRaw,
      votingDate,
      votesYes: Number(v.TotalSi) || 0,
      votesNo: Number(v.TotalNo) || 0,
      votesAbstain: Number(v.TotalAbstencion) || 0,
      votesDispensado: Number(v.TotalDispensado) || 0,
      quorum: extractText(v.Quorum) || null,
      result: extractText(v.Resultado) || null,
      votingType: extractText(v.Tipo) || null,
    };
  }
}
