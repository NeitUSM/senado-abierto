import Link from "next/link";
import { Landmark, Users, BarChart3, ShieldCheck } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-zinc-900 font-semibold text-base sm:text-lg tracking-tight shrink-0">
          <div className="w-8 h-8 rounded bg-zinc-900 text-white flex items-center justify-center">
            <Landmark className="w-4 h-4" />
          </div>
          <span>Congreso Abierto Chile</span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-zinc-600">
          <Link href="/" className="hover:text-zinc-900 transition-colors flex items-center gap-1.5">
            <Users className="w-4 h-4 text-zinc-500" />
            <span>Directorio</span>
          </Link>
          <Link href="/?camara=SENADO" className="hidden md:inline hover:text-zinc-900 transition-colors">
            Senado
          </Link>
          <Link href="/?camara=CAMARA" className="hidden md:inline hover:text-zinc-900 transition-colors">
            Diputados
          </Link>
          <Link href="/votaciones" className="hover:text-zinc-900 transition-colors flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-zinc-500" />
            <span>Votaciones</span>
          </Link>
          <div className="hidden lg:flex items-center gap-1.5 text-xs bg-zinc-100 text-zinc-700 px-2.5 py-1 rounded border border-zinc-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Datos Oficiales Congreso</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
