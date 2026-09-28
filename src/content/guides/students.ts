import type { Guide } from "./types";

export const studentsGuide: Guide = {
  slug: "alumnos",
  title: "Guía del alumno",
  subtitle: "Todo lo que necesitás para usar la plataforma del instituto, paso a paso.",
  version: "1.1 · septiembre de 2026",
  sections: [
    {
      id: "empezar",
      title: "Empezá: creá tu cuenta",
      icon: "user",
      intro: "Para usar la plataforma necesitás una cuenta. Se crea en un minuto y es gratis.",
      blocks: [
        {
          type: "steps",
          items: [
            { title: "Entrá a la web del instituto", text: "Tocá el botón **Crear cuenta**." },
            { title: "Elegí la opción Soy alumno/a", text: "Es la que aparece marcada al abrir la pantalla de registro." },
            {
              title: "Completá tus datos",
              text: "Nombre, apellido, email y una contraseña de **al menos 8 caracteres**. Escribí tu nombre y apellido igual que en el instituto.",
            },
            { title: "Aceptá la política de privacidad", text: "Tildá la casilla y tocá el botón de registrarte." },
            { title: "¡Listo!", text: "Ya podés entrar con tu email y tu contraseña." },
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "Tu cuenta y tu lugar en el curso son dos cosas distintas",
          text: "Después de registrarte, tu profesor/a o la administración te suma a la lista de tu grupo y tu cuenta queda conectada con ese lugar. Hasta que eso pase vas a ver el material de estudio, pero todavía no tus cursos, tu asistencia ni tus notas. Si pasaron unos días, avisale a tu profesor/a.",
        },
        {
          type: "callout",
          tone: "tip",
          title: "¿Te olvidaste la contraseña?",
          text: "En la pantalla de ingreso tocá **¿Olvidaste tu contraseña?**. Te llega un email con un enlace para crear una nueva. Si no lo ves, mirá la carpeta de spam.",
        },
      ],
    },
    {
      id: "pantalla",
      title: "Conocé la pantalla",
      icon: "home",
      intro: "Todo está en el menú de la izquierda. En el celular, el menú se abre con el botón de las tres rayitas, arriba a la izquierda.",
      blocks: [
        {
          type: "callout",
          tone: "tip",
          title: "Claro, oscuro o el de tu celular",
          text: "El botón de arriba a la derecha va pasando entre **claro**, **oscuro** y **el del sistema**. Si lo dejás en el del sistema, la plataforma se pone oscura sola cuando tu celular o tu computadora están en modo oscuro. Lo que elijas queda guardado en ese dispositivo.",
        },
        {
          type: "table",
          head: ["Dónde", "Para qué sirve"],
          widths: [30, 70],
          rows: [
            ["**Inicio**", "Tu resumen: cuánto avanzaste, las próximas fechas y tus cursos."],
            ["**Contenido**", "Los niveles, cursos y clases con todo el material de estudio."],
            ["**Mis cursos**", "Los grupos en los que cursás, con profesor/a, días y horario."],
            ["**Calendario**", "Exámenes, trabajos prácticos, feriados y otras fechas importantes."],
            ["**Buscador** (arriba)", "Para encontrar una clase o un material escribiendo una palabra."],
            ["**El botón del tema** (arriba a la derecha)", "Cambia entre claro, oscuro y el del sistema. Tocalo para ir pasando de uno a otro."],
            ["**La campanita** (arriba a la derecha)", "Tus avisos: fechas de examen, faltas y recordatorios de pago."],
            ["**Tu nombre** (abajo a la izquierda)", "Al tocarlo abrís **Mi perfil**. Justo debajo está el botón **Cerrar sesión**."],
          ],
        },
      ],
    },
    {
      id: "cursos",
      title: "Tus cursos",
      icon: "users",
      intro: "En **Mis cursos** aparecen los grupos en los que estás anotado/a este año.",
      blocks: [
        {
          type: "list",
          items: [
            "Cada tarjeta muestra el nombre del grupo, si es Inglés, Conversation u otro idioma, tu profesor/a, los días y el horario, y el aula.",
            "Tocá una tarjeta para entrar al curso. Adentro vas a encontrar **Tu asistencia** y **Tus notas**.",
            "Podés cursar Conversation u otro idioma además de tu nivel de inglés. Lo que no se puede es estar en dos niveles de inglés a la vez.",
          ],
        },
        {
          type: "callout",
          tone: "tip",
          text: "Si tu curso no aparece, es porque todavía no te sumaron a la lista del grupo. Avisale a tu profesor/a o a la administración.",
        },
      ],
    },
    {
      id: "contenido",
      title: "El material de estudio",
      icon: "book",
      intro: "El contenido está ordenado en tres pisos: **niveles**, dentro de cada nivel hay **cursos**, y dentro de cada curso hay **clases**.",
      blocks: [
        {
          type: "steps",
          items: [
            { title: "Entrá a Contenido", text: "Vas a ver los niveles del instituto." },
            { title: "Elegí tu nivel y abrí un curso" },
            {
              title: "Abrí una clase",
              text: "Ahí está el material: texto, archivos para descargar, videos, audios y enlaces.",
            },
            {
              title: "Marcá tu avance",
              text: "Cuando termines, tocá **Marcar como completada**. Tu progreso se ve en Inicio.",
            },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Seguí donde dejaste",
          text: "En Inicio, la barra **Tu progreso general** te muestra cuántas clases completaste y el botón **Continuar** te lleva a la próxima clase pendiente.",
        },
        {
          type: "callout",
          tone: "info",
          title: "Los niveles bloqueados",
          text: "Podés ver que existen otros niveles, pero solo abrís el contenido completo de los cursos en los que estás inscripto/a. Es normal que los demás tengan candado.",
        },
        {
          type: "p",
          text: "Al final de cada clase hay una sección de **Comentarios** para hacer preguntas. Lo que escribas queda visible en esa clase: cuidá el lenguaje y no compartas datos personales.",
        },
      ],
    },
    {
      id: "calendario",
      title: "El calendario",
      icon: "calendar",
      intro: "En **Calendario** ves las fechas que te corresponden: las de todo el instituto, las de tu nivel y las de tu grupo.",
      blocks: [
        {
          type: "legend",
          items: [
            { chip: "Examen", tone: "red", text: "Exámenes, parciales y finales." },
            { chip: "Pre-examen", tone: "amber", text: "Fechas de pre-examen." },
            { chip: "Trabajo práctico", tone: "sky", text: "Trabajos prácticos." },
            { chip: "Listening", tone: "indigo", text: "Evaluaciones de listening." },
            { chip: "Conferencia", tone: "emerald", text: "Conferencias y lecturas." },
            { chip: "Feriado", tone: "slate", text: "Días sin clases." },
          ],
        },
        {
          type: "list",
          items: [
            "Usá las flechas para pasar de un mes a otro. Debajo del calendario está la lista de eventos del mes, con su detalle.",
            "En **Inicio** aparece el cuadro **Próximas fechas**, para no perderte nada.",
            "El día antes de cada examen o trabajo práctico te llega un aviso en la campanita.",
          ],
        },
      ],
    },
    {
      id: "asistencia",
      title: "Tu asistencia",
      icon: "checkSquare",
      intro: "Tu profesor/a marca las faltas en cada clase. En **Inicio** ves el resumen, y el detalle día por día entrando a tu curso.",
      blocks: [
        {
          type: "p",
          text: "En **Inicio**, el bloque **Tu asistencia** te muestra cuántas faltas llevás este mes, cuántas en el año y **cuántas te quedan antes de que salte el aviso**. Si estás a una sola de llegar, el bloque te lo avisa en naranja. La idea es que te enteres antes y no después.",
        },
        {
          type: "legend",
          items: [
            { chip: "12", tone: "red", text: "Faltaste ese día del mes." },
            { chip: "19 · justificada", tone: "amber", text: "Faltaste, pero tu profesor/a la marcó como justificada." },
          ],
        },
        {
          type: "list",
          items: [
            "Dentro del curso ves cuántas faltas llevás en el año, agrupadas por mes y con el día de cada una.",
            "Si no ves ninguna falta, es que todavía no tenés registradas. ¡Seguí así!",
            "Si faltás por un motivo (salud, viaje, trámite), avisale a tu profesor/a: puede marcarla como justificada.",
          ],
        },
        {
          type: "callout",
          tone: "warning",
          title: "Un aviso para cuidarte",
          text: "Si llegás a **4 faltas seguidas** o a **5 faltas en un mismo mes** en un curso, te llega un aviso y tu profesor/a también. Las justificadas cuentan igual para este aviso. No es una sanción: es para que hablen y puedas ponerte al día.",
        },
      ],
    },
    {
      id: "notas",
      title: "Tus notas",
      icon: "award",
      intro: "Tus notas están en tu curso, en **Tus notas**. Se ordenan por mes, como en la planilla del instituto.",
      blocks: [
        {
          type: "legend",
          items: [
            { chip: "8,5", tone: "emerald", text: "Nota aprobada (7 o más)." },
            { chip: "5", tone: "red", text: "Nota menor a 7." },
            { chip: "7", tone: "orange", text: "Recuperatorio: la nota nueva reemplaza a la anterior." },
            { chip: "-", tone: "slate", text: "Todavía no hay nota cargada." },
          ],
        },
        {
          type: "table",
          head: ["Período", "Mes", "Qué se evalúa"],
          widths: [26, 24, 50],
          rows: [
            ["Módulo 1", "Abril", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Módulo 2", "Mayo", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Módulo 3", "Junio", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Parcial", "Julio", "Escrita y Oral"],
            ["Módulo 4", "Agosto", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Módulo 5", "Septiembre", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Módulo 6", "Octubre", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Módulo 7", "Noviembre", "Escrita, Oral, Audición y Trabajo práctico"],
            ["Final", "Diciembre", "Escrita y Oral"],
          ],
        },
        {
          type: "list",
          items: [
            "Las notas van de **1 a 10**, con un decimal y coma (por ejemplo, 8,5). Un **0** significa que no asististe o entregaste en blanco.",
            "Se aprueba con **7 o más**.",
            "Además hay **notas especiales**: dos conferencias y dos lecturas por año.",
            "Solo vos, tu profesor/a y la administración pueden ver tus notas. Ningún compañero/a las ve.",
          ],
        },
      ],
    },
    {
      id: "avisos",
      title: "Los avisos (la campanita)",
      icon: "bell",
      intro: "La campanita, arriba a la derecha, junta todos tus avisos. Si tiene un numerito rojo, hay avisos nuevos. Al abrirla, se marcan como leídos.",
      blocks: [
        {
          type: "table",
          head: ["Aviso", "Cuándo llega", "Qué tenés que hacer"],
          widths: [26, 34, 40],
          rows: [
            ["**Fecha de examen o trabajo**", "El día anterior.", "Prepararte. Dice el tipo de evaluación y la fecha."],
            ["**Muchas faltas**", "Al llegar a 4 faltas seguidas o a 5 en el mes. Se borra solo a los pocos días.", "Hablar con tu profesor/a."],
            ["**Cuota mensual**", "Los días 1 y 7 de cada mes, de marzo a diciembre. Se borra el día 10.", "Abonarla en el instituto. Si ya la abonaste, ignorá el aviso."],
            ["**Derecho de examen final**", "El día 1 de septiembre, octubre, noviembre y diciembre.", "Ir abonándolo en el instituto: se paga aparte de la cuota."],
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "En la plataforma no se paga",
          text: "Los avisos de cuota y de derecho de examen son solo recordatorios. Los pagos se hacen en el instituto: acá no se cobra ni se registra nada.",
        },
      ],
    },
    {
      id: "perfil",
      title: "Tu perfil y tu contraseña",
      icon: "user",
      intro: "En **Mi perfil** podés mantener tus datos al día y cambiar tu contraseña cuando quieras.",
      blocks: [
        {
          type: "steps",
          items: [
            { title: "Tocá tu nombre", text: "Está abajo a la izquierda, en el menú." },
            {
              title: "Elegí qué querés cambiar",
              text: "Tu **nombre y apellido**, tu **email** de acceso o tu **contraseña**.",
            },
            {
              title: "Guardá",
              text: "Para cambiar el email o la contraseña te pedimos tu contraseña actual, así nadie más puede hacerlo desde tu sesión. Al cambiar la contraseña se cierra tu sesión en todos los dispositivos y tenés que ingresar de nuevo con la nueva.",
            },
          ],
        },
        {
          type: "callout",
          tone: "info",
          title: "El nombre de tu cuenta y el de las listas del instituto",
          text: "Podés corregir el nombre de tu cuenta, pero el nombre con el que figurás en las listas del instituto lo maneja el instituto. En **Mi perfil** vas a ver cómo figurás. Si tiene un error, avisale a tu profesor/a o a la administración.",
        },
        {
          type: "callout",
          tone: "tip",
          title: "Una buena contraseña",
          text: "Usá al menos 8 caracteres y una que no uses en otros sitios. Si la cambiás, acordate de usar la nueva la próxima vez que ingreses.",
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
              q: "No veo mi curso ni mis notas.",
              a: "Tu cuenta todavía no está conectada con tu lugar en la lista del grupo. Avisale a tu profesor/a o a la administración. Ayuda que tu nombre y apellido estén escritos igual que en el instituto.",
            },
            {
              q: "Un nivel aparece con candado.",
              a: "Es normal: solo abrís el contenido completo de los cursos en los que estás inscripto/a. Si creés que es un error, hablá con tu profesor/a.",
            },
            {
              q: "Una falta o una nota me parece mal.",
              a: "Hablá con tu profesor/a. Es quien carga esos datos y puede corregirlos.",
            },
            {
              q: "Escribí mal mi nombre al registrarme.",
              a: "Corregilo vos en **Mi perfil** (tocá tu nombre, abajo a la izquierda). Si el error está en las listas del instituto, por ejemplo en tu curso, avisale a tu profesor/a o a la administración.",
            },
            {
              q: "Me olvidé la contraseña.",
              a: "En la pantalla de ingreso tocá **¿Olvidaste tu contraseña?** y seguí los pasos que te llegan por email. Si todavía la recordás y solo querés cambiarla, hacelo en **Mi perfil**.",
            },
            {
              q: "¿Puedo pagar la cuota desde acá?",
              a: "No. La plataforma solo te recuerda las fechas. El pago se hace en el instituto.",
            },
            {
              q: "¿Quién ve mis datos?",
              a: "Tu asistencia y tus notas las ven únicamente vos, tu profesor/a y la administración. Encontrás todos los detalles en la **Política de privacidad**, al pie de la página.",
            },
            {
              q: "¿Funciona en el celular?",
              a: "Sí. Abrí el menú con el botón de las tres rayitas, arriba a la izquierda.",
            },
            {
              q: "¿Cómo salgo de mi cuenta?",
              a: "Con el botón **Cerrar sesión**, abajo a la izquierda, debajo de tu nombre.",
            },
          ],
        },
        {
          type: "callout",
          tone: "tip",
          text: "Si algo no está en esta guía, consultalo en el instituto o con tu profesor/a. Los datos de contacto están al pie de la página.",
        },
      ],
    },
  ],
};
