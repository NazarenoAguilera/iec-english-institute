# Respaldos y restauración

Supabase (plan gratis) no hace copias de seguridad, y aun con el plan Pro conviene tener una copia propia, guardada
fuera de Supabase. Estos comandos hacen y restauran esa copia. Se probaron de punta a punta: respaldo → restauración en
una base vacía → comparación fila por fila (25 tablas, 5.924 filas, idénticas).

## Qué guarda

- **La base de datos completa:** todas las tablas, tomadas en un mismo instante (así son consistentes entre sí). Si más
  adelante se agrega una tabla nueva, entra sola en el respaldo.
- **Los archivos de las clases** (PDF, audios, imágenes que subieron los profesores) del almacenamiento de Supabase.

No guarda: la configuración de Vercel ni las variables de entorno (guardalas aparte, en un gestor de contraseñas).

> ⚠️ El respaldo contiene **datos personales de alumnos y los hashes de las contraseñas**. Guardalo en un lugar
> privado (disco cifrado, una carpeta personal de Drive), no lo mandes por mail ni lo subas al repositorio. La carpeta
> `backups/` ya está ignorada por git.

## Hacer un respaldo

Es de **solo lectura**: no modifica nada en la base ni en Supabase.

### De la base de desarrollo (la del archivo `.env`)

```bash
npm run backup
```

### De producción

1. Traer las variables de producción a un archivo local (una sola vez; la carpeta ya tiene sesión de Vercel):

   ```bash
   npx vercel env pull .env.production --environment=production
   ```

2. Respaldar:

   ```bash
   npm run backup -- --env .env.production
   ```

   Al empezar imprime a qué base apunta (`schema "public" → PRODUCCIÓN`), para que veas que es la correcta.

3. **Borrá `.env.production` cuando termines** (tiene las claves de producción). Es de las que git ignora, pero no
   tiene por qué quedar en tu disco.

Se crea `backups/iec-AAAA-MM-DD_HHMMSS/` con `base-de-datos.json.gz`, la carpeta `archivos/` y un `LEEME.txt`.
Con `--sin-archivos` se salta la descarga de archivos (más rápido, solo la base).

Tarda unos segundos con la base actual. Con 200 alumnos y un año de datos serán pocos MB.

### Automatizarlo (opcional, Windows)

Un respaldo semanal los domingos a las 22:00, con la computadora encendida. Reemplazá la ruta por la de tu carpeta:

```powershell
schtasks /create /sc weekly /d SUN /st 22:00 /tn "IEC respaldo" /tr "cmd /c cd /d C:\ruta\al\proyecto && npm run backup -- --env .env.production"
```

Para eso `.env.production` tiene que quedar en la carpeta, con lo que implica. Si preferís no dejarlo, hacé el respaldo a
mano cada semana. Sea como sea: **copiá la carpeta del respaldo a otro lugar** (otro disco o nube privada).

## Restaurar

Restaurar sirve para volver de un desastre o para mudarse a otro proyecto de Supabase. **Siempre se hace sobre una base
vacía**: el script se niega a correr si la base de destino ya tiene datos, así que no puede pisar ni mezclar nada.

1. Crear el proyecto nuevo (o vaciar el de destino) y **aplicar las migraciones**, con las variables del destino cargadas:

   ```bash
   npx prisma migrate deploy
   ```

2. **Simulacro** (no cambia nada; muestra a qué base apunta y qué cargaría):

   ```bash
   npm run restore -- --backup backups/iec-2026-09-21_153000
   ```

3. Restaurar de verdad:

   ```bash
   npm run restore -- --backup backups/iec-2026-09-21_153000 --confirmar --archivos
   ```

   Sin `--archivos` solo se carga la base de datos.

Reglas de seguridad del script:

- Todo se carga en **una sola transacción**: o queda completo, o no queda nada a medias (probado con un respaldo dañado a
  propósito: la base quedó en cero filas).
- Si el destino es **producción** (la base sin `?schema=`), además hay que pasar `--confirmar-produccion`.
- Para apuntar a otro destino sin tocar el `.env`, usar `--env archivo` con las variables de ese destino.
- Si el respaldo se hizo con una versión del código con tablas que ya no existen (o al revés), avisa antes de cargar.

## Después de restaurar

- Entrar con una cuenta de administración y revisar **Inicio** y **Alumnos**.
- Si se restauró en un proyecto nuevo de Supabase: actualizar las variables en Vercel (`DATABASE_URL`, `DIRECT_URL`,
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) y volver a desplegar.
- Los enlaces a archivos guardan la dirección del proyecto de Supabase donde se subieron: si cambia el proyecto, los
  archivos viejos siguen apuntando al anterior. Si el cambio de proyecto es un caso probable, avisame y lo resolvemos
  antes (hoy no está automatizado).
