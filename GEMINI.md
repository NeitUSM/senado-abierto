# GEMINI.md — Contexto y Guía de Desarrollo para Agentes IA

Este documento define la arquitectura, lineamientos de código y reglas no negociables para cualquier agente IA o desarrollador que trabaje en el repositorio **Senado Abierto Chile**.

---

## 1. Misión del Proyecto

Construir una plataforma cívica e institucional de alto rendimiento para centralizar, auditar y visualizar la actividad de los **50 senadores de Chile** (asistencia, votaciones nominales, mociones y KPIs agregados), utilizando únicamente fuentes de datos abiertas y oficiales del Estado.

---

## 2. Reglas Arquitectónicas No Negociables

1. **PROHIBIDO EL USO DE `db:push`:**
   * Jamás sugieras ni ejecutes `drizzle-kit push` o scripts que muten la base de datos sin un archivo de migración intermedio.
   * Cualquier cambio en los esquemas de `packages/database/src/schema/` debe seguir el flujo estricto:
     1. Modificar el archivo TypeScript correspondiente.
     2. Ejecutar `pnpm db:generate` para crear un archivo SQL inmutable en `packages/database/drizzle/`.
     3. Ejecutar `pnpm db:migrate` para aplicar la migración contra PostgreSQL.

2. **PROHIBICIÓN TOTAL DE EMOJIS EN LA INTERFAZ:**
   * No uses emojis bajo ninguna circunstancia en la UI (ni banderas, medallas, pulgares o íconos).
   * La iconografía debe provenir exclusivamente de la librería **Lucide React** (`lucide-react`) con trazo uniforme (`stroke-width="1.5"` o `stroke-width="2"`).

3. **ESTÉTICA INSTITUCIONAL SOBRIA ("CIVIC SOFTWARE"):**
   * Evita diseños genéricos de IA (gradientes morados/neón, sombras excesivas, tarjetas flotantes innecesarias).
   * Usa una paleta neutra basada en `slate` o `zinc`, tipografía sobria (`Geist` o `Inter`), bordes sutiles y tablas de datos limpias y densas inspiradas en plataformas como *ProPublica*, *GOV.UK* o *Linear*.

4. **ZERO CLIENT-SIDE DB ACCESS (Seguridad y Anti-Scraping):**
   * El cliente React **nunca** debe conectarse directamente a la base de datos ni recibir credenciales (`DATABASE_URL`).
   * Toda consulta de base de datos debe ocurrir dentro de **Next.js Server Components (RSC)** o Server Actions.
   * El navegador del usuario solo debe recibir HTML pre-renderizado y datos minimizados estrictamente necesarios para la vista.

---

## 3. Estructura del Monorepo

* **`apps/web` (Next.js 15 App Router):**
  * `src/app/page.tsx`: Directorio principal con buscador reactivo de senadores en cliente (`SenatorExplorer.tsx`).
  * `src/app/senadores/[slug]/page.tsx`: Ficha individual 360° con KPIs de rendimiento, mociones y votos nominales.
  * `src/app/votaciones/page.tsx`: Explorador general de votaciones de Sala.
  * `src/components/`: Componentes institucionales sin emojis (Header, Footer, SenatorExplorer).
* **`packages/database` (Drizzle ORM + PostgreSQL):**
  * `src/schema/senators.ts`: Catálogo de parlamentarios.
  * `src/schema/bills.ts` & `bill_authors.ts`: Proyectos de ley y sus autores.
  * `src/schema/votings.ts` & `ballots.ts`: Votaciones en Sala y votos individuales por senador.
  * `src/schema/attendances.ts`: Historial anual de asistencia.
  * `src/schema/metrics.ts`: Métricas agregadas y KPIs precalculados.
  * `src/migrate.ts`: Ejecutor de migraciones SQL versionadas.
* **`packages/scraper` (Motor de Ingesta):**
  * `src/clients/senado-client.ts`: Cliente que consulta las APIs del Senado (`senado.cl` y `tramitacion.senado.cl`).
  * `src/sync-senators.ts`: Script para sincronizar el catálogo completo de 50 senadores oficiales.
  * `src/sync-votings.ts`: Script para procesar boletines legislativos y extraer los votos nominales individuales.
* **`packages/types`:**
  * Interfaces TypeScript compartidas entre el scraper, la base de datos y la interfaz web.

---

## 4. Dominio Legislativo Chileno (Glosario Clave)

* **Boletín:** Código único que identifica un proyecto de ley (ej: `14838-03`). El número base (`14838`) es el identificador correlativo, y el sufijo (`-03`) corresponde a la comisión de origen.
* **Moción:** Proyecto de ley presentado por iniciativa de parlamentarios (hasta 5 senadores o 10 diputados).
* **Mensaje:** Proyecto de ley presentado por iniciativa exclusiva del Presidente de la República.
* **Votación Nominal:** Votación en Sala donde queda registrado el voto individual de cada legislador (`SI`, `NO`, `ABSTENCION` o `PAREO`).
* **Pareo:** Acuerdo reglamentario entre dos parlamentarios de posturas opuestas para no votar cuando uno de ellos debe ausentarse por causa justificada.

---

## 5. Comandos de Referencia Rápida

```bash
# Desarrollo y compilación
pnpm dev              # Inicia apps/web en http://localhost:3000
pnpm build            # Verifica compilación completa de TypeScript y Next.js

# Base de datos (Migraciones formales)
pnpm db:generate      # Genera archivo .sql a partir de cambios en TypeScript
pnpm db:migrate       # Ejecuta migraciones pendientes en PostgreSQL
pnpm db:studio        # Abre Drizzle Studio en el navegador

# Ingesta de datos
pnpm scraper:senators # Descarga los 50 senadores en ejercicio
pnpm scraper:votings  # Procesa proyectos y votos nominales de Sala
```
