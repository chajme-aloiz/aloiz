// Časté otázky – es (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Qué es Aloiz y qué sabe hacer",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "¿Qué es Aloiz?",
    "a": [
     "Aloiz es un ayudante para la vida escolar y familiar. Le mandas la foto de una nota, una captura de pantalla, un correo del colegio, un mensaje o un audio y él saca qué pasa y cuándo, quién tiene que ir adónde y qué hay que hacer. Lo apunta todo en un calendario y una lista de tareas para toda la familia."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "¿Para quién es?",
    "a": [
     "Para madres y padres de niños en la guardería y en el colegio, y para todos los que ayudan: pareja, abuela, abuelo o canguro. También se apaña con la custodia compartida."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "¿Qué tipo de elementos crea Aloiz?",
    "a": [
     "Solo dos tipos, para que sea sencillo:",
     "- **Evento** = qué pasa, quién tiene que estar dónde y cuándo (natación, función escolar, reunión). Sin hora dura todo el día, y puede durar varios días.",
     "- **Tarea** = qué hay que hacer (firmar, pagar, llevar, comprar, acompañar). Tiene un día concreto («El día»), un plazo («Como tarde el») o no tiene fecha.",
     "Ejemplo: «el lunes a las 5 llevar a Kuba a natación» = el evento Natación de Kuba + la tarea Llevar para ti."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "¿Qué más sabe hacer?",
    "a": [
     "- Encuentra un pago en una invitación y prepara un **código QR** para la app del banco (Chequia y Eslovaquia).",
     "- Reconoce la **recogida de un paquete** y guarda la empresa de transporte, el número de envío y el código.",
     "- Vigila **duplicados, cambios, cancelaciones y choques** (dos cosas a la vez).",
     "- **Niño enfermo**: con un toque apunta la enfermedad, prepara un justificante para copiar y anula las comidas en el comedor conectado.",
     "- **Vacaciones escolares y festivos** según el distrito de tu hijo (Chequia y Eslovaquia).",
     "- **Pregunta a Aloiz**: «¿Cuándo tiene Ema natación otra vez?», «¿Qué tengo que pagar esta semana?» (también por voz o por WhatsApp).",
     "- Funciona **incluso sin cobertura** (muestra el último estado y envía los cambios después).",
     "- Habla 15 idiomas."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "¿Tengo que instalar algo?",
    "a": [
     "No. Aloiz funciona en el navegador en aloiz.vercel.app. En el móvil lo añades a la pantalla de inicio (en Safari Compartir > Añadir a pantalla de inicio, en Chrome menú > Añadir a pantalla de inicio) y entonces se comporta como una app. Para Android pronto estará también en Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "¿Funciona en iPhone y Android? ¿Y en el ordenador?",
    "a": [
     "Sí, en cualquier dispositivo con un navegador moderno. En iPhone, los avisos solo funcionan si abres Aloiz desde el icono de la pantalla de inicio."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Añadir elementos",
  "items": [
   {
    "id": "pridani",
    "q": "¿Cómo añado un elemento?",
    "a": [
     "Toca **Añadir** y elige:",
     "- **Hacer foto** – una nota, un tablón, un cuaderno (hasta 3 fotos a la vez),",
     "- **Subir** – una imagen, una captura, un PDF o un Word (.docx),",
     "- **Texto propio** – pegas un mensaje copiado,",
     "- **Audio** – tocas el micrófono y lo dices («Kuba tiene dentista el miércoles a las diez»),",
     "- **Escribir a mano** – rellenas tú el formulario, sin IA.",
     "Basta una frase: «la abuela cumple años el 14 de marzo», «Ema tiene fiebre y está en casa hasta el viernes», «mi DNI vale hasta mayo», «a Kuba le gustaría un Lego», «Ema ha recibido 5 euros» o «ya he entregado la solicitud». Después te muestro arriba **en qué módulo** lo he guardado y lo abres con un toque."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "¿Qué es el campo «Más contexto»?",
    "a": [
     "Una nota opcional para Aloiz, p. ej. «Solo es para Ema» o «Ya hemos pagado». Tiene prioridad sobre lo que diga el mensaje."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "¿Tengo que aprobar cada elemento?",
    "a": [
     "No. Lo que Aloiz lee lo guarda al momento y lo marca con un **punto de «sin revisar»**. Echas un vistazo a ver si está bien, y el punto desaparece cuando confirmas o editas el elemento. Todo lo que está sin revisar lo encuentras en la pantalla **Por revisar**. La excepción son los mensajes de los sistemas escolares: esos Aloiz te los muestra primero para que los apruebes."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "¿Cómo sabe Aloiz para quién es?",
    "a": [
     "Por los nombres, apodos, clase y colegio que pones en los miembros de la familia. Si no lo sabe, te asigna el elemento a ti («Yo») y puedes moverlo."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "¿Puedo compartir una foto directamente desde la galería o desde Messenger?",
    "a": [
     "Sí. En la galería u otra app toca **Compartir > Aloiz**, añade contexto si quieres y envía. Aloiz lo lee en segundo plano y te dice cuántos elementos ha añadido. (En Android, si Aloiz está añadido a la pantalla de inicio o instalado desde Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "¿Puedo enviar un mensaje por correo o por WhatsApp?",
    "a": [
     "Sí, mira la parte sobre conectar el comedor, el correo, WhatsApp y el calendario."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "¿Qué longitud de mensaje puede leer Aloiz?",
    "a": [
     "Como mucho 3 fotos a la vez, un PDF de hasta 5 páginas y 3 MB, o un texto de hasta 8000 caracteres. Para cosas más largas, envía solo la parte con las fechas."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "¿Qué significa «X días antes» en un mensaje?",
    "a": [
     "Si el colegio escribe por ejemplo «entregad las inscripciones 3 días antes», Aloiz pone a la tarea una fecha 3 días antes del evento."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "¿Reconoce Aloiz los eventos que se repiten?",
    "a": [
     "Sí: cada día, semana, 2 semanas, mes (por ejemplo cada primer martes o último viernes) y año. La repetición también se puede configurar a mano, incluido «Repetir hasta»."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Editar, borrar, marcar como hecho",
  "items": [
   {
    "id": "uprava",
    "q": "¿Cómo edito un elemento?",
    "a": [
     "Toca en cualquier parte de la fila del elemento. Se abre la edición, donde cambias el título, el tipo, para quién, la fecha, la hora, el lugar, la repetición, el recordatorio y la nota. Luego **Guardar**."
    ]
   },
   {
    "id": "mazani",
    "q": "¿Cómo borro un elemento?",
    "a": [
     "Dos formas:",
     "- **Desliza la fila hacia un lado** (izquierda o derecha) y confirma el borrado.",
     "- O abre el elemento y abajo toca **Eliminar elemento**.",
     "Justo después de borrar puedes tocar **Deshacer**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "He borrado algo por error. ¿Se puede recuperar?",
    "a": [
     "Sí. Los elementos borrados se quedan 30 días en la **Papelera** (menú ≡ > Papelera). Toca **Restaurar**. Pasados 30 días desaparecen solos."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "¿Cómo borro solo una fecha de un evento que se repite?",
    "a": [
     "Al borrar un evento que se repite, Aloiz pregunta si borrar solo ese día o todo el evento repetido."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "¿Cómo marco una tarea como hecha?",
    "a": [
     "Toca el círculo junto a la tarea. La tarea pasa a **Hecho** (con la opción de Deshacer). En la edición de la tarea también está el interruptor **Hecho**. En una tarea que se repite solo se marca esa fecha."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "¿Dónde encuentro las tareas hechas y cómo las recupero?",
    "a": [
     "En la pantalla **Tareas** toca abajo **Hecho** (o en la ficha del miembro de la familia). Tocando el círculo recuperas la tarea. Con el botón **Borrar hechos** las eliminas."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "¿Dónde veo de dónde salió un elemento?",
    "a": [
     "En la edición del elemento toca arriba a la derecha **Fuente**. Verás la foto, el correo o el texto original y todo lo que salió de él. Si Aloiz leyó algo mal, toca **Leer de nuevo**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "¿Por qué en la fuente pone «La fuente está cifrada»?",
    "a": [
     "Los mensajes y fotos originales están cifrados con una clave que solo está en el dispositivo desde el que los subiste (mira la parte de datos y privacidad). Por eso no los puedes abrir en otro móvil o navegador. Los elementos en sí (eventos y tareas) los ves en todas partes."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "¿Cómo borro a un miembro de la familia?",
    "a": [
     "Ajustes > Familia > toca al miembro > eliminar. También se borran sus elementos. Si alguien está dos veces en la familia, usa **Unir con…** y los elementos pasan a uno solo."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listas y pantallas",
  "items": [
   {
    "id": "seznamy",
    "q": "¿Qué listas y vistas tiene Aloiz?",
    "a": [
     "- **Hoy** – qué hay hoy, la tarjeta **Para mañana**, las tareas con plazo cercano (3 días o menos) y debajo, día a día, **Próximos días**. Al bajar se cargan más semanas.",
     "- **Calendario** – vista del mes. Tocando un día ves lo que hay y puedes añadirle un elemento.",
     "- **Tareas** – todas las tareas pendientes: de un día concreto, con plazo («Con plazo») y **Sin fecha**. Arriba eliges al miembro de la familia.",
     "- **Compras** – lista de la compra, la encuentras en la barra inferior o deslizando la barra hacia arriba. Las tareas tipo «Comprar bañador» se juntan aquí solas, y otras cosas las añades a mano.",
     "- **Para mañana / Por completar** – lo que hay que meter en la mochila o preparar para mañana. Vas marcando lo que está listo.",
     "- **Hecho** – tareas terminadas.",
     "- **Por revisar** – elementos con punto que aún no has revisado.",
     "- **Ficha del miembro de la familia** – lo que le espera esta semana y las 3 siguientes, y sus tareas. El resumen se puede copiar y mandar al otro progenitor.",
     "- **Comidas** – quién tiene comida pedida qué día (si conectas un comedor).",
     "- **Archivo** – todas las fotos, archivos y correos que Aloiz ha leído, por meses.",
     "- **Papelera** – elementos borrados en los últimos 30 días.",
     "- **Buscar** – la lupa de abajo: busca en los elementos y en los mensajes subidos."
    ]
   },
   {
    "id": "kronika",
    "q": "¿Qué es el Diario?",
    "a": [
     "Un diario familiar o personal, día a día. Guarda una foto y unas palabras de cada día para volver a ellas más adelante. Lo encuentras en la barra inferior o deslizando la barra hacia arriba.",
     "Tu diario personal solo lo ves tú; el familiar lo ven las personas que elijas. Puedes importar entradas de la app Day One y volver a descargar todo el Diario.",
     "Desde el plan Familia tienes un diario personal y uno familiar, con una foto por entrada. En el plan Familia+ tienes todos los diarios que quieras y hasta 5 fotos por entrada."
    ]
   },
   {
    "id": "vydaje",
    "q": "¿Qué pueden hacer Gastos, Tickets y Suscripciones?",
    "a": [
     "En la pantalla Hoy, toca otra vez **Hoy** abajo y en el cajón abre **Gastos**. En un solo lugar ves cuánto entró en la familia, cuánto salió y en qué. Subes el extracto del banco en CSV o PDF; no se conecta nada con tu banco.",
     "- **Tickets**: haz una foto del ticket o reenvíalo, y Aloiz lo lee (1 Lojzík), lo guarda y te avisa antes de que termine la garantía.",
     "- **Suscripciones**: cuánto pagas, cuándo toca el próximo pago y cuándo cancelar. Aquí van también las facturas de energía.",
     "**Tickets** está en todos los planes de pago; **Gastos** y **Suscripciones**, desde el plan Familia."
    ]
   },
   {
    "id": "auto",
    "q": "¿Qué hace el módulo Coche?",
    "a": [
     "Recuerda el taller, la inspección técnica, el aceite y los neumáticos, vigila las fechas y calcula cuánto te cuesta el coche. Basta con hacer una foto de la factura del taller o del informe de la inspección, o apuntarlo todo a mano. Lo encuentras en la barra inferior o deslizando la barra hacia arriba. Está incluido desde el plan Familia.",
     "En **Consumo** apuntas un repostaje o una carga, o envías el recibo de la gasolinera. Con dos llenados completos y los kilómetros calculo el consumo y el coste del combustible por 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "¿Cómo añado el horario escolar de los niños a Aloiz?",
    "a": [
     "En la pantalla Hoy, toca otra vez **Hoy** abajo y en el cajón abre **Horario escolar** y elige un niño. Descargo el horario de Bakaláři, EduPage o Škola OnLine si están conectados (sin gastar Lojzíks, con sustituciones y clases canceladas), lo leo de una foto o PDF (1 Lojzík) o lo introduces a mano.",
     "Verás cuándo entra y sale cada uno y qué tiene ahora. Anota qué hay que llevar a cada asignatura y te lo recordaré la noche anterior. Si cambia la hora de entrada o salida de hoy o mañana, te aviso (solo con el horario descargado del colegio). A tu hijo se lo envías como imagen.",
     "También puedes añadir un examen o deberes con **+**: pon una captura, una foto o un mensaje y lo apunto en el Horario escolar en su asignatura (1 Lojzík).",
     "El **Horario escolar** está incluido desde el plan Familia."
    ]
   },
   {
    "id": "navyky",
    "q": "¿Cómo funcionan los Hábitos?",
    "a": [
     "En la pantalla Hoy, toca otra vez **Hoy** abajo y en el cajón abre **Hábitos**. Con **+** añades uno nuevo: **Cumplir** (hacer ejercicio, leer), **Cantidad** (8 vasos de agua) o **Limitar** (dulces como máximo dos veces por semana). Eliges los días o cuántas veces por semana y, si quieres, la hora del aviso. En la notificación basta con tocar Hecho. Con **Evitar** controlas lo que no quieres hacer durante un tiempo, por ejemplo un mes sin comprar dulces, y solo apuntas el día que no lo consigues.",
     "Cada día solo lo marcas. En el hábito verás el porcentaje, la racha más larga y el mes día a día, y en el menú **≡** también el resumen del año. Los días de enfermedad no cuentan y las vacaciones las omites con **No contar días**. También puedes escribir «hoy hice ejercicio» en **+** o por WhatsApp y yo lo apunto (1 Lojzík). Así también creas uno nuevo, por ejemplo «hábito: hacer ejercicio tres veces por semana».",
     "También puedes llevar hábitos de los niños y añadirles en Paga un premio por semana cumplida (Paga está desde el plan Familia). En Hoy solo hay una breve mención de que ese día hay hábitos. Los **Hábitos** están en todos los planes de pago, desde Estándar."
    ]
   },
   {
    "id": "kapesne",
    "q": "¿Cómo funcionan la Paga y el Banco de Papá?",
    "a": [
     "En la pantalla Hoy, toca otra vez **Hoy** abajo y en el cajón abre **Paga** y pon cuánto recibe cada niño y cuándo. El día de paga te lo recuerdo por la mañana y solo tocas Pagar. Tú eliges dónde estará el dinero. **En mano**: el niño se lo lleva. **A la caja fuerte**: lo guardas tú y anotas para qué se lo das. **Al banco** (Banco de Papá): lo guardas tú y además pagas intereses. El interés lo decides tú: se calcula cada día según el saldo, se suma cada semana o cada mes y también genera intereses. En cada meta de ahorro te muestro cuánto falta para conseguirla.",
     "En el banco se puede bloquear dinero un tiempo con un interés más alto (Depósito a plazo). **Enseñar al niño** oculta los botones de los padres para que puedas dejarle el móvil. El dinero solo está anotado, el de verdad lo tienes tú. La **Paga** está incluida desde el plan Familia.",
     "También puedes añadir **Recompensa por tareas**. Tu peque hace la tarea, tú tocas Hecho y la recompensa se suma a la próxima paga, o la pagas al momento. Con el **Enlace para tu peque** puede ver sus ahorros, metas y tareas en su teléfono, sin cuenta. Puedes anular el enlace cuando quieras."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "¿Puedo tener en Aloiz las tarjetas de cliente de las tiendas?",
    "a": [
     "Sí. Abre **Compras** y cambia arriba a **Tarjetas de cliente**, haz una foto de la tarjeta o sube una captura de la app de la tienda y tomaré el código de barras o QR. También puedes escribir el número. En la caja abres la tarjeta y dejas que lean el código; funciona incluso sin cobertura.",
     "Puedes tener todas las tarjetas que quieras, gratis. Solo las ves tú, tu familia no. Si una tienda cambia a menudo el código en su app, la tarjeta guardada no funcionará allí."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "¿Qué puede hacer el Control de caducidad?",
    "a": [
     "En la pantalla Hoy, toca otra vez **Hoy** abajo y en el cajón abre **Control de caducidad** y anota hasta cuándo valen el DNI, el pasaporte o el carné de conducir, o cuándo toca revisión, dentista o vacuna. Sirve para niños y adultos. Te prepararé una tarea con tiempo. También puedo leer la fecha de una foto del documento (1 Lojzík); no guardo la foto ni el número del documento.",
     "Solo guardo fechas de salud con tu consentimiento, que puedes retirar cuando quieras. Una canguro o una abuela con acceso de solo lectura no ve este módulo. **Control de caducidad** está incluido desde el plan Familia.",
     "También controlo las fechas del hogar: seguro, revisión de la caldera, deshollinador e inspecciones. Cuando marques la tarea, te preguntaré por la siguiente fecha."
    ]
   },
   {
    "id": "narozeniny",
    "q": "¿Cómo añado cumpleaños y aniversarios?",
    "a": [
     "Abre **Calendario**, toca el menú ≡ y elige **Cumpleaños**. Toca un nombre para editarlo, o toca el menú ≡ en Cumpleaños y aniversarios y elige **Cumpleaños de los contactos** para cargarlos de un archivo de contactos. Te los recordaré cada año y, si indicas el año, mostraré también cuántos se cumplen. Puedes agrupar los días y elegir si un grupo lo ve la familia o solo tú. Es gratis. En cada persona puedes activar **Recordar el regalo** y unos días antes crearé una tarea; apunta ideas de regalo durante el año. Añade la fecha de nacimiento de tus hijos en los ajustes de la familia. La forma más rápida de apuntar una idea es el icono **Regalo** en la pantalla de añadir, incluso si no sabes el cumpleaños."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "¿Cómo veo solo las cosas de un hijo?",
    "a": [
     "En Hoy, en el Calendario y en Tareas, elige al miembro de la familia en el menú de arriba."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "¿Para quién puede ser una tarea?",
    "a": [
     "Para un miembro concreto, para los **Padres** (la ven todos los adultos), para los **Niños** o para **Toda la familia**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "¿Cómo oculto lo que no quiero ver?",
    "a": [
     "En «Sin fecha», «Con plazo», la tarjeta «Para mañana» y en cada mes hay un icono de ojo que oculta esa parte."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "¿Se puede compactar la vista o ponerla en oscuro?",
    "a": [
     "Sí. Ajustes > Vista: **Amplia / Compacta** y **Día / Noche**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Conectar sistemas escolares",
  "items": [
   {
    "id": "skoly",
    "q": "¿Qué sistemas escolares puedes conectar?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** y, para guarderías, **Twigsee**. Estamos preparando más (p. ej. Edookit). Por ahora son sistemas que se usan en Chequia y Eslovaquia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "¿Cómo conecto un sistema escolar?",
    "a": [
     "Menú ≡ > Ajustes > **Sistemas escolares** > Conectar. Elige el sistema, busca el colegio (en Bakaláři por ciudad) y escribe el mismo usuario y contraseña que en la app del colegio. En Twigsee son el correo y la contraseña."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "¿Qué descarga Aloiz del colegio?",
    "a": [
     "Los mensajes del colegio y los eventos del calendario escolar (en Twigsee, las publicaciones del tablón y los eventos de la guardería). No descarga las notas. Los deberes de Bakaláři y EduPage, y de EduPage también los exámenes, los muestra junto a las clases en el módulo **Horario escolar**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "¿Cada cuánto?",
    "a": [
     "Él solo varias veces al día (más o menos cada 4 horas). En cualquier momento puedes tocar **Descargar ahora**."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "¿Se guarda solo?",
    "a": [
     "No. Lo que Aloiz encuentra en el colegio te lo enseña primero para que lo apruebes. Cada elemento lo guardas, lo editas o lo borras."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "¿Está segura mi contraseña del colegio?",
    "a": [
     "En Bakaláři, Aloiz no guarda la contraseña: solo la usa para iniciar sesión y después guarda solo una clave de acceso cifrada. Cuando un sistema no permite un inicio de sesión duradero, Aloiz guarda la contraseña cifrada solo en el servidor. Al desconectar se borra todo. Detalles en la Política de privacidad."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "¿Y si cambio la contraseña del colegio?",
    "a": [
     "Aloiz te avisa con una notificación y en Ajustes > Sistemas escolares verás **Iniciar sesión de nuevo**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "¿Descargar cuesta Lojzíks?",
    "a": [
     "Una descarga cuesta como mucho un Lojzík, y solo si Aloiz encuentra algo nuevo en ella."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "¿Cómo cancelo la conexión?",
    "a": [
     "Ajustes > Sistemas escolares > **Desconectar**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Conectar comedor, correo, WhatsApp y calendario",
  "items": [
   {
    "id": "obedy",
    "q": "¿Con qué comedores funcionas?",
    "a": [
     "**Strava.cz, iCanteen y MobilKredit** (sistemas de comedores escolares en Chequia y Eslovaquia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "¿Qué puedo hacer en Comidas?",
    "a": [
     "Ves quién tiene comida qué día, el menú y el saldo de la cuenta. Puedes **pedir, anular o cambiar** comidas. Después del cierre del comedor no se puede."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "¿Cómo conecto un comedor?",
    "a": [
     "En Hoy toca **Comidas** > Vincular comedor. Elige el sistema, escribe el número o la dirección del comedor, el usuario y la contraseña, y elige de quién es la cuenta. Puede haber varios comedores."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "¿Anula Aloiz las comidas cuando el niño está enfermo?",
    "a": [
     "Sí. Al apuntar la enfermedad, marca **Anular las comidas de estos días**. Te avisa si para algún día ya ha pasado el cierre o si una comida no se puede devolver."
    ]
   },
   {
    "id": "email",
    "q": "¿Cómo le mando un correo a Aloiz?",
    "a": [
     "Reenvíalo a **aloiz@aloiz.eu** desde la dirección que tienes en Aloiz. Tus otras direcciones las añades en Ajustes > Reenvío de correos. Cada una la confirmas con un enlace que Aloiz le envía. Al momento los elementos aparecen en la app. Las cosas personales de un correo reenviado son de la persona a la que iba dirigido originalmente."
    ]
   },
   {
    "id": "whatsapp",
    "q": "¿Cómo conecto WhatsApp?",
    "a": [
     "Ajustes > **WhatsApp** > Conectar. Se abre WhatsApp con un mensaje preparado con un código, solo tienes que enviarlo (el código vale una hora). Luego le mandas a Aloiz fotos, documentos, texto y audios, o le preguntas directamente. Un mensaje reenviado y el texto que le añadas se leen juntos. Puedes desconectar en Ajustes."
    ]
   },
   {
    "id": "telegram",
    "q": "¿Cómo conecto Telegram?",
    "a": [
     "Ajustes > **WhatsApp, Messenger y Telegram** > Conectar Telegram. Se abrirá Telegram con el bot Aloiz, solo toca Iniciar (el enlace vale una hora). Después envías o reenvías a Aloiz fotos, documentos, texto y mensajes de voz, o simplemente le preguntas. Un mensaje reenviado y el texto que le añadas se leen juntos. Puedes desconectarlo en Ajustes."
    ]
   },
   {
    "id": "kalendar",
    "q": "¿Cómo meto los elementos en mi propio calendario (Google, iPhone, Outlook)?",
    "a": [
     "Ajustes > **Calendario en el móvil**. Elige lo que quieres: **Todo, solo Eventos o solo Tareas** (las tareas llevan ☐ en el título). Luego:",
     "- **iPhone y Mac**: toca iPhone y Mac y confirma Suscribirse.",
     "- **Google Calendar**: la suscripción solo se puede añadir en el navegador (mejor en el ordenador). Aloiz copia la dirección y tú la pegas en «Desde URL». Después el calendario aparece también en el móvil.",
     "Consejo: añade Eventos y Tareas por separado y pon a cada uno un color distinto.",
     "Debajo eliges qué más enviar: por ejemplo, desactivas las garantías o los cumpleaños y activas los hábitos o la enfermedad. También vale para un calendario al que ya estás suscrito."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "¿Por qué un cambio no apareció enseguida en Google Calendar?",
    "a": [
     "Google solo actualiza los calendarios suscritos cada pocas horas. En Aloiz el cambio está al momento."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "¿Puedo editar los elementos directamente en Google Calendar?",
    "a": [
     "Todavía no, el calendario es de solo lectura. Haz los cambios en Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "¿Puedo descargar el calendario como archivo?",
    "a": [
     "Sí: Ajustes > Mis datos > Descargar calendario (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Familia y compartir",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "¿Cómo añado miembros de la familia?",
    "a": [
     "Menú ≡ > **Familia** > Añadir. Elige color, Adulto o Niño, nombre, apodos (cómo llaman al niño en el colegio) y, para los niños, clase y colegio. Cuanto más rellenes, con más precisión sabrá Aloiz qué es de quién."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "¿Cómo invito a mi pareja?",
    "a": [
     "Ajustes > Compartir familia > **Invitar a la familia** > A tu pareja u otro padre o madre. Mándale el enlace o el código QR. El enlace vale 7 días y solo se puede usar una vez. Tu pareja ve y edita todo y puede invitar a más personas."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "¿Puedo invitar a la abuela o a la canguro solo para ver?",
    "a": [
     "Sí, elige **A la canguro, la abuela o el abuelo**. Tiene acceso **solo de lectura** y ve solo a los niños que elijas."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "¿Cómo funciona la custodia compartida?",
    "a": [
     "Invita **al otro progenitor de otro hogar** y elige a los hijos en común. Veréis y editaréis solo los elementos de esos hijos; lo demás lo tiene cada uno por separado. Se puede dejar de compartir en cualquier momento, y los dos os quedáis con una copia de lo que ya estaba apuntado."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "¿Tiene que tener cuenta cada miembro de la familia?",
    "a": [
     "No. Los niños están en Aloiz como miembros de la familia sin cuenta. Solo necesita cuenta quien invites."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "¿Cómo mando un evento a padres que no tienen Aloiz?",
    "a": [
     "Abre el evento > **Compartir con enlace**. Quien tenga el enlace ve el título, la fecha, el lugar, la nota y qué llevar, pero no los nombres de los niños. Puede añadir el evento a su calendario. El enlace se puede anular."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "¿Cómo salgo de la familia o quito a alguien?",
    "a": [
     "Ajustes > Compartir familia > Salir de la familia, o en un miembro **Quitar de la familia**. Lo que haya añadido se queda."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Avisos y recordatorios",
  "items": [
   {
    "id": "upozorneni",
    "q": "¿Qué avisos me manda Aloiz?",
    "a": [
     "- **Por la mañana** (7:00): qué hay hoy en el programa.",
     "- **Por la tarde-noche** (19:00): qué te espera mañana y qué preparar.",
     "- **El día antes de un evento** (18:00): qué falta por hacer para él.",
     "- **El domingo** (18:00): resumen de toda la semana.",
     "- **Recordatorios** de cada elemento. Puedes posponerlos y marcar una tarea como hecha al momento.",
     "- **Elementos nuevos** del correo, WhatsApp y el colegio.",
     "Cada uno se puede activar o desactivar en Ajustes > Avisos."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "¿Cómo activo los avisos?",
    "a": [
     "Ajustes > Avisos > **Activar avisos** y permítelos en el navegador. Actívalo en cada dispositivo donde los quieras. Con **Enviar prueba** compruebas que llegan."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "No me llegan los avisos. ¿Qué hago?",
    "a": [
     "En Ajustes > Avisos toca **¿No ha aparecido nada?** Aloiz te muestra los pasos exactos para tu móvil u ordenador. En iPhone, Aloiz tiene que estar abierto desde el icono de la pantalla de inicio."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "¿Cómo pongo un recordatorio para algo concreto?",
    "a": [
     "En la edición del elemento elige **Recordatorio**: a la hora de inicio, X minutos/horas antes, la tarde anterior, una semana antes, solo en el resumen de la mañana, o personalizado.",
     "El recordatorio individual de un elemento solo se envía a la cuenta que lo configuró; los resúmenes de la mañana y de la tarde siguen según los ajustes de cada miembro de la familia."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Pregunta a Aloiz y búsqueda",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "¿Qué le puedo preguntar a Aloiz?",
    "a": [
     "Cualquier cosa del calendario y las tareas: «¿Cuándo tiene Ema natación otra vez?», «¿Qué tengo que pagar esta semana?». Puedes escribir, hablar o usar WhatsApp. Cada respuesta cuesta un Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "¿Cómo encuentro un elemento o mensaje antiguo?",
    "a": [
     "Toca la lupa de abajo. Busca en los elementos próximos y pasados y en los mensajes y fotos subidos."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Datos y privacidad",
  "items": [
   {
    "id": "data",
    "q": "¿Quién ve mis datos?",
    "a": [
     "Solo tú y las personas que invites a la familia (la abuela y la canguro solo a los niños que elijas para ellas)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "¿Dónde se guardan los datos?",
    "a": [
     "En servidores de la UE (Fráncfort, servicio Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "¿Lee mis mensajes la inteligencia artificial? ¿Aprende con ellos?",
    "a": [
     "Una foto, un PDF, un texto o un correo lo lee la IA (Claude, de Anthropic) solo en el momento de leerlo, para sacar fechas y tareas. Anthropic no usa tu contenido para entrenar sus modelos."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "¿Están cifrados mis fotos y correos?",
    "a": [
     "Sí. El texto original de correos y mensajes, tus notas, fotos y PDF los guardamos solo cifrados con una clave que se crea en tu dispositivo y nunca sale de él. Nadie más puede abrirlos, ni siquiera nosotros. Los eventos y las tareas no están cifrados, para poder compartirlos con la familia, enviarlos en los avisos y al calendario.",
     "Excepción: los documentos de los módulos Tickets, Suscripciones y Coche no se cifran con la clave del dispositivo y se conservan hasta que los borres, para que tu familia también pueda abrirlos.",
     "Ojo: si borras los datos del navegador o cambias de móvil, ya no podrás abrir las fuentes antiguas. Los elementos que salieron de ellas se quedan."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "¿Cuánto tiempo guardáis las fotos y los correos?",
    "a": [
     "Solo mientras hacen falta. Una fuente se borra sola el día después de que termine el último evento que salió de ella, y en las tareas cuando están hechas. Una fuente de la que no ha quedado nada se borra a los 30 días. Además, el servicio Postmark (que recibe los correos) guarda los correos reenviados 45 días como protección contra el spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "¿Puedo descargar mis datos?",
    "a": [
     "Sí: Ajustes > **Mis datos** > Descargar todo (JSON) o el calendario (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "¿Cómo elimino mi cuenta?",
    "a": [
     "Ajustes > Cuenta > **Eliminar cuenta**. Se borra todo (familia, elementos, fotos, correos, ajustes) y no se puede deshacer.",
     "**Atención:** eliminar la cuenta no cancela la suscripción de Google Play. Si tienes un plan de pago, cancélalo primero en Google Play > Pagos y suscripciones; si no, se te seguirá cobrando."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "¿Dónde encuentro las políticas completas?",
    "a": [
     "En las páginas **Privacidad** (aloiz.eu/soukromi) y **Condiciones de uso** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Qué es gratis y qué se paga",
  "items": [
   {
    "id": "zdarma",
    "q": "¿Aloiz es gratis?",
    "a": [
     "Sí. Son gratis: calendario, tareas, listas, familia y compartir, avisos, conexión de colegios, comedores, correo, WhatsApp y calendario, y la introducción manual. Solo está limitado el uso de la inteligencia artificial (Lojzíks).",
     "Los planes de pago incluyen los módulos **Tickets y Hábitos** (todos los planes) y **Gastos, Suscripciones, Coche, Diario, Paga, Horario escolar y Control de caducidad** (desde el plan Familia).",
     "También son gratis las **Tarjetas de cliente** y los **cumpleaños y aniversarios**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "¿Por qué ahora tengo gratis todos los módulos?",
    "a": [
     "Estamos probando Aloiz, por eso **hasta el 05/01/2027** todos tienen gratis todos los módulos, también los de pago. Después se aplican los planes. Lo que guardes podrás seguir leyéndolo sin pagar. El número de Lojzíks no cambia."
    ]
   },
   {
    "id": "lojzici",
    "q": "¿Qué son los Lojzíks?",
    "a": [
     "Un Lojzík es un uso de la IA: leer una foto, un documento, un texto, un audio o un correo, o responder a una pregunta. Gratis recibes **4 Lojzíks cada mes**. Los Lojzíks mensuales que no uses caducan a final de mes. Cuántos te quedan y en qué ha trabajado la IA lo ves en Ajustes > Planes y Lojzíks."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "¿Qué no cuenta como Lojzík?",
    "a": [
     "La introducción y las ediciones manuales, una descarga del colegio en la que Aloiz no encontró nada, y reconocer si se trata de una pregunta o de algo nuevo."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "¿Qué pasa si me quedo sin Lojzíks?",
    "a": [
     "Aloiz sigue funcionando sin IA: todo lo demás va bien, solo añades las entradas nuevas a mano. Los correos reenviados se guardan en el Archivo sin leer y los mensajes del colegio esperan. Los Lojzíks nuevos llegan a principios del mes siguiente. También puedes comprar más o pasarte a un plan superior en **Ajustes > Planes y Lojzíks** (en la app Aloiz de Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "¿Cuáles son los planes de pago?",
    "a": [
     "Los planes se compran en la app Aloiz de Google Play en **Ajustes > Planes y Lojzíks**. Después el plan vale en todos los sitios donde inicies sesión con la misma cuenta, también en la web y en iPhone.",
     "- **Gratis**: 0 CZK, 4 Lojzíks al mes",
     "- **Estándar**: 49 CZK al mes o 490 CZK al año, 25 Lojzíks al mes (solo para ti)",
     "- **Familia**: 89 CZK al mes o 890 CZK al año, 50 Lojzíks al mes (para toda la familia)",
     "- **Familia+**: 199 CZK al mes o 1990 CZK al año, 500 Lojzíks al mes (para toda la familia, con protección de uso justo de máximo 20 Lojzíks al día)",
     "**Oferta de lanzamiento:** quien se suscriba antes del **30/06/2027** tiene el primer mes a un cuarto del precio: Estándar 12 CZK, Familia 22 CZK, Familia+ 50 CZK. Vale para la suscripción mensual, una vez por cada nuevo suscriptor. A partir del segundo mes pagas el precio normal.",
     "Los precios incluyen el IVA. Pago anual = 2 meses gratis. Los Lojzíks del plan se renuevan cada mes y los que no uses caducan a final de mes. En Familia+, una protección de uso justo vigila que nadie abuse de la IA: en un día la familia puede usar como máximo 20 Lojzíks, al día siguiente otra vez 20, hasta agotar los 500 Lojzíks del mes. Con un uso familiar normal no te la encontrarás.",
     "**Bonus con cada plan de pago: Recibos y control de garantías.** Haz una foto del recibo o reenvíalo, y Aloiz lo guarda, suma tus gastos y te recuerda un mes antes que se acaba la garantía. Leer un recibo cuesta un Lojzík. Con Familia y Familia+, toda la familia tiene Recibos. Cuando termina el plan, puedes seguir viendo los recibos guardados, solo que Aloiz ya no lee nuevos.",
     "**Hábitos en todos los planes de pago.** Hacer ejercicio, leer o beber más agua: Aloiz te lo recuerda, tú lo marcas y ves cómo te va. Marcar no cuesta ningún Lojzík.",
     "**Desde Familia, los Gastos completos.** Ves en un solo lugar cuánto entró, cuánto salió y en qué. Las suscripciones (Netflix) y los pagos periódicos (energía, teléfono) tienen cada uno su total. Los gastos salen de los tickets y las tareas pagadas; el resto lo añades a mano o subes un extracto del banco en CSV o PDF. Puedes añadir tus propias categorías a las que ya hay. Un extracto puede tener hasta 500 movimientos y 60 páginas con Familia, y hasta 1500 movimientos y 100 páginas con Familia+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "¿Se comparten los Lojzíks con la familia?",
    "a": [
     "En el plan Estándar los Lojzíks son solo para la cuenta que paga. En Familia y Familia+ todos los adultos con acceso completo en la familia comparten una reserva común. La abuela y la canguro (solo lectura) no usan la IA. El segundo hogar en la custodia compartida tiene su propio plan."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "¿Puedo comprar Lojzíks sin suscripción?",
    "a": [
     "Sí, **10 Lojzíks por 39 CZK** en un pago único en la app Aloiz de Google Play. Los Lojzíks comprados **no caducan**. Aloiz gasta primero los Lojzíks mensuales y solo después los comprados."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "¿Cómo se paga y cómo cancelo la suscripción?",
    "a": [
     "A través de Google Play. La suscripción **se renueva automáticamente** (la mensual cada mes, la anual cada año) hasta que la canceles. Puedes cancelarla cuando quieras en Google Play > Pagos y suscripciones. El plan sigue vigente hasta el final del periodo pagado y después pasas a Gratis sin perder tus datos. Puedes cambiar de plan en **Ajustes > Planes y Lojzíks**; se tiene en cuenta lo que quede del periodo ya pagado."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "¿Puedo recuperar mi dinero?",
    "a": [
     "Los reembolsos de compras en Google Play los gestiona Google según sus propias normas. En las 48 horas siguientes a la compra puedes pedirlo directamente en Google Play (play.google.com > Historial de pedidos). Después, escríbenos (menú ≡ > sobre Escríbeme) y estudiaremos cada solicitud."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "¿Qué pasa si quien paga el plan deja la familia o elimina su cuenta?",
    "a": [
     "Los demás de la familia vuelven a Gratis (4 Lojzíks al mes) sin perder sus datos. Pero la suscripción de Google Play sigue activa hasta que quien paga la cancele en Google Play > Pagos y suscripciones."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "¿Pierdo los datos si dejo de pagar?",
    "a": [
     "No. Los datos se quedan, solo vuelves a 4 Lojzíks al mes. Los Lojzíks comprados se te quedan."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Prueba sin registro",
  "items": [
   {
    "id": "zkouska",
    "q": "¿Puedo probar Aloiz sin registrarme?",
    "a": [
     "Sí. Basta con abrir aloiz.vercel.app y ya estás dentro de la app. Puedes verlo todo y **una vez Aloiz te lee gratis una foto o un mensaje**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "¿Qué funciona en la prueba y qué no?",
    "a": [
     "En la prueba vale un mensaje más pequeño: 1 foto, un PDF de hasta 1,5 MB o un texto de hasta 4000 caracteres. Los avisos, la familia, el colegio, las comidas, WhatsApp y otras funciones solo funcionan después de registrarte."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "¿Qué pasa con lo que he probado?",
    "a": [
     "Al registrarte, todo se queda. Sin registro, lo que probaste se borra solo en 24 horas desde el inicio de la prueba, incluidas las imágenes y documentos subidos. Puedes terminar y borrar la prueba al momento en Ajustes."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "¿Cómo me registro?",
    "a": [
     "Toca **Registrarme** (o Registrarme gratis) y sigue con Google o con el correo. El registro es gratis y recibes 4 Lojzíks al mes."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Ya tengo cuenta. ¿Se pasa la prueba a ella?",
    "a": [
     "No. Si durante la prueba inicias sesión en una cuenta existente, lo que probaste no se pasa a ella."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Cuenta e inicio de sesión",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "¿Cómo inicio sesión?",
    "a": [
     "Con Google, o por correo: escribes tu dirección y tocas el enlace que te llega. No tienes que recordar ninguna contraseña."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "No me ha llegado el enlace.",
    "a": [
     "Mira en spam o en promociones. Puedes pedir un enlace nuevo al cabo de un minuto."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "¿Cómo cambio el idioma?",
    "a": [
     "Abajo en el menú ≡ (el globo) o en Ajustes > Idioma. Los elementos recién leídos y los avisos también estarán en el idioma elegido."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "¿Cómo informo de un error o envío una idea?",
    "a": [
     "Abajo en el menú ≡ toca el sobre **Escríbeme**, o escribe a support@aloiz.eu. Leemos todos los mensajes."
    ]
   }
  ]
 }
];
export default FAQ;
