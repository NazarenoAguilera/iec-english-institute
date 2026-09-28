import type { Guide } from "./types";

export const staffGuide: Guide = {
  slug: "equipo",
  title: "Guía para profesores y administración",
  subtitle: "Manual de uso de la plataforma: grupos, asistencia, notas, calendario, avisos y administración.",
  version: "1.1 · septiembre de 2026",
  sections: [
    {
      id: "introduccion",
      title: "Introducción y roles",
      icon: "shield",
      intro:
        "Esta guía explica, paso a paso, cómo usar la plataforma en el trabajo diario. Está pensada para que cualquier persona del equipo pueda seguirla sin ayuda técnica. Las secciones marcadas como **Solo administración** las usa únicamente el personal con permisos de administración.",
      blocks: [
        { type: "heading", text: "Quién puede hacer qué" },
        {
          type: "table",
          head: ["Rol", "Qué puede hacer"],
          widths: [24, 76],
          rows: [
            [
              "**Profesor/a**",
              "Crear grupos (queda como docente a cargo) y trabajar con **sus** grupos: cargar la lista de alumnos, tomar asistencia, cargar notas y cargar fechas de evaluación. Además puede crear y editar el contenido (niveles, cursos, clases y material).",
            ],
            [
              "**Administrador/a**",
              "Todo lo anterior sobre **todos** los grupos, y además: asignar profesor a cada grupo, eliminar grupos, quitar alumnos de un grupo, cargar fechas para todo el instituto o por nivel, y usar la sección Administración (calendario lectivo, avisos de pago, matrículas, cuentas, exportar datos, datos de contacto, tareas automáticas e historial de cambios).",
            ],
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "Profesor/a con permisos de administración",
          text: "Una cuenta de profesor/a puede tener además permisos de administración. En el menú figura como **Profesor/a · Administración** y puede dictar grupos y administrar. Las cuentas de solo administración se muestran como **Administrador/a** y no dictan grupos.",
        },
        { type: "heading", text: "Conceptos clave" },
        {
          type: "table",
          head: ["Concepto", "Qué es"],
          widths: [24, 76],
          rows: [
            ["**Alumno (ficha)**", "La persona anotada en las listas del instituto. No necesita tener cuenta para figurar en una lista."],
            ["**Cuenta**", "El usuario con email y contraseña con el que un alumno entra a la plataforma."],
            ["**Vincular**", "Conectar la cuenta de un alumno con su ficha. Mientras no estén vinculadas, el alumno no ve sus cursos, asistencia ni notas."],
            ["**Nivel**", "Puede ser **Inglés** (regular), **Conversation** u **Otro idioma**."],
            ["**Grupo**", "Un curso concreto de un año: un nivel, con días, horario, aula y profesor/a a cargo."],
            ["**Inscripción**", "El alumno dentro de un grupo. Su estado puede ser **Activo** o **Baja**."],
            ["**Baja**", "El alumno deja de cursar pero sigue en la lista como historial. Se puede reactivar. No cuenta para avisos."],
          ],
        },
      ],
    },
    {
      id: "primeros-pasos",
      title: "Primeros pasos",
      icon: "key",
      intro: "Para entrar por primera vez necesitás una **matrícula**: un código que te entrega la administración.",
      blocks: [
        {
          type: "steps",
          items: [
            {
              title: "Pedí tu matrícula",
              text: "La administración la genera. Empieza con **PROF-** si sos profesor/a o con **ADM-** si sos de administración.",
            },
            { title: "Entrá a la web y tocá Crear cuenta", text: "Elegí la pestaña **Soy del equipo**." },
            {
              title: "Completá tus datos",
              text: "Nombre, apellido, email, contraseña (mínimo 8 caracteres) y el **número de matrícula**.",
            },
            { title: "Aceptá la política de privacidad y registrate" },
            { title: "Ingresá con tu email y contraseña", text: "Si olvidaste la contraseña, usá **¿Olvidaste tu contraseña?** en la pantalla de ingreso." },
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "La matrícula se usa una sola vez",
          text: "Cada código sirve para una única cuenta. Si se equivocaron de persona o se perdió, pedí a la administración que genere otra.",
        },
      ],
    },
    {
      id: "recorrido",
      title: "Recorrido por la plataforma",
      icon: "home",
      intro: "El menú de la izquierda te lleva a todo. En el celular se abre con el botón de las tres rayitas.",
      blocks: [
        {
          type: "table",
          head: ["Sección", "Para qué sirve"],
          widths: [24, 76],
          rows: [
            ["**Inicio**", "Resumen: cantidad de grupos y alumnos, pendientes por resolver, próximas fechas y tus grupos. En administración, además, la lista de **Puesta en marcha** del año."],
            ["**Contenido**", "Niveles, cursos y clases con el material de estudio. Acá se crea y se edita."],
            ["**Grupos**", "Los grupos del año. Cada uno tiene pestañas **Alumnos**, **Asistencia** y **Notas**."],
            ["**Calendario**", "Exámenes, trabajos prácticos y demás fechas, con su alta y edición."],
            ["**Alumnos**", "Todos los alumnos con sus grupos y cuentas, y las cuentas que todavía no están vinculadas."],
            ["**Progreso**", "Cuántas clases del contenido completó cada alumno."],
            ["**Administración**", "Solo administración: calendario lectivo, avisos de pago, matrículas y cuentas. Desde el **Panel** también se accede a Exportar datos, Datos de contacto, Tareas automáticas e Historial de cambios."],
            ["**Ayuda**", "Esta guía y la guía del alumno."],
            ["**Mi perfil**", "Tocando tu nombre, abajo a la izquierda: cambiar tu nombre, tu email y tu contraseña."],
            ["**Buscador** y **campanita**", "Arriba: el buscador de contenido y tus avisos."],
            ["**Botón del tema**", "Arriba a la derecha: va pasando entre claro, oscuro y el del sistema."],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Modo claro y modo oscuro",
          text: "El botón de arriba a la derecha alterna entre **claro**, **oscuro** y **el del sistema**. Dejándolo en el del sistema, la plataforma se pone oscura sola cuando la computadora o el celular están en modo oscuro: útil si cargás notas de noche. La elección se guarda en ese dispositivo, no en la cuenta, así que podés tenerlo distinto en la computadora del instituto y en tu celular.",
        },
      ],
    },
    {
      id: "grupos",
      title: "Grupos",
      icon: "users",
      intro: "Un grupo es un curso concreto del año. Todo lo demás (lista, asistencia, notas, fechas) cuelga de un grupo.",
      blocks: [
        { type: "heading", text: "Crear un grupo" },
        {
          type: "steps",
          items: [
            { title: "Entrá a Grupos y tocá Crear grupo", text: "También está el botón en Inicio." },
            { title: "Nombre del grupo", text: "Por ejemplo, **1st Year A**. Elegí un nombre que lo distinga de otros grupos del mismo nivel." },
            { title: "Nivel", text: "Es el nivel de contenido que cursa el grupo (Inglés, Conversation u otro idioma)." },
            { title: "Días de cursada", text: "Marcá uno o más días, de lunes a sábado. Con esto la asistencia arma las fechas de clase." },
            { title: "Horario de inicio y aula", text: "Son opcionales, pero los alumnos los ven en su tarjeta." },
            {
              title: "Profesor a cargo",
              text: "Solo lo elige la administración. Si el grupo lo crea un profesor, queda a su nombre.",
            },
            { title: "Guardá con Crear grupo", text: "Después, cargá la lista de alumnos." },
          ],
        },
        { type: "heading", text: "Editar o eliminar" },
        {
          type: "list",
          items: [
            "Dentro del grupo, **Editar grupo** permite cambiar nombre, nivel, días, horario, aula y profesor (este último, solo administración).",
            "**Eliminar grupo** (solo administración) borra también su lista, asistencia y notas. Pide confirmación y no se puede deshacer.",
            "Cada profesor ve únicamente sus grupos. La administración ve todos.",
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "Los grupos pertenecen a un año",
          text: "Un grupo queda asociado al año en que se creó. Al empezar un año nuevo hay que crear los grupos de ese año. Antes de hacerlo, conviene descargar una copia del año anterior (ver **Exportar a Excel**).",
        },
      ],
    },
    {
      id: "listas",
      title: "Listas de alumnos",
      icon: "user",
      intro: "Dentro de un grupo, la pestaña **Alumnos** muestra la lista y permite sumar gente. Podés cargar alumnos aunque todavía no tengan cuenta.",
      blocks: [
        { type: "heading", text: "Tres formas de sumar alumnos" },
        {
          type: "table",
          head: ["Pestaña", "Cuándo usarla"],
          widths: [28, 72],
          rows: [
            ["**Alumno nuevo**", "Para sumar de a uno: escribís apellido y nombre."],
            [
              "**Pegar lista**",
              "Para cargar un grupo entero. Pegá una línea por alumno con el formato **Apellido, Nombre** (también sirve copiar desde una planilla). Se cargan hasta 100 por vez. Si alguna línea no se puede cargar, queda listada bajo **No se cargaron**.",
            ],
            [
              "**Ya cargado o con cuenta**",
              "Para sumar a alguien que ya está en otro grupo, o a una cuenta que se registró y todavía no tiene ficha. Escribí para buscar.",
            ],
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "Reglas de inscripción",
          text: "Un alumno cursa **un solo nivel de inglés regular** a la vez, pero puede sumar Conversation u otros idiomas. La plataforma no deja inscribirlo en dos niveles de inglés ni dos veces en el mismo nivel, y te explica el motivo.",
        },
        { type: "heading", text: "Acciones sobre cada alumno" },
        {
          type: "table",
          head: ["Acción", "Qué hace"],
          widths: [28, 72],
          rows: [
            ["**Editar nombre**", "Corrige apellido o nombre."],
            ["**Vincular cuenta** / **Desvincular cuenta**", "Conecta o separa la cuenta del alumno con su ficha (ver más abajo)."],
            ["**Dar de baja** / **Reactivar**", "Marca que dejó de cursar sin borrar su historial. Un alumno de baja no recibe avisos de faltas ni se le puede tomar asistencia."],
            ["**Quitar** (solo administración)", "Lo saca del grupo y borra su historial en él. Usalo solo para errores de carga; si dejó de cursar, usá **Dar de baja**."],
          ],
        },
        { type: "heading", text: "Vincular la cuenta de un alumno" },
        {
          type: "p",
          text: "Un alumno ve sus cursos, asistencia y notas solo cuando su cuenta está vinculada con su ficha. Hay dos caminos:",
        },
        {
          type: "steps",
          items: [
            {
              title: "Desde Alumnos, en Cuentas sin vincular",
              text: "Si el nombre de la cuenta coincide con una ficha, aparece un botón **Vincular con Apellido, Nombre**. Un clic y queda conectado.",
            },
            {
              title: "Desde la lista del grupo",
              text: "Si no hay coincidencia, usá **Vincular cuenta** en la fila del alumno y elegí la cuenta. También podés sumar la cuenta con la pestaña **Ya cargado o con cuenta**.",
            },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          text: "En **Inicio** aparece un aviso de **Pendientes** cuando hay cuentas sin vincular o grupos sin profesor. Revisalo seguido durante las primeras semanas del año.",
        },
      ],
    },
    {
      id: "asistencia",
      title: "Asistencia",
      icon: "checkSquare",
      intro: "La asistencia se toma por mes y por grupo. Por defecto **todos figuran presentes**: solo hay que marcar las faltas.",
      blocks: [
        { type: "heading", text: "Cómo tomar asistencia" },
        {
          type: "steps",
          items: [
            { title: "Entrá al grupo y abrí la pestaña Asistencia", text: "Se muestra el mes actual. Con las flechas pasás a otros meses." },
            {
              title: "Mirá las columnas",
              text: "Cada columna es una clase, calculada con los días del grupo y el calendario lectivo (sin feriados ni recesos).",
            },
            {
              title: "Marcá las faltas con un clic en la celda del alumno",
              text: "Un clic marca **A** (falta), otro **J** (falta justificada) y otro la quita. También se puede con el teclado, que es bastante más rápido: ver abajo.",
            },
            {
              title: "Si ese día no hubo clase",
              text: "Tildá **Sin clase** en la columna. Esa fecha no cuenta para nadie.",
            },
            {
              title: "Si hubo una clase extra o una recuperación",
              text: "Elegí la fecha en **Clase extra** y tocá **Agregar fecha**. Aparece una columna nueva marcada como **Extra**.",
            },
            {
              title: "Tocá Guardar asistencia",
              text: "Los cambios no se guardan hasta ese momento. Mientras haya algo sin guardar aparece el aviso **Hay cambios sin guardar**, y si intentás salir de la pantalla la plataforma te pregunta antes de dejarte ir.",
            },
          ],
        },
        {
          type: "legend",
          items: [
            { chip: "A", tone: "red", text: "Falta." },
            { chip: "J", tone: "amber", text: "Falta justificada." },
            { chip: "-", tone: "slate", text: "No hubo clase ese día." },
            { chip: "Pendiente", tone: "amber", text: "Clase pasada que todavía no se guardó." },
          ],
        },
        {
          type: "list",
          items: [
            "Solo se puede marcar el día de hoy y fechas pasadas. Las próximas figuran como **Próxima**.",
            "Las columnas **Mes** y **Año** suman las faltas de cada alumno. La fila **Faltas** suma por clase.",
            "Los alumnos de baja aparecen resaltados y no se pueden marcar.",
            "Las faltas justificadas se muestran distinto, pero **cuentan igual** que cualquier falta para los avisos.",
          ],
        },
        { type: "heading", text: "Cargarla con el teclado" },
        {
          type: "p",
          text: "Un grupo de 25 alumnos por 4 clases son 100 celdas. Con el mouse es una por una; con el teclado se hace de corrido, sin soltar las manos.",
        },
        {
          type: "table",
          head: ["Tecla", "Qué hace"],
          widths: [30, 70],
          rows: [
            ["**Flechas**", "Se mueve entre celdas en las cuatro direcciones. Saltea sola a los alumnos de baja y los días sin clase."],
            ["**A**", "Marca falta."],
            ["**J**", "Marca falta justificada."],
            ["**P**", "Deja al alumno presente, o sea, borra la marca."],
            ["**Tab**", "Entra a la grilla desde el resto de la pantalla."],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "La forma más rápida",
          text: "Hacé un clic en la primera celda y de ahí en más usá solo el teclado: **A** o **J** para marcar, flecha abajo para pasar al alumno siguiente, flecha derecha para cambiar de clase. No hace falta volver al mouse hasta guardar.",
        },
        { type: "heading", text: "Avisos automáticos por faltas" },
        {
          type: "p",
          text: "Al guardar la asistencia, la plataforma revisa si algún alumno llegó al límite. Si es así, avisa **al alumno** (si tiene cuenta vinculada) **y al profesor del grupo**, y te muestra cuántos avisos se enviaron.",
        },
        {
          type: "table",
          head: ["Regla", "Detalle"],
          widths: [30, 70],
          rows: [
            ["**Cuándo se avisa**", "Al llegar a **4 faltas seguidas** o a **5 faltas dentro de un mismo mes**, en un curso."],
            ["**Justificadas**", "Cuentan igual que las demás."],
            ["**Cuántas veces**", "Como máximo **un aviso por mes** y hasta **3 en total**. Si el alumno vuelve a asistir, el conteo arranca de nuevo."],
            ["**Cuándo no se avisa**", "Por alumnos dados de baja ni por faltas de hace más de 2 semanas."],
            ["**Duración del aviso**", "Desaparece solo a los 3 días."],
          ],
        },
        { type: "heading", text: "Recordatorio para el profesor" },
        {
          type: "p",
          text: "Si pasan **más de dos semanas hábiles** sin que se cargue asistencia en un grupo que tuvo clases, el profesor recibe un aviso en la campanita. Solo cuenta días hábiles: no molesta durante feriados ni receso. Se repite, como máximo, una vez por semana. Para funcionar necesita que el **ciclo lectivo** esté cargado (ver Administración).",
        },
        {
          type: "callout",
          tone: "tip",
          title: "Buena práctica",
          text: "Cargá la asistencia el mismo día de la clase o al terminar la semana. Así los avisos a los alumnos llegan a tiempo y no se acumulan recordatorios.",
        },
        {
          type: "callout",
          tone: "info",
          title: "Los cambios quedan registrados",
          text: "Cada falta que cargás, cambiás o quitás queda anotada con tu nombre y la fecha y hora. Lo puede ver la administración en el historial de cambios. Guardar de nuevo lo mismo no deja registro.",
        },
      ],
    },
    {
      id: "notas",
      title: "Notas",
      icon: "award",
      intro: "Cada grupo tiene una planilla anual de notas, en la pestaña **Notas**. Cada alumno ve solamente las suyas.",
      blocks: [
        { type: "heading", text: "Cómo está armada la planilla" },
        {
          type: "table",
          head: ["Período", "Mes", "Columnas"],
          widths: [24, 24, 52],
          rows: [
            ["Módulos 1 a 3", "Abril, mayo y junio", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Parcial", "Julio", "Escrita y Oral"],
            ["Módulos 4 a 7", "Agosto a noviembre", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Final", "Diciembre", "Escrita y Oral"],
            ["Notas especiales", "Sin mes", "Conferencia 1 y 2, Lectura 1 y 2"],
          ],
        },
        { type: "heading", text: "Cómo cargar notas" },
        {
          type: "steps",
          items: [
            { title: "Abrí la pestaña Notas del grupo" },
            {
              title: "Escribí la nota en la celda del alumno",
              text: "Si escribís un punto, se convierte solo en coma.",
            },
            {
              title: "Movete con las flechas",
              text: "**Enter** o flecha abajo pasan al alumno siguiente; flecha arriba, al anterior. Las flechas izquierda y derecha cambian de columna, pero recién cuando el cursor llegó al borde del número: así podés corregir un 8,5 sin que se te escape la celda. Los alumnos de baja se saltean solos.",
            },
            { title: "Repetí con las demás celdas", text: "Podés cargar varias notas antes de guardar." },
            {
              title: "Tocá Guardar notas",
              text: "Mientras haya cambios sin guardar, el botón se habilita y aparece el aviso **Hay N cambios sin guardar**. Si intentás salir de la pantalla sin guardar, la plataforma te pregunta antes de dejarte ir.",
            },
          ],
        },
        { type: "heading", text: "Reglas de las notas" },
        {
          type: "list",
          items: [
            "Se admite **0** (no asistió o entregó en blanco) o una nota **de 1 a 10 con un solo decimal**, con coma: por ejemplo 8,5. No existen notas entre 0 y 1.",
            "Se aprueba con **7 o más**. Las menores a 7 se ven en rojo.",
            "Dejar una celda vacía borra la nota.",
            "Las notas de los alumnos de baja no se editan.",
            "La columna **I** (inasistencias del mes) se calcula sola con la asistencia. No se edita.",
          ],
        },
        { type: "heading", text: "Recuperatorios" },
        {
          type: "p",
          text: "Un recuperatorio **reemplaza** la nota anterior: no se guardan las dos. Escribí la nota final del recuperatorio y tocá la **R** que aparece en la esquina de la celda. La celda queda naranja. Volvé a tocar la R para quitar la marca.",
        },
        {
          type: "legend",
          items: [
            { chip: "8,5", tone: "emerald", text: "Aprobada (7 o más)." },
            { chip: "5", tone: "red", text: "Menor a 7." },
            { chip: "7", tone: "orange", text: "Recuperatorio." },
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "Los cambios quedan registrados",
          text: "Cada nota que cargás, modificás o borrás queda anotada con tu nombre, la fecha y hora, y el valor anterior y el nuevo. Lo puede ver la administración en el historial de cambios.",
        },
      ],
    },
    {
      id: "calendario",
      title: "Calendario y fechas de evaluación",
      icon: "calendar",
      intro: "En **Calendario** se cargan exámenes, trabajos prácticos y otras fechas. Los alumnos las ven y reciben un aviso el día anterior.",
      blocks: [
        {
          type: "steps",
          items: [
            { title: "Entrá a Calendario", text: "Al final de la página está **Agregar evento**." },
            { title: "Título", text: "Por ejemplo, **Examen de Present Perfect**." },
            {
              title: "Tipo",
              text: "Examen, Pre-examen, Trabajo práctico, Listening, Parcial, Final, Conferencia, Lectura u Otro.",
            },
            {
              title: "Para",
              text: "A quién le corresponde. Un profesor elige entre **sus grupos**. La administración puede elegir **todo el instituto**, un **nivel** o un grupo.",
            },
            { title: "Fecha y Hasta", text: "**Hasta** es opcional y sirve para eventos de varios días." },
            {
              title: "Detalle (opcional) y guardar",
              text: "Sumá aclaraciones como temas o consignas.",
            },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Cronogramas con distintas fechas por día de cursada",
          text: "Si elegís un **nivel**, aparece la casilla **Solo para los grupos que cursan ese día de la semana**. Sirve cuando hay una fecha para los grupos de lunes y miércoles y otra para los de martes y jueves.",
        },
        {
          type: "list",
          items: [
            "Cada profesor edita y borra las fechas de **sus** grupos. La administración puede editar cualquiera.",
            "Los **feriados y días sin clases** los carga solo la administración, en Administración > Calendario lectivo. No generan avisos y no cuentan como faltas.",
            "Los alumnos reciben el aviso **un día antes** del evento, al mediodía. Cargá las fechas con al menos dos días de anticipación para asegurar que el aviso salga.",
          ],
        },
      ],
    },
    {
      id: "contenido",
      title: "Contenido: niveles, cursos y clases",
      icon: "book",
      intro: "El material de estudio se organiza en tres niveles de detalle: **nivel > curso > clase**. Los profesores y la administración pueden crearlo y editarlo.",
      blocks: [
        {
          type: "steps",
          items: [
            {
              title: "Creá un nivel",
              text: "En **Contenido**, usá **Crear nivel nuevo**: escribí el nombre y elegí el tipo (Inglés, Conversation u Otro idioma).",
            },
            { title: "Creá los cursos del nivel", text: "Entrá al nivel y usá **Crear curso nuevo**." },
            {
              title: "Creá las clases",
              text: "Entrá al curso y usá **Crear clase** para una sola, o **Crear clases** para cargar muchas a la vez: una por línea, con el formato **Título | Descripción** (la descripción es opcional).",
            },
            {
              title: "Cargá el material de cada clase",
              text: "Dentro de la clase podés agregar bloques de texto, **archivos** (PDF, video, audio o imagen, de hasta 20 MB) y **enlaces**.",
            },
          ],
        },
        {
          type: "list",
          items: [
            "Cada nivel, curso y clase tiene el botón **Editar** y la opción de eliminar (siempre con confirmación).",
            "Los niveles se ordenan con las flechas **Subir nivel** y **Bajar nivel**.",
            "Un nivel **no se puede eliminar si tiene grupos**. Primero hay que resolver los grupos.",
            "En cada clase hay una sección de **Comentarios**. Los profesores pueden borrar comentarios inapropiados.",
            "Los alumnos con inscripción activa abren solo el contenido de su nivel. Los demás niveles los ven bloqueados. Un alumno sin inscripciones ve todo.",
          ],
        },
        {
          type: "p",
          text: "En **Progreso** se ve cuántas clases completó cada alumno, útil para acompañar a quien se atrasa.",
        },
      ],
    },
    {
      id: "avisos",
      title: "Avisos automáticos",
      icon: "bell",
      intro: "La plataforma envía avisos sola. Aparecen en la campanita, arriba a la derecha, y se procesan una vez por día, alrededor del mediodía (hora de Argentina).",
      blocks: [
        {
          type: "table",
          head: ["Aviso", "Quién lo recibe", "Cuándo", "Vigencia"],
          widths: [22, 24, 32, 22],
          rows: [
            ["**Fecha de evaluación**", "Alumnos del grupo, nivel o instituto al que corresponde", "El día anterior al evento", "Unos 6 meses"],
            ["**Muchas faltas**", "El alumno y el profesor del grupo", "Al guardar asistencia que llega al límite", "3 días"],
            ["**Falta cargar asistencia**", "El profesor del grupo", "Más de 2 semanas hábiles sin carga", "7 días"],
            ["**Cuota mensual**", "Alumnos con cuenta que siguen cursando", "Días 1 y 7, de marzo a diciembre", "Hasta el día 10"],
            ["**Derecho de examen final**", "Alumnos con cuenta que siguen cursando", "Día 1 de septiembre a diciembre", "14 días"],
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "La plataforma no cobra",
          text: "Los avisos de cuota y de derecho de examen son solo recordatorios. No hay medios de pago ni registro de pagos. Los alumnos que dejaron todos sus cursos del año no los reciben. Los textos se pueden editar (ver Administración > Avisos de pago).",
        },
      ],
    },
    {
      id: "exportar",
      title: "Exportar a Excel",
      icon: "download",
      intro: "Podés descargar la asistencia y las notas en archivos de Excel, como copia de respaldo o para trabajar fuera de la plataforma.",
      blocks: [
        { type: "heading", text: "Por grupo (profesores y administración)" },
        {
          type: "steps",
          items: [
            { title: "Abrí la pestaña Asistencia o Notas del grupo" },
            { title: "Tocá Descargar Excel", text: "Se descarga la planilla completa del año de ese grupo." },
          ],
        },
        { type: "heading", text: "De todos los grupos (solo administración)", },
        {
          type: "p",
          text: "En **Administración > Exportar datos** elegís el año y descargás **Asistencia** o **Notas** de todos los grupos en un solo archivo, con una hoja por grupo.",
        },
        { type: "heading", text: "Cómo leer los archivos" },
        {
          type: "table",
          head: ["Archivo", "Contenido"],
          widths: [22, 78],
          rows: [
            [
              "**Asistencia**",
              "Una columna por clase dada (agrupadas por mes) y una fila por alumno. **A** falta, **J** justificada, vacío presente, **-** no hubo clase. Al final, totales de faltas injustificadas, justificadas y total.",
            ],
            [
              "**Notas**",
              "La planilla anual con todos los módulos, el parcial, el final y las notas especiales, más las inasistencias de cada mes. Las notas son números, así que se pueden usar en fórmulas. Los recuperatorios van con fondo amarillo y las notas menores a 7 en rojo.",
            ],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Descargá una copia una vez por mes",
          text: "La plataforma no hace copias de respaldo automáticas de las notas y la asistencia. Bajar los archivos de **Administración > Exportar datos** una vez por mes te asegura tener siempre un respaldo reciente.",
        },
        {
          type: "callout",
          tone: "warning",
          title: "Cuidá estos archivos",
          text: "Contienen nombres de alumnos. Guardalos en un lugar de acceso restringido y no los compartas por canales abiertos.",
        },
      ],
    },
    {
      id: "administracion",
      title: "Administración",
      icon: "shield",
      adminOnly: true,
      intro: "Esta sección la usa solo el personal con permisos de administración. Se accede desde el menú **Administración**.",
      blocks: [
        { type: "heading", text: "Puesta en marcha del año" },
        {
          type: "p",
          text: "En **Inicio** aparece el recuadro **Puesta en marcha** con los pasos para dejar el año listo. Cada paso lleva a su pantalla y se tilda solo cuando está hecho. El recuadro desaparece cuando se completan los obligatorios.",
        },
        {
          type: "table",
          head: ["Paso", "Obligatorio", "Dónde se hace"],
          widths: [46, 16, 38],
          rows: [
            ["Cargar el ciclo lectivo", "Sí", "Administración > Calendario lectivo"],
            ["Cargar feriados y receso invernal", "Sí", "Administración > Calendario lectivo"],
            ["Crear los grupos y asignar profesor", "Sí", "Grupos"],
            ["Cargar las listas de alumnos", "Sí", "Grupos > Alumnos"],
            ["Revisar los textos de los avisos de pago", "Opcional", "Administración > Avisos de pago"],
            ["Cargar los datos de contacto", "Opcional", "Administración > Datos de contacto"],
          ],
        },
        { type: "heading", text: "Calendario lectivo" },
        {
          type: "steps",
          items: [
            {
              title: "Cargá el ciclo lectivo",
              text: "En **Administración > Calendario lectivo**, indicá el inicio y el fin de clases del año.",
            },
            {
              title: "Cargá los feriados y el receso",
              text: "En **Agregar feriado o receso**, elegí la fecha. Para varios días seguidos (por ejemplo, el receso de invierno) completá también **Hasta**.",
            },
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "Por qué es importante",
          text: "Con el ciclo lectivo y los feriados cargados, la plataforma sabe qué días hay clase: arma bien las columnas de asistencia y solo avisa a un profesor cuando realmente pasaron más de dos semanas hábiles. Sin el ciclo lectivo, **no se envían los recordatorios de asistencia** y la asistencia muestra todos los días de cursada.",
        },
        { type: "heading", text: "Avisos de pago" },
        {
          type: "p",
          text: "En **Administración > Avisos de pago** se editan los tres textos automáticos: el primer aviso de la cuota (día 1), el recordatorio (día 7) y el derecho de examen final (día 1 de septiembre a diciembre).",
        },
        {
          type: "list",
          items: [
            "Podés escribir **{mes}** dentro del texto y se reemplaza por el mes en curso (por ejemplo, octubre). El límite es de 500 caracteres.",
            "**Guardar texto** aplica el cambio. **Restaurar texto original** vuelve al texto por defecto.",
            "**Enviarme una prueba** te manda el aviso solo a vos, para revisarlo sin molestar a los alumnos.",
          ],
        },
        { type: "heading", text: "Matrículas del equipo" },
        {
          type: "steps",
          items: [
            { title: "Entrá a Administración > Matrículas" },
            { title: "Tocá el botón correspondiente", text: "**Matrícula de profesor/a** o **Matrícula de administrador/a**." },
            { title: "Entregá el código a la persona", text: "Se ve en pantalla apenas se genera. Cada código sirve una sola vez." },
          ],
        },
        {
          type: "p",
          text: "En la lista, cada matrícula figura como **Disponible** o como **Usada por** (con el nombre y el email de quien la usó).",
        },
        { type: "heading", text: "Cuentas" },
        {
          type: "list",
          items: [
            "El interruptor **Permisos de administración** de cada profesor/a le da o le quita esos permisos. El cambio es inmediato.",
            "La lista permite **eliminar la cuenta** de un alumno. Se borran su progreso y sus comentarios. La ficha del alumno en las listas no se toca: queda sin cuenta vinculada.",
          ],
        },
        { type: "heading", text: "Eliminar alumnos de la lista del instituto" },
        {
          type: "p",
          text: "Quitar a un alumno de un grupo, o borrar un grupo, no lo elimina de la sección **Alumnos**. Para borrarlo definitivamente:",
        },
        {
          type: "list",
          items: [
            "En **Alumnos**, tocá **Eliminar** en la fila del alumno. Se borran su ficha, inscripciones, faltas y notas.",
            "Si hay alumnos que no están en ningún grupo, arriba aparece un aviso amarillo con un botón para eliminarlos a todos juntos.",
            "Su cuenta, si tiene, no se borra: queda sin vincular.",
            "Siempre pide confirmación y **no se puede deshacer**. Antes, conviene exportar una copia.",
          ],
        },
        { type: "heading", text: "Tareas automáticas" },
        {
          type: "p",
          text: "Una vez por día, alrededor del mediodía, la plataforma envía sola los avisos de fechas de evaluación, de cuota y de derecho de examen, y los recordatorios de asistencia a los profesores. En **Administración > Tareas automáticas** se ve cuándo corrió por última vez y cómo le fue a cada trabajo.",
        },
        {
          type: "table",
          head: ["Estado", "Qué significa"],
          widths: [26, 74],
          rows: [
            ["**Funcionando**", "La última corrida fue hace menos de un día y medio y salió todo bien."],
            ["**Con errores**", "Algún trabajo falló. Algunos avisos pueden no haberse enviado."],
            ["**Sin ejecutarse**", "Pasaron más de 36 horas sin corridas: los avisos pueden no estar saliendo."],
            ["**Sin datos todavía**", "Todavía no hay ninguna corrida registrada."],
          ],
        },
        {
          type: "p",
          text: "Cuando una corrida falla, los administradores reciben una notificación en la campanita. En **Inicio**, dentro de **Pendientes**, también aparece un aviso si la última corrida tuvo errores o si hace más de un día y medio que no corre. En cualquiera de los dos casos, avisá a soporte técnico.",
        },
        { type: "heading", text: "Historial de cambios" },
        {
          type: "p",
          text: "En **Administración > Historial de cambios** se ve quién cargó o modificó notas y asistencia, y cuándo: fecha y hora, quién lo hizo, el grupo, el alumno y el detalle del cambio (por ejemplo, **Módulo 1 · Escrita: cambió de 7 a 8,5**).",
        },
        {
          type: "list",
          items: [
            "Se puede filtrar por grupo, por tipo (notas o asistencia) o buscando un nombre o un texto.",
            "Solo lo ve la administración. Los profesores saben que sus cambios quedan registrados.",
            "Guardar de nuevo los mismos datos no genera registros: solo se anotan los cambios reales.",
            "Si se elimina a un alumno de la lista del instituto, también se borra su historial.",
          ],
        },
        { type: "heading", text: "Datos de contacto" },
        {
          type: "p",
          text: "En **Administración > Datos de contacto** cargás dirección, teléfono o WhatsApp, email y horario de atención. Se muestran al pie de todas las páginas y en la política de privacidad. Los campos vacíos no se muestran.",
        },
        { type: "heading", text: "Cambio de año" },
        {
          type: "steps",
          items: [
            { title: "Descargá una copia del año que termina", text: "En **Administración > Exportar datos**." },
            { title: "Cargá el ciclo lectivo y los feriados del nuevo año" },
            { title: "Creá los grupos del año y asigná los profesores" },
            {
              title: "Cargá las listas",
              text: "Los alumnos que ya existen se suman con la pestaña **Ya cargado o con cuenta**, así no se duplican.",
            },
            { title: "Depurá la sección Alumnos", text: "Eliminá a quienes ya no forman parte del instituto." },
          ],
        },
      ],
    },
    {
      id: "rutina",
      title: "Rutina recomendada",
      icon: "clock",
      intro: "Una guía rápida de qué hacer y cuándo, para que la plataforma esté siempre al día.",
      blocks: [
        {
          type: "table",
          head: ["Cuándo", "Tarea", "Quién"],
          widths: [22, 58, 20],
          rows: [
            ["**Antes de empezar el año**", "Ciclo lectivo, feriados, grupos con profesor y listas de alumnos. Seguir la lista de Puesta en marcha.", "Administración"],
            ["**Primeras semanas**", "Vincular las cuentas de los alumnos que se registran (ver Pendientes en Inicio).", "Profesores y administración"],
            ["**Cada semana**", "Tomar asistencia de los grupos y guardar.", "Profesores"],
            ["**Cuando se fija una evaluación**", "Cargarla en el calendario, para que los alumnos reciban el aviso.", "Profesores"],
            ["**Al corregir**", "Cargar las notas y guardar.", "Profesores"],
            ["**Cada semana**", "Mirar Pendientes en Inicio: cuentas sin vincular, grupos sin profesor y avisos de la tarea automática.", "Administración"],
            ["**Cada mes**", "Descargar una copia de asistencia y notas (Exportar datos) y revisar que los avisos de pago estén bien redactados.", "Administración"],
            ["**Al cerrar el año**", "Exportar asistencia y notas de todos los grupos.", "Administración"],
          ],
        },
      ],
    },
    {
      id: "faq",
      title: "Preguntas frecuentes",
      icon: "help",
      blocks: [
        {
          type: "faq",
          items: [
            {
              q: "Un alumno dice que no ve sus cursos ni sus notas.",
              a: "Casi siempre es porque su cuenta no está vinculada con su ficha. Revisá **Alumnos > Cuentas sin vincular** o usá **Vincular cuenta** en la lista del grupo.",
            },
            {
              q: "No me deja inscribir a un alumno en un grupo.",
              a: "Por regla, un alumno no puede estar en dos niveles de inglés a la vez ni dos veces en el mismo nivel. Podés sumarlo a Conversation u otro idioma. El mensaje de error indica en qué grupo ya está.",
            },
            {
              q: "Me equivoqué al marcar una falta.",
              a: "Volvé a hacer clic en la celda hasta que quede vacía y tocá **Guardar asistencia**.",
            },
            {
              q: "No aparecen las columnas de clases de un mes.",
              a: "Las columnas salen de los días del grupo y del calendario lectivo. Revisá que el grupo tenga días cargados y que el ciclo lectivo y los feriados sean correctos. Si hubo una clase extra, agregala con **Clase extra**.",
            },
            {
              q: "Cargué una nota por error.",
              a: "Borrá el contenido de la celda y guardá: la nota se elimina. Si fue un recuperatorio, quitá también la marca R.",
            },
            {
              q: "Un alumno dejó de cursar. ¿Lo elimino?",
              a: "No. Usá **Dar de baja**: conserva el historial y deja de recibir avisos. Solo se elimina para depurar la lista, y únicamente lo hace la administración.",
            },
            {
              q: "No me llegan los recordatorios de asistencia.",
              a: "Necesitan que el ciclo lectivo esté cargado y que hayan pasado más de dos semanas hábiles sin cargar asistencia. Pedile a la administración que revise Administración > Calendario lectivo.",
            },
            {
              q: "¿Puedo recuperar algo que se eliminó?",
              a: "No. Las eliminaciones son definitivas. Por eso siempre piden confirmación y conviene exportar una copia antes de depurar.",
            },
            {
              q: "Olvidé mi contraseña.",
              a: "En la pantalla de ingreso, **¿Olvidaste tu contraseña?** te envía un enlace por email.",
            },
            {
              q: "Quiero cambiar mi nombre, mi email o mi contraseña.",
              a: "Tocá tu nombre, abajo a la izquierda, para abrir **Mi perfil**. Para cambiar el email o la contraseña te pide la contraseña actual. Al cambiar la contraseña se cierran las sesiones abiertas en todos los dispositivos, incluida la que estás usando: hay que ingresar de nuevo. Lo mismo pasa si la restablecés con el enlace del email.",
            },
            {
              q: "¿Cómo sé quién cambió una nota o una falta?",
              a: "En **Administración > Historial de cambios** (solo administración). Ahí figura quién lo hizo, cuándo y qué valor tenía antes.",
            },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          text: "Si algo no funciona como esperás, anotá qué estabas haciendo y en qué pantalla, y avisale a la administración.",
        },
      ],
    },
  ],
};
