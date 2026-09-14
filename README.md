# IEC English Institute

Plataforma de clases para el IEC English Institute: niveles, cursos, clases con
contenido y material adjunto, progreso de alumnos, comentarios, notificaciones,
búsqueda y matrículas de acceso.

Construida con Next.js (App Router), Prisma + PostgreSQL (Supabase), Auth.js
(login por email/contraseña) y Resend (emails de recuperación de contraseña).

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

## Estructura

- `src/app` — rutas (App Router).
- `src/lib/actions` — server actions, organizadas por dominio (contenido,
  matrículas, alumnos, registro, recuperación de contraseña, notificaciones).
- `src/components` — componentes de UI.
- `prisma/schema.prisma` — modelo de datos.
