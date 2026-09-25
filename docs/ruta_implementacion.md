# Ruta de Implementación Detallada: Arquitectura, Seguridad y Roadmap

## 1. Visión General del Stack Tecnológico

El proyecto está diseñado para desacoplar el procesamiento masivo de datos públicos de la capa de visualización al usuario, garantizando máxima velocidad, costo cero de infraestructura y protección estricta contra scraping o extracción no autorizada de la base de datos.

| Capa | Tecnología Seleccionada | Justificación Técnica |
| :--- | :--- | :--- |
| **Monorepo Manager** | **Turborepo + pnpm workspaces** | Compilación incremental, separación estricta entre scraper y frontend, y compartición directa de tipos TypeScript. |
| **Frontend Framework** | **Next.js (App Router)** | Renderizado en servidor (RSC) para proteger las consultas de base de datos; rutas estáticas dinámicas (SSG/ISR) para latencia en milisegundos. |
| **Estilos e Iconos** | **Tailwind CSS + Lucide React** | Diseño editorial institucional, sin degradados exagerados, cero emojis en la interfaz y uso estricto de iconos SVG consistentes. |
| **Base de Datos Local** | **PostgreSQL en Docker (WSL)** | Entorno de desarrollo local aislado, reproducible y con control total. |
| **Base de Datos Prod** | **Supabase (PostgreSQL administrado)** | Alta disponibilidad, backups automáticos, pooler de conexiones (PgBouncer) y Row Level Security (RLS). |
| **ORM / Query Layer** | **Drizzle ORM** | Type-safe, rendimiento cercano a SQL nativo, cero dependencias pesadas en producción y generación transparente de migraciones. |
| **Despliegue & Edge** | **Vercel** | Despliegue global en Edge Network, Middleware nativo para Rate Limiting y Vercel Cron para sincronización periódica. |

---

## 2. Arquitectura de Seguridad: Protección de Base de Datos y Anti-Scraping

Para evitar que terceros puedan hacer ingeniería inversa, volcar la base de datos o scrapear el sitio en bucle, se implementa una política de **Acceso Cero a la Base de Datos desde el Cliente** (*Zero Client-Side DB Access*).

```
                      ┌────────────────────────────────────────┐
                      │          Navegador del Usuario         │
                      │  (Solo recibe HTML compilado y SVGs)   │
                      └──────────────────┬─────────────────────┘
                                         │
                             Petición HTTPS (GET)
                                         ▼
                      ┌────────────────────────────────────────┐
                      │        Vercel Edge Middleware          │
                      │ ─ Rate Limiting por IP (Upstash Redis) │
                      │ ─ Bloqueo de User-Agents no deseados   │
                      │ ─ Headers de Seguridad (CSP, HSTS)     │
                      └──────────────────┬─────────────────────┘
                                         │
                             Petición validada (200 OK)
                                         ▼
                      ┌────────────────────────────────────────┐
                      │    Next.js Server Components (RSC)     │
                      │  (Ejecución privada en el servidor)    │
                      └──────────────────┬─────────────────────┘
                                         │
                        Conexión privada (DATABASE_URL)
                                         ▼
                      ┌────────────────────────────────────────┐
                      │     PostgreSQL (Docker / Supabase)     │
                      │ ─ PostgREST público DESACTIVADO        │
                      │ ─ Tablas protegidas con RLS estricto   │
                      │ ─ Acceso exclusivo vía backend server  │
                      └────────────────────────────────────────┘
```

### Medidas de Seguridad No Negociables:

1. **Aislamiento Total del Cliente:**
   * Las credenciales de base de datos (`DATABASE_URL`, connection strings de Supabase) existen **únicamente** en variables de entorno de servidor (sin prefijo `NEXT_PUBLIC_`).
   * El cliente React **nunca** se conecta a Supabase directamente por SDK de cliente; toda consulta ocurre en Server Components o Server Actions.
2. **Desactivación de APIs públicas de Supabase:**
   * Se deshabilita el acceso directo a la API REST de Supabase (PostgREST) para el rol `anon`. Si alguien inspecciona las peticiones de red del navegador, no verá ninguna URL de Supabase ni llamadas REST a tablas.
3. **Middleware de Rate Limiting Estricto:**
   * En `middleware.ts`, integración de `@upstash/ratelimit` o token-bucket en Vercel KV:
     * Máximo 60 peticiones por minuto por dirección IP para navegación general.
     * Máximo 15 peticiones por minuto en rutas de búsqueda intensiva.
     * Superado el umbral, se retorna automáticamente `HTTP 429 Too Many Requests`.
4. **Filtro Anti-Bot y Anti-Scraper:**
   * Bloqueo inmediato en el Middleware de librerías comunes de scraping programático que no se identifiquen como navegadores legítimos (`python-requests`, `curl`, `wget`, `scrapy`, `go-http-client`, etc.).
5. **Data Minimization y Paginación:**
   * Ningún endpoint de datos entregará colecciones masivas. Las votaciones y proyectos se sirven paginados (máximo 20 elementos por bloque).
   * No existen rutas de exportación masiva ni endpoints tipo `/api/dump-all`.
6. **Encabezados HTTP de Protección (Security Headers):**
   * `Content-Security-Policy` estricto.
   * `X-Frame-Options: DENY` (evita clickjacking o embedding del sitio en iframes externos).
   * `X-Content-Type-Options: nosniff`.
   * `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 3. Lineamientos de Diseño UI/UX: Institucional, Seria y Humana

Para alejar la estética del proyecto de cualquier diseño genérico generado por IA:

1. **Prohibición Total de Emojis:**
   * Queda estrictamente vetado el uso de emojis en cualquier componente, botón, etiqueta, estado o título de la aplicación.
2. **Iconografía SVG Homogénea:**
   * Uso exclusivo de la librería **Lucide React**.
   * Parámetros visuales constantes: `stroke-width="1.5"` o `stroke-width="2"`, tamaño estándar `size-4` (16px) o `size-5` (20px).
3. **Estética Editorial y Cívica ("Civic Software"):**
   * Tipografía: `Geist` o `Inter` en escala tipográfica sobria.
   * Paleta cromática: Escala monocromática de grises neutros (`zinc` o `slate`) de alto contraste con acentos institucionales discretos (azul marino profundo institucional).
   * Estados de Voto con colores semánticos sobrios:
     * **A favor:** Verde bosque apagado (ej. `bg-emerald-50 text-emerald-800 border-emerald-200`).
     * **En contra:** Rojo teja apagado (ej. `bg-rose-50 text-rose-800 border-rose-200`).
     * **Abstención:** Ámbar neutro (ej. `bg-amber-50 text-amber-800 border-amber-200`).
     * **Pareo / Ausente:** Gris neutro (ej. `bg-zinc-100 text-zinc-600 border-zinc-200`).
   * Visualización de datos: Gráficos limpios con líneas y barras SVG (Recharts o SVG nativo), evitando efectos 3D, sombras excesivas o gradientes neón.

---

## 4. Estructura del Monorepo

```
politicos/
├── apps/
│   └── web/                             # Aplicación Next.js (App Router)
│       ├── src/
│       │   ├── app/
│       │   │   ├── (public)/
│       │   │   │   ├── page.tsx         # Directorio principal y buscador
│       │   │   │   ├── senadores/
│       │   │   │   │   └── [slug]/
│       │   │   │   │       └── page.tsx # Ficha 360° del Senador
│       │   │   │   ├── votaciones/
│       │   │   │   │   └── page.tsx     # Explorador de Votaciones
│       │   │   │   └── layout.tsx
│       │   │   ├── api/
│       │   │   │   └── cron/
│       │   │   │       └── sync/        # Endpoint seguro para sincronización Vercel Cron
│       │   │   └── middleware.ts        # Rate Limiting y Anti-Scraping
│       │   ├── components/              # Componentes visuales institucionales
│       │   └── lib/                     # Helpers y utilidades cliente/servidor
│       ├── package.json
│       └── next.config.ts
│
├── packages/
│   ├── database/                        # Capa de datos con Drizzle ORM
│   │   ├── src/
│   │   │   ├── schema/                  # Definición de tablas relacionales
│   │   │   │   ├── senators.ts
│   │   │   │   ├── bills.ts
│   │   │   │   ├── votings.ts
│   │   │   │   ├── attendances.ts
│   │   │   │   └── metrics.ts
│   │   │   ├── index.ts                 # Exportación de cliente de BD tipado
│   │   │   └── migrate.ts
│   │   ├── drizzle.config.ts
│   │   └── package.json
│   │
│   ├── scraper/                         # Motor de ingesta y cálculo de KPIs
│   │   ├── src/
│   │   │   ├── clients/
│   │   │   │   └── senado-api.ts        # Cliente XML de tramitacion.senado.cl
│   │   │   ├── parsers/                 # Transformadores de XML a Tipos Fuertes
│   │   │   ├── aggregators/             # Algoritmos de cálculo de KPIs
│   │   │   └── cli.ts                   # Comando para ejecución manual o cron
│   │   └── package.json
│   │
│   └── types/                           # Contratos e Interfaces TypeScript
│       ├── src/
│       │   ├── senator.ts
│       │   ├── bill.ts
│       │   ├── voting.ts
│       │   └── kpi.ts
│       └── package.json
│
├── docker-compose.yml                   # PostgreSQL local para entorno WSL
├── turbo.json                           # Configuración de pipeline de Turborepo
├── pnpm-workspace.yaml                  # Configuración de workspaces de pnpm
├── package.json
└── docs/
    ├── investigacion_inicial.md
    └── ruta_implementacion.md
```

---

## 5. Modelo Relacional de Base de Datos (PostgreSQL)

```mermaid
erDiagram
    SENATORS ||--o{ BILL_AUTHORS : participa
    BILLS ||--o{ BILL_AUTHORS : tiene
    BILLS ||--o{ VOTINGS : genera
    VOTINGS ||--o{ BALLOTS : registra
    SENATORS ||--o{ BALLOTS : emite
    SENATORS ||--o{ ATTENDANCES : registra
    SENATORS ||--|| SENATOR_METRICS : consolida

    SENATORS {
        int id PK
        int parl_id UK "ID oficial senado.cl"
        string slug UK "ivan-moreira-barros"
        string first_name
        string last_name_paternal
        string last_name_maternal
        string full_name
        string party
        string region
        int constituency "Circunscripcion"
        string email
        string phone
        string photo_url
        boolean is_active
    }

    BILLS {
        string bulletin_number PK "Ej: 14838-03"
        int bulletin_raw "Ej: 14838"
        string title
        date entry_date
        string initiative_type "Mocion o Mensaje"
        string origin_chamber "Senado o C.Diputados"
        string current_urgency
        string current_stage
        string current_status "En tramitacion o Publicado"
        string document_url
    }

    VOTINGS {
        string id PK "Hash unico sesion+fecha+tema"
        string bulletin_number FK
        date voting_date
        string session_number
        text subject
        int votes_yes
        int votes_no
        int votes_abstain
        int votes_pair
        string quorum
        string result
    }

    BALLOTS {
        string id PK
        string voting_id FK
        int senator_id FK
        string vote_choice "SI, NO, ABSTENCION, PAREO, AUSENTE"
    }

    ATTENDANCES {
        string id PK
        int senator_id FK
        int year
        int total_sessions
        int attended_sessions
        int justified_absences
        int unjustified_absences
        decimal attendance_rate
    }

    SENATOR_METRICS {
        int senator_id PK, FK
        decimal attendance_rate_avg
        int total_bills_authored
        int total_bills_passed
        decimal legislative_effectiveness
        int total_votes_cast
        int votes_yes_count
        int votes_no_count
        int votes_abstain_count
        decimal party_loyalty_score
        timestamp updated_at
    }
```

---

## 6. Fases Detalladas de Ejecución

### Fase 0: Documentación y Arquitectura (Completada)
- Elaboración de `docs/investigacion_inicial.md` con verificación de Web Services del Senado y benchmarking.
- Elaboración de `docs/ruta_implementacion.md` con arquitectura, políticas de seguridad y modelo relacional.

### Fase 1: Entorno de Desarrollo, Docker y Monorepo
1. Configuración de `pnpm-workspace.yaml` y `turbo.json`.
2. Creación de `docker-compose.yml` para levantar PostgreSQL en WSL:
   * Contenedor PostgreSQL 16 con volumen persistente en puerto `5432`.
3. Configuración de `packages/database` con **Drizzle ORM**:
   * Definición de esquemas de datos relacionales en TypeScript.
   * Conexión a la base de datos local mediante `DATABASE_URL`.
   * Ejecución de primera migración (`drizzle-kit generate` y `drizzle-kit push`).
4. Configuración de `packages/types` para exportar contratos comunes.

### Fase 2: Motor de Ingesta y Cálculo de KPIs (`packages/scraper`)
1. Implementación del cliente HTTP resiliente para el Senado (`packages/scraper/src/clients/senado-api.ts`):
   * Consumo con manejo de reintentos (*exponential backoff*) y timeouts controlados.
2. Ingesta de Senadores en Ejercicio:
   * Script que descarga `senadores_vigentes.php`, parsea el XML y puebla la tabla `senators`.
3. Ingesta de Boletines y Votaciones:
   * Script que descarga proyectos de ley por boletín, parsea las votaciones y extrae el registro de votos individuales en `ballots`.
4. Ingesta de Asistencia:
   * Script para extraer el histórico anual por `parlid` y poblar `attendances`.
5. Algoritmo de Consolidación de KPIs:
   * Cálculo de métricas agregadas por senador y persistencia en `senator_metrics`.

### Fase 3: Capa de Acceso a Datos y Blindaje de Seguridad
1. Configuración de consultas seguras en servidor (Data Access Layer en Server Components).
2. Implementación de `middleware.ts` en `apps/web`:
   * Rate limiting por IP vía Upstash / Vercel KV.
   * Bloqueo de agentes de scraping conocidos.
   * Inyección de Security Headers HTTP.
3. Configuración de políticas RLS en base de datos.

### Fase 4: Frontend Institucional (`apps/web`)
1. **Sistema de Diseño y Layout Base:**
   * Tipografía Geist, paleta neutra institucional, encabezado formal y footer con disclaimer de transparencia pública.
   * Integración de iconos Lucide React SVG.
2. **Directorio Principal (Home):**
   * Buscador en tiempo real por texto (nombre, partido o región).
   * Filtros por bancada parlamentaria y territorio.
   * Tarjetas de resumen con indicadores esenciales por senador.
3. **Ficha 360° del Senador (`/senadores/[slug]`):**
   * Datos biográficos y de contacto oficial.
   * Cuadrícula de KPIs de Rendimiento (asistencia, autoría de proyectos, tasa de votos).
   * Gráfico visual de distribución de votaciones.
   * Tabla paginada de proyectos votados con filtro por postura (*A favor*, *En contra*, etc.) y enlace al boletín oficial.
4. **Explorador General de Votaciones (`/votaciones`):**
   * Listado de votaciones de Sala con desglose interactivo de cómo votó cada bancada y cada senador.

### Fase 5: Despliegue en Producción (Vercel + Supabase) & Automatización
1. Aprovisionamiento de base de datos en Supabase y ejecución de migraciones de producción.
2. Despliegue del frontend en Vercel con variables de entorno seguras (`DATABASE_URL` privada).
3. Configuración de `api/cron/sync` protegido por secreto Bearer (`CRON_SECRET`) para ejecución automática periódica vía Vercel Cron o GitHub Actions.
