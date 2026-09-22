# Puesta en marcha: de la plataforma de pruebas al uso real

Checklist para pasar de "funciona" a "el instituto lo usa con alumnos reales". Está en el orden en que conviene
hacerlo. Los pasos 1 y 2 tocan la base de **producción**: los comandos SQL se pegan en Supabase → *SQL Editor* y
se corren de a uno, leyendo antes el resultado del paso de "ver".

> Regla de oro: los datos reales del instituto se cargan **después** de los pasos 0, 1 y 2. Antes de eso, todo lo que
> se cargue es de prueba y hay que poder borrarlo.

---

## 0. Antes de cargar nada real (infraestructura)

- [ ] **Plan de Supabase.** El plan gratis se pausa tras una semana sin uso y no hace copias de seguridad. Con alumnos
      reales, pasar a Pro (backups diarios, sin pausas). Es el punto más importante de esta lista.
- [ ] **Plan de Vercel.** El plan Hobby es solo para uso no comercial y hoy tiene el almacenamiento de funciones casi
      lleno. Con Pro los límites son mucho más altos. Cómo se comporta el sitio bajo carga: `docs/prueba-de-carga.md`.
- [ ] **Dominio propio + correo.** Sin dominio verificado en Resend, los mails de "Olvidé mi contraseña" salen de
      `onboarding@resend.dev` y en general **solo llegan al dueño de la cuenta de Resend**, no a los alumnos.
      Verificar el dominio en Resend y cargar `EMAIL_FROM` en Vercel (ej.: `IEC English Institute <avisos@tudominio.com>`).
      Probar recuperar una contraseña con un mail que no sea el tuyo.
- [ ] **Variables de entorno en Vercel** (Settings → Environment Variables): `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`,
      `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`.
      Sin `CRON_SECRET` la tarea diaria (avisos y recordatorios) responde 503 y no corre.
- [ ] **Un respaldo de prueba** y guardado fuera de tu computadora: ver `docs/respaldos.md`.
- [ ] **Política de privacidad** revisada por alguien con criterio legal (hay menores). El texto actual es un borrador.
- [ ] **Decisiones del cuestionario** respondidas por el instituto: sobre todo si el registro de alumnos queda abierto o
      por invitación (ver "Apertura", en el paso 3).

---

## 1. Limpiar las cuentas y datos de prueba

### 1.1 Ver quién existe

```sql
SELECT u.email, u.name, u.role, u."isAdmin", u."createdAt",
  (SELECT count(*) FROM "Class" c WHERE c."createdById" = u.id) AS clases,
  (SELECT count(*) FROM "Comment" c WHERE c."authorId" = u.id) AS comentarios,
  (SELECT count(*) FROM "Attachment" a WHERE a."uploadedById" = u.id) AS adjuntos
FROM "User" u
ORDER BY u."createdAt";
```

Las cuentas de prueba de este proyecto suelen terminar en `@iec.dev`, `@test.com` o `@iec.test`, pero **revisá la
lista completa** y anotá cuáles son de prueba y cuáles reales. Las columnas *clases / comentarios / adjuntos* dicen
si esa cuenta creó contenido (eso hay que traspasarlo antes de borrarla, ver 1.3).

### 1.2 Matrículas viejas sueltas (¡importante!)

Las matrículas nuevas son aleatorias (`PROF-7K2Q-M9XT`) y no se pueden adivinar. Pero **las viejas eran correlativas**
(`PROF-0001`, `PROF-0002`, `ADM-0001`…) y, como el registro es público, cualquiera que pruebe `PROF-0002` y acierte una
sin usar puede crearse una cuenta de profesor y ver datos de los alumnos. Si quedó alguna de esas en producción, hay que
borrarla.

```sql
SELECT code, role FROM "ValidMatricula" WHERE "usedByUserId" IS NULL ORDER BY code;
```

Las que tengan formato correlativo (`PROF-` o `ADM-` seguido de cuatro dígitos) se borran así:

```sql
DELETE FROM "ValidMatricula"
WHERE "usedByUserId" IS NULL AND code ~ '^(PROF|ADM)-[0-9]{4}$';
```

Las ya usadas no se tocan: la cuenta existe y el código no sirve dos veces.

Regla de acá en adelante: generar una matrícula solo cuando la persona está por registrarse, y no dejar ninguna sin usar
más tiempo del necesario.

### 1.3 Borrar una cuenta de prueba del equipo (profesor/a o administrador/a)

Reemplazá los dos emails. La cuenta de prueba se borra y todo lo que había creado pasa a `destino` (una cuenta real),
porque la base no permite borrar a alguien que es autor de contenido. Si algún email no existe, se detiene sin tocar nada.

```sql
DO $$
DECLARE
  prueba  text := 'cuenta.de.prueba@ejemplo.com';   -- la que se borra
  destino text := 'admin.real@ejemplo.com';         -- quien se queda con lo que creó
  a text;
  b text;
BEGIN
  SELECT id INTO a FROM "User" WHERE email = prueba;
  SELECT id INTO b FROM "User" WHERE email = destino;
  IF a IS NULL OR b IS NULL THEN
    RAISE EXCEPTION 'No encontré una de las dos cuentas (revisá los emails)';
  END IF;
  UPDATE "Class"      SET "createdById" = b WHERE "createdById" = a;
  UPDATE "Attachment" SET "uploadedById" = b WHERE "uploadedById" = a;
  UPDATE "Comment"    SET "authorId"    = b WHERE "authorId"    = a;
  DELETE FROM "ValidMatricula" WHERE "usedByUserId" = a;
  DELETE FROM "User" WHERE id = a;
END $$;
```

Repetirlo por cada cuenta de prueba del equipo. Se hace **después** del paso 2 (necesitás una cuenta real que herede).

### 1.4 Alumnos de prueba

- Cuentas de alumno: en la web, **Administración → Cuentas**, botón de eliminar en cada una.
- Fichas de alumno (las de las listas): las que quedaron sin grupo se borran de una vez con el botón de limpieza en
  **Alumnos**. Las que están en algún grupo, se quitan desde el grupo o con *eliminar definitivamente* (solo admin).

### 1.5 Lo demás

- [ ] **Grupos y eventos de prueba:** revisar **Grupos** y **Calendario** y borrar lo que no sea real.
- [ ] **Archivos de prueba:** Supabase → *Storage* → bucket `class-materials`, borrar lo que no corresponda.
- [ ] **Contenido de prueba** (cursos y clases): revisar en **Contenido**.
- [ ] Volver a correr la consulta de 1.1: tienen que quedar solo cuentas reales.

---

## 2. Crear las cuentas de administración reales

Recomendado: **al menos dos administradores**, para que nadie quede afuera si una persona se olvida la contraseña o se va.
Según lo hablado con el instituto: la directora es una cuenta de *profesor/a con permisos de administración* y las otras
dos son de *solo administración*.

**Si ya hay una cuenta administradora real** que funciona: entrar a **Administración → Matrículas**, generar una
*Matrícula de administrador/a* (o de profesor/a) para cada persona, pasársela **en persona o por un canal privado**, y
que se registre en `/register` → pestaña **Soy del equipo**. Cada código sirve una sola vez.

**Si no hay ninguna** (arranque desde cero), crear la primera matrícula por SQL. Es aleatoria, no correlativa:

```sql
-- Para una cuenta de solo administración:
INSERT INTO "ValidMatricula" (id, code, role)
VALUES (gen_random_uuid()::text,
        'ADM-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 12)),
        'ADMIN')
RETURNING code;
```

Copiá el código que devuelve: es el que se usa una vez en `/register`. Desde ahí, las demás matrículas se generan
desde la web.

Para la directora (profesor/a **y** administradora): generar una matrícula de profesor/a cambiando `'ADMIN'` por
`'TEACHER'` (y el prefijo `'ADM-'` por `'PROF-'`), registrarse con ella y después darle el permiso:

```sql
UPDATE "User" SET "isAdmin" = true WHERE email = 'email.de.la.directora@ejemplo.com';
```

Reglas:

- [ ] Cada persona con **su propia cuenta**, con un email que use de verdad. No compartir cuentas.
- [ ] Contraseñas largas, y cambiar la inicial desde **Mi perfil** en el primer ingreso.
- [ ] Entrar con cada cuenta y comprobar que aparece **Administración** en el menú.
- [ ] Recién entonces, borrar las cuentas de administración de prueba (paso 1.3).
- [ ] Al terminar, que no quede ninguna matrícula sin usar (consulta de 1.2).

---

## 3. Cargar el instituto, en este orden

El panel **Puesta en marcha** del Inicio de administración marca lo que falta y sigue este mismo orden.

1. [ ] **Ciclo lectivo:** *Administración → Calendario*, fechas de inicio y fin de clases (están en el cronograma anual).
2. [ ] **Feriados y receso invernal:** en el mismo lugar. Los días sin clases no cuentan como faltas ni para el aviso
       a los profesores.
3. [ ] **Datos de contacto:** *Administración → Datos de contacto* (dirección, teléfono, email). Se muestran en el pie.
4. [ ] **Equipo docente:** una matrícula de profesor/a por persona (*Administración → Matrículas*); cada profesor se
       registra. Al terminar, borrar las que sobren.
5. [ ] **Grupos:** *Grupos → Crear grupo* con nivel, días, horario y aula. El administrador asigna el profesor de cada
       grupo (el panel avisa de los que no lo tienen). Comprobar que el selector de nivel tiene todos los del instituto.
6. [ ] **Listas de alumnos**, grupo por grupo: pestaña **Alumnos → Pegar lista**, un alumno por línea con el formato
       `Apellido, Nombre` (hasta 100 por vez). Un alumno que cursa también Conversation o Italiano/Portugués se pega en
       el segundo grupo y se reutiliza su ficha si el nombre coincide exactamente; si hay dos personas con el mismo
       nombre, el sistema avisa y se agrega a mano.
7. [ ] **Contenido:** los profesores cargan cursos y clases desde **Contenido**.
8. [ ] **Textos de los avisos de pago:** *Administración → Avisos* (hay textos por defecto; revisarlos).

### Prueba piloto (antes de abrir a todos)

- [ ] Un grupo real con su profesor y 2 o 3 alumnos de confianza.
- [ ] Los alumnos se registran, la cuenta se **vincula** con su ficha (en **Alumnos**, *Cuentas sin vincular*, un clic
      si el nombre coincide), y comprueban que ven su grupo, su asistencia y sus notas.
- [ ] El profesor pasa lista, carga una nota y descarga el Excel del grupo.
- [ ] Probar "Olvidé mi contraseña" con un mail real (depende del paso 0 sobre el dominio).
- [ ] Corregir lo que salga y **recién ahí** anunciar al resto.

### Apertura

- [ ] Avisar a los alumnos con el link y cómo registrarse (la **guía para alumnos** está en el menú *Ayuda*).
- [ ] Durante las primeras dos semanas, mirar el aviso **Pendientes** del Inicio todos los días: son las cuentas nuevas
      que hay que vincular y los grupos sin profesor.
- [ ] Tener presente: **mientras un alumno registrado no esté vinculado a un grupo, ve todo el contenido** de todos los
      niveles. Es una decisión abierta (depende de la respuesta del instituto sobre el registro).

---

## 4. Rutina una vez en marcha

- [ ] **Semanal:** hacer el respaldo (`docs/respaldos.md`) y guardarlo fuera de la computadora.
- [ ] **Semanal:** *Administración → Tareas automáticas*: la última corrida tiene que ser reciente y sin fallas
      (corre todos los días a las 12:00, hora de Argentina). Una corrida fallida avisa por notificación a los administradores.
- [ ] **Mensual:** panel *Usage* de Vercel (almacenamiento e invocaciones) y de Supabase (tamaño de la base y del
      almacenamiento, que en el plan gratis es de 1 GB).
- [ ] **Cada año lectivo:** cargar el nuevo ciclo, los feriados y los grupos (los alumnos y el historial siguen existiendo).

## 5. Si algo sale mal

- **Se rompió algo después de publicar:** Vercel → Deployments → el despliegue anterior → *Instant Rollback*.
- **Se perdieron o se borraron datos:** restaurar desde un respaldo (`docs/respaldos.md`); con Supabase Pro también se
  puede volver a un día anterior desde su panel.
- **Nadie puede entrar:** revisar `AUTH_SECRET` y la base de datos en Supabase (¿está pausada?).
