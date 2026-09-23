# Relevamiento: lo que tiene que decidir el instituto

Lista de las decisiones que no puedo tomar yo, porque son del instituto y no del
sistema. Están ordenadas por urgencia real: el **Bloque A** frena el desarrollo,
el resto se puede responder más adelante sin trabar nada.

Cada pregunta lleva abajo, en cursiva, **por qué la hago y qué cambia en el
sistema según la respuesta**. Esa parte es para quien desarrolla; si el
cuestionario se manda tal cual, esas notas se pueden borrar. Al final hay una
[versión corta lista para mandar](#anexo-2--versión-corta-para-mandar) con las
cinco preguntas urgentes y nada más.

**Cómo usarlo:** mandar primero el Anexo 2 (cinco preguntas, se responden en diez
minutos). El resto, en una reunión con la dirección. Un cuestionario de treinta
preguntas mandado de golpe suele terminar sin respuesta.

---

## Bloque A — Las cinco que frenan el desarrollo

### A1. ¿Quién puede crear una cuenta de alumno?

- [ ] Cualquiera que entre a la página y complete el formulario *(como está hoy)*
- [ ] Solo quien reciba una invitación o un código del instituto
- [ ] Cualquiera, pero la cuenta no sirve hasta que administración la habilita

> *Por qué:* hoy el registro de alumnos es abierto y no pide ningún código. Es la
> pregunta que más código mueve, porque de ella depende A2.

### A2. Un alumno que se registró pero todavía no figura en ninguna lista, ¿qué tiene que ver?

- [ ] Todo el material, de todos los niveles *(como está hoy)*
- [ ] Nada: una pantalla que le diga "esperá a que administración te agregue a tu grupo"
- [ ] Solo una muestra o un nivel introductorio

> *Por qué — esto es lo más importante del cuestionario:* hoy, si un alumno no
> está inscripto en ningún grupo, el sistema le muestra **el contenido completo
> de todos los niveles** (`src/lib/access.ts`: sin inscripciones devuelve "todos
> los niveles permitidos"). Está hecho a propósito, para que durante la
> transición nadie se quede sin acceso mientras se cargan las listas. Pero en
> cuanto el instituto cargue las listas reales, eso pasa a ser un agujero:
> cualquier persona se registra y ve todo el material del instituto. Hay que
> cerrarlo antes de salir en serio, y no puedo elegir yo con qué criterio.

### A3. El material de clase (PDF, audios, archivos), ¿puede ser público?

- [ ] Sí, está bien que se pueda compartir el enlace *(como está hoy)*
- [ ] No: solo tiene que abrirlo quien esté logueado y tenga ese nivel asignado

> *Por qué:* hoy cada archivo que se sube queda en una dirección fija de internet
> (`getPublicUrl`, en `src/lib/actions/content.ts`). Cualquiera con ese enlace lo
> abre **sin estar logueado**. Es cómodo para compartir y es rapidísimo, pero
> también quiere decir que un enlace reenviado por WhatsApp se ve desde afuera
> del instituto. Si la respuesta es la segunda, hay que pasar a enlaces firmados
> que vencen solos. Es trabajo, y prefiero hacerlo **antes** de que estén
> subidos trescientos archivos, no después.

### A4. ¿Quiénes son las cuentas de administración reales?

Nombre completo y correo de cada una:

| | Nombre y apellido | Correo |
|---|---|---|
| 1 | Ana Fiocchetto | prof.anafiocchetto.iec@gmail.com |
| 2 | | |
| 3 | | |

> *Por qué:* Ana queda como cuenta de **profesora con permisos de
> administración** (da clase). Las otras dos son administración pura, sin grupos.
> Hasta no tener estos datos no puedo crear las cuentas reales ni borrar las de
> prueba.

### A5. ¿Quién revisa y aprueba la política de privacidad?

- ¿Alguien del instituto la lee y la da por buena? ¿Quién? \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Para alumnos menores de edad, ¿hace falta consentimiento de un adulto responsable? ¿Por escrito?
- ¿Se pueden publicar razón social y domicilio del instituto en esa página?

> *Por qué:* hay una política de privacidad escrita por mí en `/privacidad`, y
> dice que el instituto acepta menores de edad. **Yo no soy abogado y eso no es
> un trámite:** hay datos de menores de por medio. Alguien del instituto tiene
> que leerla y hacerla suya, o mandarla a revisar.

---

## Bloque B — Datos para cargar el ciclo lectivo

Nada de esto frena el desarrollo, pero sin esto el sistema no se puede usar el
primer día de clases.

**B1.** Fechas de inicio y fin de clases del ciclo.
*Tengo el PDF "Cronogramas anuales" con las fechas de 2026. ¿Sirve como modelo o cambian?*

**B2.** Feriados y receso invernal.

> *Por qué:* los días sin clases no cuentan para las faltas ni para el aviso al
> profesor de "hace dos semanas que no cargás asistencia". Sin cargarlos, el
> sistema cuenta faltas en días en que no hubo clase.

**B3.** Lista definitiva de niveles, con el orden en que tienen que aparecer.
*(Beginner, Intensive A/B, 1st a 6th Year, Conversation, Italiano, Portugués — confirmar los nombres exactos.)*

> *Por qué:* el nombre del nivel es único en la base. Cambiarlo después se puede,
> pero es a mano y hay que revisar que no rompa nada. Mejor una sola vez y bien.

**B4.** Lista de grupos: nombre, nivel, días, horario, aula y profesor de cada uno.

**B5.** ¿Cuántos alumnos activos hay, aproximadamente?

> *Por qué:* probé el sistema con 200 alumnos entrando al mismo tiempo y aguantó
> sin un solo error. Quiero confirmar que el número real está por debajo de eso.

**B6.** ¿Qué datos del alumno hay que guardar?
Hoy el sistema guarda **solo nombre y apellido**. ¿Hace falta algo más?

- [ ] DNI
- [ ] Teléfono
- [ ] Fecha de nacimiento
- [ ] Contacto de un adulto responsable
- [ ] Otro: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

> *Por qué:* cada dato extra es un campo nuevo, una pantalla de edición, un
> renglón más en la política de privacidad y una responsabilidad más si algún día
> hay un problema de seguridad. Guardar el DNI de un menor no es gratis en
> términos legales. Conviene guardar lo mínimo que el instituto realmente use.

**B7.** ¿Quién carga las listas la primera vez? ¿Administración todo, o cada profesor lo suyo?

**B8.** ¿Me pueden pasar la planilla de Excel que usan hoy?

> *Por qué:* el sistema deja pegar "Apellido, Nombre" directo desde una planilla.
> Con el Excel a mano, cargar el instituto entero es cuestión de un rato en lugar
> de tipear alumno por alumno.

---

## Bloque C — Textos, avisos y contacto

**C1.** Datos de contacto para el pie de página: dirección, teléfono o WhatsApp, correo, horario de atención.
*Los que no quieran publicar se dejan vacíos y no se muestran. Hoy el pie de página está vacío porque no hay nada cargado.*

**C2.** Texto del aviso de cuota. Hay uno por defecto. ¿Lo cambian? ¿Menciona importe, o solo la fecha de vencimiento?

**C3.** Texto del aviso de derecho de examen.

**C4.** ¿Confirman las reglas de faltas tal como quedaron?
*4 clases seguidas o 5 faltas en el mes, por curso; las justificadas cuentan
igual; el aviso va al alumno y al profesor, dura 3 días, una vez por mes, hasta 3
veces por año, y se reinicia si el alumno vuelve a asistir.*

**C5.** El aviso de faltas, ¿tiene que llegarle también a administración?

**C6.** En el caso de alumnos menores, ¿tiene que llegarle a un adulto responsable?

> *Por qué:* hoy **no existe** una cuenta de padre o madre en el sistema. Si la
> respuesta es sí, no es un ajuste: es una función nueva (cuentas vinculadas,
> permisos, avisos). Prefiero saberlo ahora y no descubrirlo en marzo.

---

## Bloque D — Dominio, correo y quién paga

**D1. ¿El instituto ya tiene un dominio propio?** (algo del estilo `iecinstituto.com.ar`)

- [ ] Sí → ¿dónde está registrado y quién lo administra? \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- [ ] No

**D2.** Si no tiene, ¿quieren uno? Cuesta alrededor de USD 12 al año.

> *Por qué:* es lo que hace que el sistema viva en una dirección del instituto y
> no en una dirección terminada en `vercel.app`. Y hace falta para D3.

**D3. ¿Desde qué dirección de correo salen los avisos del sistema?**

> *Por qué — esto hoy está roto y conviene decirlo claro:* los correos salen de
> una dirección de prueba del proveedor, y lo más probable es que **solo me
> lleguen a mí**. En la práctica significa que **un alumno que se olvida la
> contraseña hoy no la puede recuperar solo**: alguien tiene que resolvérselo a
> mano. Se arregla verificando un dominio propio. Sin dominio, no se arregla.

**D4.** ¿Quién paga la infraestructura y a nombre de quién va la cuenta?

> *El plan que propongo son unos USD 60 al año; el detalle está al final de este
> documento. La cuenta y el medio de pago tienen que ser del instituto o míos, y
> conviene decidirlo antes de contratar, no después.*

**D5.** ¿Hay alguien en el instituto, además de mí, que pueda aprender a sacar una copia de seguridad?

> *Por qué:* hoy, si yo no estoy disponible, **nadie en el instituto puede
> restaurar nada**. Los scripts ya están hechos y probados de punta a punta; lo
> que falta es que una segunda persona sepa correrlos. Es media tarde de
> entrenamiento y saca de encima un riesgo real.

---

## Bloque E — Cosas que no están y habría que decidir si van

No están dentro de lo acordado. La pregunta acá no es "cuándo", es si alguna
interesa como para planificarla.

- [ ] **E1.** Copiar los grupos del año anterior al nuevo, para no rearmarlos a mano cada marzo
- [ ] **E2.** Que el alumno vea su estado de pago *(hoy son solo recordatorios; la plataforma no cobra)*
- [ ] **E3.** Boletín en PDF para imprimir o mandar
- [ ] **E4.** Ejercicios generados automáticamente
- [ ] **E5.** Clases virtuales o videollamadas dentro de la plataforma
- [ ] **E6.** Otra cosa que estén necesitando: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

## Anexo 1 — Para hablar en persona, no en el formulario

Tres cosas que no van en un cuestionario, pero que conviene conversar con la
dirección antes de que el sistema esté cargado con datos reales.

**1. De quién es el sistema.**
Sos empleado del instituto y construiste esto por tu cuenta, con tus horas. Eso
no es lo mismo que un proveedor externo que entrega un producto, y tampoco es un
proyecto personal sin relación con el trabajo. Antes de hablar de entrega,
licencia o de reusar las partes genéricas en otro lado, conviene que quede claro
**y por escrito** de quién es el código. No es un planteo hostil: es evitar una
discusión incómoda dentro de dos años, cuando el instituto ya dependa del
sistema. Idealmente con asesoramiento legal, no por acuerdo de palabra.

**2. Hoy el instituto depende de una sola persona.**
Si te vas, te enfermás o te tomás vacaciones, no hay nadie que pueda arreglar un
error ni restaurar un respaldo. Conviene plantearlo como lo que es: o se
formaliza tu rol de mantenimiento, o se entrena a alguien (D5), o las dos cosas.

**3. Cuánto tiempo tuyo implica esto.**
El instituto pasa de planillas de Excel, que no costaban plata ni exigían nada a
nadie, a un sistema que alguien mantiene. Ese alguien sos vos. Que quede dicho
cuánto trabajo es y cómo se reconoce, antes de que se vuelva una obligación
tácita.

---

## Anexo 2 — Versión corta para mandar

Estas cinco son las que frenan el trabajo. Se responden en diez minutos y se
pueden mandar tal cual están.

> Hola. Antes de cargar los datos reales en la plataforma necesito que me
> confirmen cinco cosas. Son decisiones del instituto, no técnicas, y de eso
> depende cómo termino de configurarla.
>
> **1.** ¿Cualquiera puede crearse una cuenta de alumno desde la página, o solo
> quien reciba una invitación del instituto?
>
> **2.** Un alumno que se registró pero todavía no está en ninguna lista, ¿qué
> tiene que ver? Hoy ve todo el material de todos los niveles. ¿Lo dejamos así, o
> no tiene que ver nada hasta que lo agreguemos a su grupo?
>
> **3.** Los archivos de clase (PDF, audios) hoy se pueden abrir con el enlace
> sin estar logueado. ¿Está bien así, o tienen que ser privados?
>
> **4.** ¿Quiénes son las dos personas de administración que van a tener acceso
> completo, además de Ana? Necesito nombre y correo.
>
> **5.** ¿El instituto tiene un dominio propio (tipo iecinstituto.com.ar)? Lo
> pregunto porque hoy los correos de "olvidé mi contraseña" no les llegan a los
> alumnos, y se arregla con eso.

---

## El plan de infraestructura: unos USD 60 al año

Va acá para que esté en el mismo documento que la pregunta D4.

| Concepto | Por año |
|---|---|
| Servidor propio (2 núcleos, 4 GB de memoria, 40 GB de disco) | ~USD 56 |
| Dominio | ~USD 12, o **USD 0 si el instituto ya tiene** |
| Envío de correos | USD 0 (plan gratuito, alcanza de sobra) |
| Aviso automático si el sitio se cae | USD 0 |
| Copias de seguridad | USD 0 (scripts propios, ya hechos y probados) |
| **Total** | **~USD 68 al año** |

Son unos cinco dólares por mes para todo el instituto. Dejarlo donde está hoy,
pero cumpliendo las condiciones de uso comercial de los proveedores actuales,
cuesta alrededor de USD 540 al año.

En ese servidor corre todo junto: el sistema, la base de datos, los archivos de
clase (40 GB contra 1 GB del plan gratuito actual), el certificado de seguridad
que se renueva solo, la copia de seguridad diaria y las actualizaciones de
seguridad automáticas.

**Cuándo hacerlo: ahora, antes de cargar los datos reales.** Mudar un sistema
vacío no tiene riesgo ninguno: si algo sale mal se borra el servidor y se empieza
de nuevo. Mudar uno con 200 alumnos y un trimestre de asistencia cargada, sí lo
tiene. Y hasta que no se haga, lo que está publicado corre en un plan cuyos
términos dicen "uso personal, no comercial".

La mudanza **no depende de ninguna respuesta de este documento**: es el mismo
sistema en otra máquina. Lo único que hace falta para arrancar es la respuesta a
D1 (si ya tienen dominio) y que la cuenta del servidor quede creada, porque el
medio de pago no lo puedo poner yo por mi cuenta.
