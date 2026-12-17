import { Info, ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white mt-16 text-zinc-500 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-2 max-w-xl">
            <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
            <p>
              Iniciativa ciudadana independiente de auditoría parlamentaria. Toda la información legislativa,
              votaciones nominales y registros de asistencia provienen directamente de los servicios públicos de
              Datos Abiertos del Senado, la Cámara de Diputadas y Diputados y la Biblioteca del Congreso Nacional (BCN).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-zinc-600">
            <a
              href="https://www.senado.cl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-900 inline-flex items-center gap-1"
            >
              <span>Senado</span>
              <ExternalLink className="w-3 h-3 text-zinc-400" />
            </a>
            <span>•</span>
            <a
              href="https://opendata.camara.cl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-900 inline-flex items-center gap-1"
            >
              <span>OpenData Cámara</span>
              <ExternalLink className="w-3 h-3 text-zinc-400" />
            </a>
            <span>•</span>
            <a
              href="https://opendata.congreso.cl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-900 inline-flex items-center gap-1"
            >
              <span>OpenData Congreso</span>
              <ExternalLink className="w-3 h-3 text-zinc-400" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
