# Prueba de carga: ¿aguanta 100 a 200 alumnos?

**Conclusión corta:** sí. Con 200 alumnos y 8 docentes conectados a la vez, abriendo una pantalla cada 15 a 45 segundos, el
sitio respondió sin ningún error y con tiempos de servidor de unos 50 ms (el 95 % de las pantallas, por debajo de 104 ms).
Los dos puntos débiles que aparecieron son **los inicios de sesión simultáneos** y **las precargas del navegador**; ninguno
impide operar, y abajo están las opciones si algún día molestan.

> Qué es y qué no es esta prueba: se corrió en local (la aplicación compilada como en producción, `next build` + `next start`)
> con datos de prueba del tamaño de un año lectivo. **No se probó sobre Vercel**: allí cada pedido se atiende en su
> propia función y los tiempos reales dependerán de eso y de la distancia a la base (ver "Qué falta medir").

## Cómo se hizo

- **Datos** (`npm run loadtest:seed`, solo en la base de desarrollo): 200 alumnos y 8 docentes, 12 grupos, 180 clases con
  contenido, adjuntos y 720 comentarios, 2.568 clases marcadas como vistas, 288 pases de lista con 400 ausencias y 400 notas.
- **Servidor**: la compilación de producción, en Windows (16 núcleos), Node 24.
- **Base de datos**: un PostgreSQL local, para medir la aplicación sin la distancia de red. Desde donde se corrió la prueba
  (Argentina), cada consulta a Supabase (São Paulo) tarda ~265 ms; en Vercel, que corre en la misma región que la base,
  serán unos pocos milisegundos. Con la base remota los números serían otros por pura distancia, no por capacidad.
- **Usuarios virtuales** (`npm run loadtest:run`): cada uno inicia sesión de verdad (contraseña incluida) y navega como
  lo haría una persona: los alumnos abren inicio, clases, niveles, cursos, calendario, contenido y búsqueda; los docentes,
  grupos, asistencia, notas, progreso y alumnos. Cada pantalla va acompañada de **5 precargas**, porque el navegador
  precarga los enlaces del menú (se midió que cada una cuesta 6 a 8 consultas, casi como una pantalla).

## Resultados

| Escenario | Qué simula | Resultado |
|---|---|---|
| **Base** | 1 alumno solo | 40–76 ms por pantalla |
| **Pico** | 200 alumnos + 8 docentes conectados 3 min, una pantalla cada 15–45 s | **0 errores en ~9.000 pedidos.** Régimen estable: mitad de las pantallas en 45 ms, 95 % en 104 ms, 99 % en 184 ms, máximo 296 ms. Servidor al 73 % de un núcleo de media, ~400 MB de memoria |
| **Ola de entrada** | los primeros ~45 s del pico: 200 personas iniciando sesión y abriendo su primera pantalla | 95 % de las pantallas entre 1,2 y 3,5 s según la corrida; se normaliza solo |
| **Entrada masiva** | 200 inicios de sesión en 10 s (empieza la clase y todos abren el sitio) | Inicio de sesión: mitad en 4,2 s, 95 % en 6,7 s. Pantallas: la mitad en 0,4 s, pero el 5 % más lento tardó hasta ~12 s, en los segundos de la entrada. Después se normaliza. Sin errores |
| **Estrés** | los mismos 208 usuarios abriendo una pantalla cada 3–9 s (unas 5 veces más rápido que lo real) | El servidor local se satura en ~100 pedidos por segundo (usa ~2 núcleos): pantallas en ~2,6 s. Sin errores del sitio |
| **Base remota** | 60 alumnos contra la base real de Supabase | 0 errores. Lento (4–20 s) solo por la distancia de ~265 ms por consulta: no representa producción, pero confirma que el pooler de Supabase y Prisma funcionan bien bajo concurrencia |

**Cuánto es "mucho".** A ritmo real (una pantalla cada ~30 s con sus precargas ≈ 0,2 pedidos por segundo por persona),
un solo proceso de esta máquina atendería unos 500 usuarios activos a la vez. Es un orden de magnitud, no una promesa:
en Vercel cada función tiene su propia CPU y el número real será otro.

## Lo que se aprendió

1. **Las precargas multiplican los pedidos por 5,5.** El mismo pico sin precargas hizo 6,5 pedidos/s en vez de 35,5, y usó
   entre 2 y 3 veces menos CPU. En Vercel cada precarga es una invocación de función, así que también pesa en los límites
   del plan (invocaciones y tiempo de CPU). Opción si hiciera falta: desactivarlas en los enlaces del menú
   (`prefetch={false}`); la contra es que el primer clic en cada sección espera un instante. No es urgente.
2. **Iniciar sesión es lo más caro.** Cada login gasta ~67 ms de CPU (`bcryptjs`, en JavaScript puro); 20 simultáneos ocupan
   1,4 s de un mismo proceso, y 200 juntos, ~13 s. En la práctica las sesiones duran 30 días, así que solo se juntan muchos
   logins los primeros días del año. Opciones si molestara: una librería de bcrypt nativa, o avisar a los alumnos que
   entren escalonados el primer día.
3. **Cada pantalla hace entre 9 y 19 consultas a la base.** Con la base a pocos milisegundos no se nota; si algún día la
   base estuviera lejos, sí. Buena parte son consultas que se repiten en todas las pantallas (validar la sesión, cargar el usuario y las notificaciones): hasta la pantalla más simple, el calendario, hace 9.
4. **Tres pantallas crecen con los datos** (traen todo, sin paginar): la clase (todos sus comentarios), el inicio del alumno
   (todas las clases) y **Progreso** del docente (todos los alumnos con todas sus clases vistas). Con el volumen de la
   prueba andan bien; conviene volver a mirarlas si el contenido se multiplica por diez.

## Qué falta medir

- **Sobre Vercel y Supabase de verdad.** Los tiempos de arranque en frío, cuántas funciones se abren a la vez y cuántas
  conexiones abre cada una a Supabase. Con el pooler de Supabase no debería ser un problema a esta escala, pero no está medido. Probar contra el sitio publicado no se
  recomienda en Vercel Hobby, y de todos modos sería una prueba contra producción.
- **Escrituras.** Marcar una clase como vista, guardar asistencia y notas, y subir archivos se hacen con acciones del
  servidor, que este generador no simula. Guardar asistencia sí se probó por separado contra la base (transacción completa).
- **Límites del plan.** Con las precargas, cada persona genera del orden de 6 invocaciones por pantalla. Conviene mirar el panel
  *Usage* de Vercel el primer mes para ver cuánto de invocaciones y de tiempo de CPU se consume, y compararlo con lo incluido en el plan.

## Repetir la prueba

```bash
npm run loadtest:seed                       # una vez: crea los usuarios de prueba (solo en la base de desarrollo)
npx next build
AUTH_TRUST_HOST=true npx next start -p 3100
npm run loadtest:run -- --escenario pico    # también: base, entrada, estres
npm run loadtest:clean                      # al terminar: borra todo lo que creó el seed
```

Opciones: `--alumnos N`, `--docentes N`, `--duracion SEG`, `--entrada SEG`, `--pausa MIN-MAX` (en segundos), `--precarga N`
(0 para simular un navegador sin precargas) y `--url` (solo se acepta `localhost`).

**Seguridad:** el sembrado y el generador se niegan a correr si `DATABASE_URL` no apunta a la base de desarrollo
(`?schema=dev`), y el generador solo acepta `localhost` como destino. Todo lo que se crea tiene un identificador que empieza
con `lt_`, así que la limpieza no puede tocar datos reales.

Para medir sin la distancia a Supabase, apuntar `DATABASE_URL` y `DIRECT_URL` a un PostgreSQL local (con `?schema=dev`),
correr `npx prisma migrate deploy` y `npx prisma db seed`, y repetir los pasos de arriba.
