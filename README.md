# Congreso Abierto Chile — Plataforma de Auditoría y Rendimiento Parlamentario

[![Next.js 15](https://img.shields.io/badge/Next.js-15.2-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![Turborepo](https://img.shields.io/badge/Turborepo-Monorepo-EF4444?style=flat-square&logo=turborepo&logoColor=white)](https://turbo.build/repo)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)](https://orm.drizzle.team)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-gray.svg?style=flat-square)](LICENSE)

Plataforma cívica independiente diseñada para centralizar, auditar y visualizar la actividad legislativa, asistencia y votaciones nominales de los **50 senadores y 155 diputados de Chile**.

---

## 1. Motivación y Enfoque

La mayoría de las iniciativas de transparencia legislativa en Chile organizan la información por noticias o por números de boletín técnico (`Boletín Nº 14.838-03`), dificultando que un ciudadano común evalúe el desempeño de sus representantes.

**Congreso Abierto** adopta un enfoque **"Persona-Céntrico"**:
1. El ciudadano busca a su representante por nombre, cámara (Senado o Cámara de Diputados), partido, región, distrito o comuna, y puede filtrar por porcentaje de asistencia o cantidad de mociones presentadas.
2. Accede de inmediato a una **Ficha 360° del Parlamentario** con su retrato oficial (Senado / BCN), datos de contacto, indicadores clave (KPIs) e historial anual de asistencia a Sala.
3. Examina su **postura nominal en votaciones de Sala** (*A favor*, *En contra*, *Abstención*, *Pareo* o *Ausente*) y los proyectos de ley que ha presentado como autor (mociones).

---

## 2. Arquitectura de Seguridad (Zero Client-Side DB Access)

El sistema implementa una arquitectura orientada a la protección de datos y prevención de scraping masivo o ingeniería inversa:

```
[ Navegador del Usuario ]
          │  (Solo recibe HTML compilado y SVGs, CERO credenciales)
          ▼
[ Vercel Edge Middleware ]
          │  ─ Rate Limiting por IP (Upstash Redis)
          │  ─ Bloqueo de user-agents automatizados no autorizados
          │  ─ Headers HTTP de seguridad (CSP, HSTS, X-Frame-Options: DENY)
          ▼
[ Next.js Server Components (RSC) ]
          │  (Consultas SQL ejecutadas privadamente en el servidor)
          ▼
[ PostgreSQL (Docker / Supabase) ]
          (PostgREST público desactivado, acceso exclusivo vía conexión de servidor)
```

- **Cero credenciales en cliente:** Ninguna variable de entorno de base de datos (`DATABASE_URL`) llega al navegador.
- **Sin endpoints de volcado:** Paginación estricta en todas las consultas y minimización de carga útil.
- **Diseño Institucional Humano:** Prohibición estricta de emojis en la interfaz. Iconografía homogénea basada en vectores SVG mediante **Lucide React**.

---

## 3. Estructura del Monorepo

Gestionado con **Turborepo** y **pnpm workspaces**:

```
politicos/
├── apps/
│   └── web/                     # Aplicación Next.js (App Router, RSC, Tailwind CSS)
│       ├── src/app/
│       │   ├── page.tsx         # Directorio unificado (Senado + Cámara) con buscador reactivo
│       │   ├── senadores/[slug] # Ficha individual 360° de senadores
│       │   ├── diputados/[slug] # Ficha individual 360° de diputados
│       │   └── votaciones/      # Explorador de votaciones en Sala por cámara
│       └── next.config.ts       # Headers de seguridad HTTP
│
├── packages/
│   ├── database/                # Modelos y migraciones SQL versionadas (Drizzle ORM)
│   │   ├── drizzle/             # Archivos .sql inmutables de migración
│   │   └── src/schema/          # Esquemas: legislators, bills, votings, ballots, attendances, metrics
│   │
│   ├── scraper/                 # Motor de ingesta y cálculo de métricas agregadas
│   │   └── src/clients/         # Clientes XML/JSON de senado.cl y opendata.camara.cl
│   │
│   └── types/                   # Contratos e interfaces TypeScript compartidas
│
├── docker-compose.yml           # PostgreSQL 16 local para entorno WSL / Linux
├── turbo.json                   # Pipeline de tareas de Turborepo
└── pnpm-workspace.yaml
```

---

## 4. Requisitos Previos

* **Node.js** >= 20.x
* **pnpm** >= 10.x (`npm install -g pnpm`)
* **Docker & Docker Compose** (en Linux o WSL 2)

---

## 5. Puesta en Marcha Local

### 1. Clonar el repositorio y configurar variables de entorno

```bash
git clone https://github.com/tu-usuario/politicos.git
cd politicos

cp .env.example .env
```

### 2. Levantar la base de datos PostgreSQL con Docker

```bash
# En WSL o Linux:
docker compose up -d
```

Verifica que el contenedor esté corriendo:
```bash
docker ps
```

### 3. Instalar dependencias

```bash
pnpm install
```

### 4. Ejecutar las migraciones SQL versionadas

> **Nota:** Este proyecto **no utiliza `db:push`**. Todos los cambios de esquema se generan de forma auditable en archivos `.sql` versionados en Git.

```bash
# Aplicar migraciones pendientes en PostgreSQL:
pnpm db:migrate

# Si realizas cambios en los esquemas TypeScript, genera un nuevo archivo .sql con:
pnpm db:generate
```

### 5. Sincronizar datos oficiales desde el Senado y la Cámara de Diputados

```bash
# Sincronizar el catálogo oficial de los 50 senadores en ejercicio:
pnpm scraper:senators

# Sincronizar proyectos de ley y votaciones nominales del Senado:
pnpm scraper:votings

# Sincronizar el catálogo oficial de los 155 diputados en ejercicio (con retratos oficiales de la BCN):
pnpm scraper:deputies

# Sincronizar asistencia real por sesión de la Cámara de Diputados (año actual o --year=YYYY):
pnpm scraper:camara-attendance

# Sincronizar mociones y autorías de la Cámara de Diputados (año actual o --year=YYYY):
pnpm scraper:camara-bills

# Sincronizar votaciones nominales recientes de la Cámara de Diputados (--year=YYYY --limit=N):
pnpm scraper:camara-votings
```

### 6. Iniciar el servidor de desarrollo

```bash
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## 6. Comandos Disponibles

| Comando | Descripción |
| :--- | :--- |
| `pnpm dev` | Inicia Next.js en modo desarrollo con Turbo (`http://localhost:3000`). |
| `pnpm build` | Compila todos los paquetes y aplicaciones del monorepo. |
| `pnpm db:generate` | Analiza los esquemas TypeScript y crea un nuevo archivo `.sql` de migración. |
| `pnpm db:migrate` | Ejecuta las migraciones SQL pendientes en la base de datos conectada. |
| `pnpm db:studio` | Abre la interfaz gráfica Drizzle Studio para explorar los registros locales. |
| `pnpm scraper:senators` | Descarga y actualiza los 50 senadores desde las APIs del Senado. |
| `pnpm scraper:votings` | Ingesta boletines legislativos y votos nominales del Senado. |
| `pnpm scraper:deputies` | Descarga los 155 diputados desde `opendata.camara.cl` y resuelve retratos oficiales en la BCN. |
| `pnpm scraper:camara-attendance` | Ingesta la asistencia real a sesiones de Sala de la Cámara de Diputados. |
| `pnpm scraper:camara-bills` | Ingesta las mociones y vínculos de autoría de la Cámara de Diputados. |
| `pnpm scraper:camara-votings` | Ingesta votaciones nominales y votos individuales de la Cámara de Diputados. |

---

## 7. Transparencia y Fuentes de Datos

Toda la información contenida en esta plataforma proviene de fuentes públicas del Estado de Chile:
- **Senado de la República:** Web Service público de tramitación (`tramitacion.senado.cl/wspublico`) y portal oficial (`senado.cl`).
- **Cámara de Diputadas y Diputados:** Servicios Web de Datos Abiertos (`opendata.camara.cl/camaradiputados/WServices`).
- **Congreso Nacional:** Portal de Datos Abiertos (`opendata.congreso.cl`).
- **Biblioteca del Congreso Nacional (BCN):** Labor Parlamentaria e Historia Política (`bcn.cl`).

Este proyecto no almacena datos de carácter privado ni persigue fines comerciales o partidistas.

---

## 8. Licencia

Distribuido bajo la licencia [MIT](LICENSE).
