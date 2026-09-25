# Investigación Inicial: Centralización y Visualización de Datos Públicos del Senado de Chile

## 1. Resumen Ejecutivo y Objetivo

El objetivo de esta iniciativa es construir una plataforma web ciudadana, moderna e institucional para centralizar, auditar y visualizar la labor pública de los políticos de Chile, comenzando con un alcance acotado y exhaustivo en el **Senado de la República**.

La plataforma permite a cualquier ciudadano, periodista o investigador buscar a un senador y acceder de inmediato a:
- Su **participación en proyectos de ley** (iniciativa propia como autor vs. tramitación general).
- Su **registro individual de votaciones en Sala** (postura frente a cada proyecto: A favor, En contra, Abstención o Inasistencia).
- Su **historial de asistencia** a las sesiones de Sala.
- **Dashboards y KPIs de rendimiento anuales** que sintetizan su labor de forma clara y auditable.

---

## 2. Fuentes de Datos Públicas y Servicios Web Oficiales

A través de las políticas de Parlamento Abierto y Transparencia del Estado de Chile, el Senado dispone de un conjunto de interfaces web (Web Services) públicos en formato **XML** que no requieren autenticación previa ni tokens de pago.

### 2.1. Web Service de Tramitación Legislativa (`tramitacion.senado.cl`)

Este servicio constituye el núcleo transaccional de datos del Senado.

#### A. Catálogo de Senadores en Ejercicio
* **Endpoint:** `https://tramitacion.senado.cl/wspublico/senadores_vigentes.php`
* **Protocolo y Formato:** HTTP GET, XML estructurado.
* **Esquema de Datos:**
  ```xml
  <senadores>
    <senador>
      <PARLID>1117</PARLID>
      <PARLAPELLIDOPATERNO>Moreira</PARLAPELLIDOPATERNO>
      <PARLAPELLIDOMATERNO>Barros</PARLAPELLIDOMATERNO>
      <PARLNOMBRE>Iván</PARLNOMBRE>
      <REGION>Región de Los Lagos</REGION>
      <CIRCUNSCRIPCION>13</CIRCUNSCRIPCION>
      <PARTIDO>U.D.I.</PARTIDO>
      <FONO>(56-32) 2504715</FONO>
      <EMAIL>imoreira@senado.cl</EMAIL>
      <CURRICULUM>http://www.senado.cl/...</CURRICULUM>
    </senador>
    <!-- ... Resto de los senadores en ejercicio -->
  </senadores>
  ```

#### B. Detalle de Proyectos de Ley y Votaciones Individuales Nominales
* **Endpoint:** `https://tramitacion.senado.cl/wspublico/tramitacion.php?boletin=[NUMERO_SIN_SUFIJO]`
* **Ejemplo verificado:** `https://tramitacion.senado.cl/wspublico/tramitacion.php?boletin=14838`
* **Contenido entregado:**
  * **`<descripcion>`:** Número de boletín oficial, título, fecha de ingreso, tipo de iniciativa (`Moción` parlamentaria o `Mensaje` presidencial), cámara de origen, urgencia actual y estado de tramitación.
  * **`<autores>`:** Lista de parlamentarios autores de la iniciativa (cuando es moción).
  * **`<tramitacion>`:** Línea de tiempo secuencial de todos los trámites, sesiones e informes de comisión.
  * **`<votaciones>`:** Registro completo de todas las votaciones realizadas en la Sala del Senado.
    * Cada `<votacion>` incluye la sesión, fecha, materia tratada, resultado general (Sí, No, Abstención, Pareo) y lo más crítico:
    * **`<DETALLE_VOTACION>`:** Desglose del voto nominal de **cada senador**:
      ```xml
      <DETALLE_VOTACION>
        <VOTO>
          <PARLAMENTARIO>García R., José</PARLAMENTARIO>
          <SELECCION>Si</SELECCION>
        </VOTO>
        <VOTO>
          <PARLAMENTARIO>Velásquez N., Esteban</PARLAMENTARIO>
          <SELECCION>No</SELECCION>
        </VOTO>
        <VOTO>
          <PARLAMENTARIO>Sandoval P., David</PARLAMENTARIO>
          <SELECCION>Abstencion</SELECCION>
        </VOTO>
      </DETALLE_VOTACION>
      ```

#### C. Movimiento Legislativo por Fecha
* **Endpoint:** `https://tramitacion.senado.cl/wspublico/tramitacion.php?fecha=[DD/MM/AAAA]`
* **Propósito:** Permite obtener un volcado de todos los proyectos que tuvieron movimiento legislativo en una fecha específica (con una ventana máxima histórica por consulta directa de 30 días).

---

### 2.2. Registro Histórico de Asistencia (`senado.cl/appsenado`)

* **Endpoint de consulta:** `https://www.senado.cl/appsenado/index.php?mo=sesionessala&ac=asistenciaSenadoresAno&parlid=[PARLID]`
* **Alcance:** Dispone del registro individual de asistencia de cada senador a sesiones de Sala desglosado por año (disponible de manera ininterrumpida desde el año 2004 a la fecha).
* **Categorías registradas:**
  * Sesiones celebradas.
  * Asistencias efectivas (presencial o telemática autorizada).
  * Inasistencias justificadas (licencia médica, impedimento reglamentario o misión oficial).
  * Inasistencias sin justificar.

---

### 2.3. Biblioteca del Congreso Nacional (BCN)

* **Labor Parlamentaria (`laborparlamentaria.bcn.cl`):** Repositorio institucional con marcado XML/HTML que cataloga las intervenciones orales en Sala, mociones firmadas y participación en comisiones de cada legislador desde 1965 a la fecha.
* **Portal de Datos Abiertos BCN (`datos.bcn.cl`):** Exposición de datos legislativos semánticos (Linked Data / RDF) bajo estándares W3C.
* **Portal Unificado del Congreso (`opendata.congreso.cl`):** Iniciativa de integración técnica entre el Senado y la Cámara de Diputadas y Diputados.

---

### 2.4. Fuentes de Integración Complementaria (Futuro / Enriquecimiento)

* **InfoProbidad (`infoprobidad.cl`):** Plataforma del Consejo para la Transparencia (CPLT) y la Contraloría General de la República que publica las declaraciones obligatorias de patrimonio e intereses de las autoridades públicas.
* **Plataforma Ley del Lobby (`leylobby.gob.cl` / `senado.cl`):** Registro de audiencias formales con lobbistas o gestores de intereses particulares, viajes financiados y donativos.

---

## 3. Benchmarking: Análisis de Plataformas Existentes en Chile

Existen múltiples antecedentes de proyectos ciudadanos y oficiales en Chile. A continuación se examinan sus enfoques, fortalezas y debilidades estructurales:

| Plataforma | Enfoque Principal | Fortalezas | Brechas y Debilidades |
| :--- | :--- | :--- | :--- |
| **Cómo Votan** (`comovotan.cl`) | Votaciones ciudadanas y resúmenes con IA. | Interfaz accesible, resúmenes en lenguaje llano, búsqueda por comuna. | Muy centrado en la Cámara de Diputados y en leyes de alta resonancia mediática. No ofrece un perfil integral de rendimiento del Senado. |
| **Voto Visible** (`votovisible.cl`) | Monitoreo legislativo y pedagogía cívica. | Explica proyectos en lenguaje claro; resúmenes diarios de Sala. | Organización orientada al "proyecto de ley" o a la noticia, dificultando auditar el rendimiento histórico individual de un senador. |
| **CongresoClaro** (`congresoclaro.cl`) | Pulso de votaciones recientes y boletines. | Registro de resultados de votaciones y directorio de proyectos. | Interfaz densa, pensada más para analistas o prensa que para el ciudadano común. |
| **Mirada al Congreso** (`miradaalcongreso.com`) | Disciplina partidaria y votaciones en bloque. | Gran capacidad de análisis de ciencia política y comportamiento de bancadas. | No orientada al perfil de la persona; diseño académico y baja optimización móvil. |
| **Conócelos** (`conocelos.cl`) | Directorio parlamentario con cruce de asistencia. | Perfiles con datos consolidados de senadores y diputados. | Actualizaciones infrecuentes y métricas estáticas sin exploración interactiva de votos. |
| **Vota Inteligente** (Fund. Ciudadanía Inteligente) | Pionero histórico de la fiscalización ciudadana. | Marcó el estándar de civic tech en Chile (*Del Dicho al Hecho*). | Diseñado para campañas electorales específicas (2013, 2017, 2021); muchos módulos no se mantienen activos en tiempo real. |
| **Portal Oficial (`senado.cl`)** | Registro legal y administrativo obligatorio. | Es la fuente de la verdad oficial; cobertura total de datos. | Experiencia de usuario (UX) desactualizada, tablas HTML complejas, terminología críptica, sin gráficos de KPIs ni buscador ágil. |

---

## 4. Oportunidad y Diferenciadores Clave de Nuestra Propuesta

El diagnóstico del ecosistema chileno evidencia una oportunidad clara: **no existe un directorio moderno, ágil y centrado exclusivamente en la persona del Senador**, con métricas agregadas de rendimiento.

Nuestros 4 pilares de diferenciación son:

1. **Enfoque Persona-Céntrico ("Perfil 360° del Senador"):**
   En lugar de exigir al usuario entender de qué trata el *Boletín 14838-03*, el flujo inicia con un buscador instantáneo: la persona busca *"Ximena Rincón"* o filtra por *"Región del Maule"*, y obtiene de inmediato su expediente legislativo completo.

2. **Dashboards y KPIs de Rendimiento Agregados:**
   Cálculo y visualización de indicadores que hoy nadie muestra de forma sintetizada:
   * **Tasa de Asistencia a Sala:** Asistencias reales vs. ausencias justificadas e injustificadas frente a la media de la Cámara Alta.
   * **Distribución de Votos:** Porcentaje histórico y anual de votos *A favor*, *En contra*, *Abstenciones* y *Ausencias*.
   * **Efectividad de Iniciativa Legislativa:** Proyectos de autoría propia (Mociones) ingresados vs. proyectos promulgados como ley.
   * **Rol en Votaciones:** Diferenciación entre proyectos donde el senador fue promotor/autor y proyectos de origen presidencial donde solo emitió voto.

3. **Alcance Acotado y Sostenible (Solo Senado):**
   Al centrarse en los 50 escaños del Senado, el volumen de datos es manejable, lo que garantiza que los datos estén **100% actualizados, auditados y sin enlaces rotos**, evitando el colapso operativo que sufrieron proyectos cívicos anteriores.

4. **Arquitectura Eficiente y Costo Cero de Mantención:**
   Al separar la ingesta de datos del frontend mediante un monorepo y servir datos precalculados mediante Server Components de Next.js, la aplicación es ultrarrápida, no colapsa por latencia de los servidores estatales y tiene un costo de infraestructura nulo en Vercel.
