# IEC English Institute

Plataforma del IEC English Institute para alumnos, profesores y administración:
contenido de cada nivel (cursos, clases, material adjunto, comentarios), grupos con
lista de alumnos, asistencia, notas, calendario con fechas importantes y avisos
automáticos dentro de la plataforma.

Construida con Next.js (App Router), Prisma + PostgreSQL (Supabase), Auth.js
(login por email/contraseña) y Resend (emails de recuperación de contraseña).

## Qué hace

- **Roles:** alumno, profesor/a y administración. La administración puede ser un
  rol propio (`ADMIN`) o una cuenta de profesor con permisos de administración
  (`isAdmin`). Cada profesor edita solo sus grupos; la administración ve y edita todo.
- **Grupos:** cada división (por ejemplo "1st Year A") tiene nivel, días, horario,
  aula y profesor. La lista de alumnos se carga a mano o pegando "Apellido, Nombre"
  desde una planilla. Un alumno cursa un solo nivel de inglés, más Conversation
  y/o otros idiomas. Los alumnos que dejan de cursar quedan de baja (no se borran).
- **Acceso al contenido:** un alumno inscripto abre el contenido completo de sus
  niveles; los demás los ve bloqueados. Sin inscripción ve todo (transición).
- **Asistencia:** grilla mensual por grupo, armada con los días de cursada menos
  feriados y recesos. Avisa al alumno y al profesor con 4 faltas seguidas o 5 en el
  mes (una vez por mes, hasta 3 veces; los avisos duran 3 días) y le recuerda al
  profesor que cargue asistencia si pasan más de 2 semanas hábiles.
- **Notas:** planilla anual con el mismo formato que la del instituto (E/O/A/TP por
  módulo, parcial, final, conferencias y lecturas). Notas de 0 o de 1 a 10 con un
  decimal, se aprueba con 7, los recuperatorios reemplazan la nota. Cada alumno ve
  solo las suyas.
- **Calendario:** eventos para todo el instituto, un nivel o un grupo (los de nivel
  pueden seguir los días de cursada de cada grupo). Avisa al cargarse y el día antes.
- **Avisos de pago:** recordatorio de la cuota (días 1 y 7, de marzo a diciembre) y
  del derecho de examen (día 1, de septiembre a diciembre), con textos editables.
  Son solo avisos, la plataforma no cobra.
- **Exportar:** la asistencia y las notas de un grupo se descargan en Excel desde
  sus pestañas, y la administración baja las de todos los grupos de un año (una hoja
  por grupo) desde Administración > Exportar datos, como copia de respaldo.
- **Datos de contacto:** la administración carga dirección, teléfono, email y
  horario; se muestran en el pie de página y en la política de privacidad. Los
  campos vacíos no se muestran.
- **Perfil:** cada persona (alumno, profesor o administración) cambia su nombre,
  email y contraseña desde Mi perfil; el email y la contraseña piden la contraseña
  actual y comparten el límite de intentos del ingreso.
- **Seguridad:** todas las respuestas llevan cabeceras de seguridad (política de
  contenido, sin poder incrustar el sitio en otro, HSTS; ver `src/lib/securityHeaders.ts`).
  Cambiar o restablecer la contraseña cierra las sesiones abiertas: cada cuenta tiene un
  `sessionVersion` y la sesión se valida contra él (`src/auth.ts`, `src/lib/sessionVersion.ts`).
  Si se agrega un origen externo para incrustar (otro sitio de videos, por ejemplo), hay que
  sumarlo a `frame-src`, `img-src` o `media-src` en `securityHeaders.ts`.
- **Historial de cambios:** las altas, cambios y bajas de notas y asistencia quedan
  registrados (quién, cuándo, qué valor había). Lo ve solo la administración.
- **Tareas automáticas:** cada corrida del cron se guarda; Administración las muestra,
  Inicio marca si falló o no corre hace más de 36 horas, y los administradores reciben
  una notificación en la campanita si un trabajo falla (sin email).
- **Ayuda:** dos guías dentro de la plataforma (`/lobby/ayuda`): una para alumnos y
  otra para profesores y administración, esta última descargable en PDF.

## Desarrollo local

1. Copiá `.env.example` a `.env` y completá las variables (ver comentarios en
   ese archivo para cada una).
2. Instalá dependencias y corré el servidor:

   ```bash
   npm install
   npm run dev
   ```

3. Abrí [http://localhost:3000](http://localhost:3000).

La base de datos local usa el schema `dev` de Postgres (mismo proyecto de
Supabase que producción, tablas aisladas) para no tocar datos reales — ver el
`.env.example` para el detalle.

## Tests

```bash
npm run test        # corre una vez
npm run test:watch  # modo watch
```

Los tests usan Vitest con el cliente de Prisma mockeado, así que no requieren
una base de datos real.

## Deploy

El repo está conectado a Vercel: cada push a `master` deploya a producción
automáticamente. El build corre `prisma migrate deploy` antes de compilar, así
que las migraciones pendientes se aplican solas en cada deploy — no hace falta
correrlas a mano.

Las migraciones que crean tablas también activan Row Level Security en ellas
(sin políticas): la app entra con el rol dueño de las tablas, que la ignora, y
así no quedan expuestas por la API pública de Supabase.

### Tarea diaria (cron)

`vercel.json` programa `/api/cron/daily` todos los días a las 15:00 UTC (12:00 en
Argentina). Esa ruta manda los recordatorios (fechas importantes, asistencia
atrasada, cuota y derecho de examen) y limpia avisos vencidos. Está protegida con
la variable `CRON_SECRET`, que Vercel envía como `Authorization: Bearer`. Sin esa
variable la ruta responde 503.

Para probarla en local:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily
```

### Primer administrador

La primera cuenta con permisos de administración se marca a mano en Supabase
(SQL Editor):

```sql
update "User" set "isAdmin" = true where email = 'correo-de-la-cuenta@ejemplo.com';
```

Desde ahí, la administración da o quita permisos en Administración → Cuentas y
genera matrículas de profesor o de administrador en Administración → Matrículas.

### Guías de ayuda

El texto de las guías vive en `src/content/guides/` (`students.ts` y `staff.ts`) y
lo usan tanto las páginas web como el PDF. Después de editar la guía del equipo hay
que regenerar el PDF y subirlo:

```bash
npm run guide:pdf
```

Un test falla si el PDF de `public/guias/` quedó desactualizado respecto del texto.
En los textos, `**así**` marca una negrita; no usar flechas ni símbolos que la
fuente estándar del PDF no tenga (`assertPdfSafe` lo verifica).

### Peso de los despliegues

Vercel guarda una copia de las funciones por cada despliegue y el plan gratuito limita ese
espacio (Function Storage) en una ventana de 30 días: borrar despliegues viejos no lo baja.
Para que cada uno pese poco, `next.config.ts` deja afuera los archivos de Prisma que la app
nunca carga (`src/lib/traceExcludes.ts`). Para ver el efecto después de compilar:

```bash
npm run build && npm run measure:functions
```

Al compilar en Windows, Next no aplica esas exclusiones (compara rutas con barras
invertidas); en Vercel sí, y el script muestra el resultado esperado. Si se actualiza
Prisma, revisar la lista y probar la app compilada. Conviene juntar los cambios en pocos
despliegues.

### Operación: respaldos, carga y puesta en marcha

Herramientas para operar la plataforma; cada una tiene su guía en `docs/`.

- **Respaldos** (`npm run backup`, `npm run restore`): copia de todas las tablas y de los
  archivos de las clases, y su restauración sobre una base vacía. Solo lectura al respaldar;
  al restaurar se niega a pisar datos. Ver [docs/respaldos.md](docs/respaldos.md).
- **Prueba de carga** (`npm run loadtest:seed`, `loadtest:run`, `loadtest:clean`): usuarios
  virtuales que navegan el sitio compilado, solo contra `localhost` y la base de desarrollo.
  Resultados y cómo repetirla en [docs/prueba-de-carga.md](docs/prueba-de-carga.md).
- **Puesta en marcha**: qué cuentas de prueba borrar, cómo crear a los administradores reales y en
  qué orden cargar grupos y alumnos, en [docs/puesta-en-marcha.md](docs/puesta-en-marcha.md).
- **Relevamiento**: las decisiones que dependen del instituto (registro abierto o por invitación,
  acceso al contenido, archivos públicos o privados, dominio y correo), en
  [docs/relevamiento-instituto.md](docs/relevamiento-instituto.md).

## Estructura

- `src/app/lobby` — la plataforma (contenido, grupos, calendario, administración).
- `src/lib/actions` — server actions por dominio (contenido, grupos, asistencia,
  notas, eventos, matrículas, cuentas, avisos).
- `src/lib/attendance`, `src/lib/jobs` — reglas de asistencia y tareas del cron.
- `src/lib/export` — armado de los archivos de Excel; `src/content/guides` — texto de las guías.
- `src/components` — componentes de UI.
- `prisma/schema.prisma` — modelo de datos.
