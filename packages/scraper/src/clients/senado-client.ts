import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: true,
  trimValues: true,
  parseTagValue: true,
});

export interface NormalizedSenador {
  parlId: number;
  slug: string;
  firstName: string;
  lastNamePaternal: string;
  lastNameMaternal: string;
  fullName: string;
  party: string;
  region: string;
  constituency: number;
  email: string | null;
  phone: string | null;
  curriculumUrl: string | null;
  photoUrl: string | null;
}

export class SenadoClient {
  private xmlBaseUrl = "https://tramitacion.senado.cl/wspublico";
  private modernListadoUrl = "https://www.senado.cl/senadoras-y-senadores/listado-de-senadoras-y-senadores";

  /**
   * Obtiene la lista completa de los 50 senadores en ejercicio.
   * Prioriza la API moderna del portal del Senado (que incluye fotos oficiales en alta resolución y todos los integrantes).
   * Si falla, recurre como respaldo al Web Service XML histórico.
   */
  async getSenadores(): Promise<NormalizedSenador[]> {
    try {
      const modernList = await this.getSenadoresModernos();
      if (modernList && modernList.length >= 45) {
        return modernList;
      }
    } catch (err) {
      console.warn("No se pudo obtener el listado moderno, usando fallback XML...", err);
    }

    return this.getSenadoresXmlFallback();
  }

  private async getSenadoresModernos(): Promise<NormalizedSenador[]> {
    const res = await fetch(this.modernListadoUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} al consultar ${this.modernListadoUrl}`);
    }

    const html = await res.text();
    const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
    if (!match) {
      throw new Error("No se encontro __NEXT_DATA__ en la pagina del Senado");
    }

    const json = JSON.parse(match[1]);
    const components = json.props?.pageProps?.resource?.components || [];
    
    let rawList: any[] = [];
    for (const comp of components) {
      const parlamentarios = comp?.computedComponents?.data?.parlamentarios?.data;
      if (Array.isArray(parlamentarios) && parlamentarios.length > 0) {
        rawList = parlamentarios;
        break;
      }
    }

    if (rawList.length === 0) {
      throw new Error("No se encontraron parlamentarios en los componentes de la pagina");
    }

    return rawList.map((item: any) => {
      const parlId = Number(item.ID_PARLAMENTARIO);
      const firstName = String(item.NOMBRE || "").trim();
      const lastNamePaternal = String(item.APELLIDO_PATERNO || "").trim();
      const lastNameMaternal = String(item.APELLIDO_MATERNO || "").trim();
      const fullName = item.NOMBRE_COMPLETO || `${firstName} ${lastNamePaternal} ${lastNameMaternal}`.trim();
      const party = item.PARTIDO || item.COMITE?.NOMBRE || "Independiente";
      const region = item.REGION || "";
      const constituency = Number(item.CIRCUNSCRIPCION_ID) || 0;
      const email = item.EMAIL || null;
      const phone = item.FONO || null;
      const photoUrl = item.IMAGEN_600 || item.IMAGEN_450 || item.IMAGEN || null;
      const slug = item.SLUG || `${firstName}-${lastNamePaternal}-${lastNameMaternal}`.toLowerCase().replace(/[^a-z0-9]/g, "-");

      return {
        parlId,
        slug,
        firstName,
        lastNamePaternal,
        lastNameMaternal,
        fullName,
        party,
        region,
        constituency,
        email,
        phone,
        curriculumUrl: `https://www.senado.cl/senadoras-y-senadores/${slug}`,
        photoUrl,
      };
    });
  }

  private async getSenadoresXmlFallback(): Promise<NormalizedSenador[]> {
    const url = `${this.xmlBaseUrl}/senadores_vigentes.php`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PoliticosChileBot/1.0)",
        "Accept": "application/xml, text/xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Error al consultar senadores_vigentes: HTTP ${response.status}`);
    }

    const xmlText = await response.text();
    const parsed = parser.parse(xmlText);
    const senadores = parsed?.senadores?.senador || [];
    const list = Array.isArray(senadores) ? senadores : [senadores];

    return list.map((raw: any) => {
      const parlId = Number(raw.PARLID);
      const firstName = String(raw.PARLNOMBRE || "").trim();
      const lastNamePaternal = String(raw.PARLAPELLIDOPATERNO || "").trim();
      const lastNameMaternal = String(raw.PARLAPELLIDOMATERNO || "").trim();
      const fullName = `${firstName} ${lastNamePaternal} ${lastNameMaternal}`.trim();
      const party = String(raw.PARTIDO || "Independiente").trim();
      const region = String(raw.REGION || "").trim();
      const constituency = Number(raw.CIRCUNSCRIPCION) || 0;
      const email = raw.EMAIL ? String(raw.EMAIL).trim() : null;
      const phone = raw.FONO ? String(raw.FONO).trim() : null;
      const curriculumUrl = raw.CURRICULUM ? String(raw.CURRICULUM).trim() : null;
      const photoUrl = `https://www.senado.cl/appsenado/index.php?mo=senadores&ac=getFoto&parlid=${parlId}`;

      return {
        parlId,
        slug: `${firstName}-${lastNamePaternal}-${lastNameMaternal}`.toLowerCase().replace(/[^a-z0-9]/g, "-"),
        firstName,
        lastNamePaternal,
        lastNameMaternal,
        fullName,
        party,
        region,
        constituency,
        email,
        phone,
        curriculumUrl,
        photoUrl,
      };
    });
  }

  async getTramitacion(boletinRaw: number): Promise<any> {
    const url = `${this.xmlBaseUrl}/tramitacion.php?boletin=${boletinRaw}`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PoliticosChileBot/1.0)",
        "Accept": "application/xml, text/xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Error al consultar tramitacion del boletin ${boletinRaw}: HTTP ${response.status}`);
    }

    const xmlText = await response.text();
    if (xmlText.includes("No existe el n&uacute;mero de bolet&iacute;n solicitado")) {
      return null;
    }

    const parsed = parser.parse(xmlText);
    return parsed?.proyectos?.proyecto || null;
  }
}
