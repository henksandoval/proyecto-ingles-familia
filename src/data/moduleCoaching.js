// Guías ampliadas estilo práctico ("Atajo Mental", fórmula LEGO, transformador +, -, ? y trampas típicas)
// para los 18 módulos del temario (Fases 0 a 4).

export const MODULE_COACHING = {
  '0.1': {
    mentalHack: {
      title: 'El truco del "80% gratis": ya sabes miles de palabras',
      explanation:
        'El español y el inglés comparten raíces latinas. En vez de sentir que empiezas de cero, usa la regla de las terminaciones: casi cualquier palabra larga en español terminada en -ción, -dad, -mente o -al ya existe en inglés con un pequeño cambio de sonido.',
    },
    legoFormula: {
      affirmative: '[Persona] + [Verbo igual para casi todos] + [Idea]',
      negative: '[Persona] + don\'t / doesn\'t + [Verbo base]',
      question: 'Do / Does + [Persona] + [Verbo base] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'We need more information.', es: 'Necesitamos más información.' },
      { label: 'Negativo (−)', en: "We don't need more information.", es: 'No necesitamos más información.' },
      { label: 'Pregunta (?)', en: 'Do we need more information?', es: '¿Necesitamos más información?' },
    ],
    commonTraps: [
      { wrong: 'Actually I live in Madrid (queriendo decir "actualmente")', right: 'Currently I live in Madrid', why: '"Actually" significa "en realidad / de hecho", NO "actualmente".' },
      { wrong: 'I am embarrassed (queriendo decir "embarazada")', right: 'I am pregnant (embarazada) / embarrassed (avergonzado)', why: 'Falso amigo clásico: embarrassed = pasar vergüenza.' },
    ],
  },
  '0.2': {
    mentalHack: {
      title: 'Imagina que el inglés es como armar LEGO con 4 piezas fijas',
      explanation:
        'En español podemos mover las palabras casi a cualquier orden y quitar el sujeto ("Llueve", "Es fácil"). En inglés el orden es sagrado: SIEMPRE pon quién hace la acción (sujeto) y SIEMPRE pon la descripción (adjetivo) delante de la cosa.',
    },
    legoFormula: {
      affirmative: '[Sujeto SIEMPRE] + [Verbo] + [Adjetivo] + [Cosa]',
      negative: '[Sujeto SIEMPRE] + [Verbo negado] + [Adjetivo] + [Cosa]',
      question: '[Auxiliar / Is / Are] + [Sujeto] + [Adjetivo] + [Cosa] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'It is a big house.', es: 'Es una casa grande.' },
      { label: 'Negativo (−)', en: "It isn't a big house.", es: 'No es una casa grande.' },
      { label: 'Pregunta (?)', en: 'Is it a big house?', es: '¿Es una casa grande?' },
    ],
    commonTraps: [
      { wrong: 'Is very important / Rains a lot', right: 'It is very important / It rains a lot', why: 'Nunca dejes un verbo sin sujeto: para el clima o ideas usa "It".' },
      { wrong: 'The houses bigs', right: 'The big houses', why: 'El adjetivo va ANTES y NUNCA lleva -s en plural.' },
      { wrong: 'I have 14 years / I have hungry', right: 'I am 14 years old / I am hungry', why: 'Edad, hambre, sed y frío se expresan con "to be" (ser/estar), no con "have".' },
    ],
  },
  '1.1': {
    mentalHack: {
      title: '2x1 a tu favor: TO BE absorbe "Ser" y "Estar"',
      explanation:
        'Para un inglés aprender español es difícil porque tiene que decidir entre "soy" y "estoy". Tú tienes el camino fácil: en inglés solo hay 3 palabras en presente (am, is, are) y sirven para ambas cosas. Y para preguntar, simplemente das la vuelta a las dos primeras palabras.',
    },
    legoFormula: {
      affirmative: 'I am (I\'m) · He/She/It is (\'s) · You/We/They are (\'re)',
      negative: 'I\'m not · He/She/It isn\'t · You/We/They aren\'t',
      question: 'Am I...? · Is he/she/it...? · Are you/we/they...?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: "You're ready for the game.", es: 'Estás listo para el partido.' },
      { label: 'Negativo (−)', en: "You aren't ready for the game.", es: 'No estás listo para el partido.' },
      { label: 'Pregunta (?)', en: 'Are you ready for the game?', es: '¿Estás listo para el partido?' },
    ],
    commonTraps: [
      { wrong: 'Do you are ready?', right: 'Are you ready?', why: 'TO BE es autosuficiente: NUNCA se mezcla con "do / does".' },
      { wrong: 'He no is here', right: "He isn't here", why: 'La negación va DESPUÉS de am/is/are (is not → isn\'t).' },
    ],
  },
  '1.2': {
    mentalHack: {
      title: 'La regla del "Club VIP de la -S" (solo he, she, it)',
      explanation:
        'En español cambias el verbo 6 veces (trabajo, trabajas, trabaja, trabajamos, trabajáis, trabajan). En inglés el verbo es idéntico para todos… ¡excepto el Club VIP de 3ª persona singular (él, ella, eso), donde le pegas una -s al final!',
    },
    legoFormula: {
      affirmative: '[I/You/We/They] + [Verbo normal]  |  [He/She/It] + [Verbo + s]',
      negative: '[I/You/We/They] don\'t + [Verbo]  |  [He/She/It] doesn\'t + [Verbo]',
      question: 'Do [I/you/we/they] + [Verbo]?  |  Does [he/she/it] + [Verbo]?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'She plays guitar every day.', es: 'Ella toca la guitarra todos los días.' },
      { label: 'Negativo (−)', en: "She doesn't play guitar every day.", es: 'Ella no toca la guitarra todos los días.' },
      { label: 'Pregunta (?)', en: 'Does she play guitar every day?', es: '¿Ella toca la guitarra todos los días?' },
    ],
    commonTraps: [
      { wrong: 'My dad work in an office', right: 'My dad works in an office', why: '"My dad" = He (Club VIP), así que lleva -s.' },
      { wrong: 'Me like pizza', right: 'I like pizza', why: 'En inglés el sujeto eres tú: "Yo gusto pizza" (I like).' },
    ],
  },
  '1.3': {
    mentalHack: {
      title: 'DO y DOES son el signo "¿" del inglés',
      explanation:
        'Como el inglés no tiene signo de interrogación al principio (¿), pone DO o DOES al arrancar la frase para avisarle a tu oído: "¡Ojo, viene una pregunta!". Y recuerda: cuando aparece DOES o DOESN\'T, actúa como un imán que se roba la -s del verbo.',
    },
    legoFormula: {
      affirmative: '[Persona] + [Verbo] (+ s si es he/she/it)',
      negative: '[Persona] + don\'t / doesn\'t + [Verbo limpio, SIN -s]',
      question: 'Do / Does + [Persona] + [Verbo limpio, SIN -s] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'He likes spicy food.', es: 'A él le gusta la comida picante.' },
      { label: 'Negativo (−)', en: "He doesn't like spicy food.", es: 'A él no le gusta la comida picante.' },
      { label: 'Pregunta (?)', en: 'Does he like spicy food?', es: '¿A él le gusta la comida picante?' },
    ],
    commonTraps: [
      { wrong: 'Does she speaks English?', right: 'Does she speak English?', why: 'DOES ya lleva la -s; el verbo principal vuelve a su forma limpia (speak).' },
      { wrong: 'I no understand', right: "I don't understand", why: 'Para negar acciones en presente siempre necesitas "don\'t" o "doesn\'t".' },
    ],
  },
  '1.4': {
    mentalHack: {
      title: 'Fórmula gemela del español: Estar + -ando/-iendo = To Be + -ing',
      explanation:
        'Aquí tu cerebro en español acierta al 100%. "Estoy comiendo" es literalmente "I am eating". Solo recuerda que en inglés usan este tiempo SOLO para lo que está pasando ahora mismo (o planes muy cercanos), no para hábitos.',
    },
    legoFormula: {
      affirmative: '[Persona] + am / is / are + [Verbo-ing]',
      negative: '[Persona] + \'m not / isn\'t / aren\'t + [Verbo-ing]',
      question: 'Am / Is / Are + [Persona] + [Verbo-ing] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: "They're watching a movie right now.", es: 'Ellos están viendo una película ahora mismo.' },
      { label: 'Negativo (−)', en: "They aren't watching a movie right now.", es: 'Ellos no están viendo una película ahora mismo.' },
      { label: 'Pregunta (?)', en: 'Are they watching a movie right now?', es: '¿Están viendo una película ahora mismo?' },
    ],
    commonTraps: [
      { wrong: 'I studying English now', right: "I'm studying English now", why: 'Nunca olvides el "am/is/are" delante del verbo con -ing.' },
      { wrong: 'What do you do right now?', right: 'What are you doing right now?', why: '"What do you do?" pregunta a qué te dedicas; para ahora mismo usa "-ing".' },
    ],
  },
  '1.5': {
    mentalHack: {
      title: 'La plantilla universal de preguntas: [Wh-] + [Interruptor] + [Persona] + [Acción]',
      explanation:
        'Todas las preguntas abiertas en inglés siguen el mismo tren de 4 vagones: 1) Palabra Wh- (Where, What, Why...), 2) Interruptor (do/does/are/is), 3) Persona (you/she), 4) Acción (live/want). Si respetas ese orden, nunca te equivocas.',
    },
    legoFormula: {
      affirmative: '[Idea 1] + because / but / so / and + [Idea 2]',
      negative: '[Idea 1] + but + [Persona] don\'t/doesn\'t + [Verbo]',
      question: '[What/Where/Why/How] + do/does/is/are + [Persona] + [Verbo] ?',
    },
    liveTransform: [
      { label: 'Pregunta (?)', en: 'Why do you study English?', es: '¿Por qué estudias inglés?' },
      { label: 'Respuesta (+)', en: 'Because I want to travel and work abroad.', es: 'Porque quiero viajar y trabajar en el extranjero.' },
      { label: 'Contraste (but)', en: "It takes time, but it's worth it.", es: 'Toma tiempo, pero vale la pena.' },
    ],
    commonTraps: [
      { wrong: 'Where you live?', right: 'Where do you live?', why: 'No te saltes el vagón 2 (el interruptor "do").' },
      { wrong: 'Why? Why I like it!', right: 'Why? Because I like it!', why: 'WHY solo pregunta; BECAUSE responde.' },
    ],
  },
  '2.1': {
    mentalHack: {
      title: 'DID es tu máquina del tiempo instantánea (y vale para TODOS)',
      explanation:
        'En presente tenías que elegir entre DO y DOES. En pasado es todavía más fácil: solo existe DID para todas las personas (I, you, he, she, we, they). Y como DID ya te llevó al pasado, en preguntas y negaciones el verbo vuelve a su forma normal.',
    },
    legoFormula: {
      affirmative: '[Persona] + [Verbo en Pasado (-ed o irregular)]',
      negative: '[Persona] + didn\'t + [Verbo NORMAL, sin pasado]',
      question: 'Did + [Persona] + [Verbo NORMAL, sin pasado] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'We went to the movies yesterday.', es: 'Fuimos al cine ayer.' },
      { label: 'Negativo (−)', en: "We didn't go to the movies yesterday.", es: 'No fuimos al cine ayer.' },
      { label: 'Pregunta (?)', en: 'Did you go to the movies yesterday?', es: '¿Fueron al cine ayer?' },
    ],
    commonTraps: [
      { wrong: 'Did you went to school? / I didn\'t saw him', right: 'Did you go to school? / I didn\'t see him', why: 'Nunca pongas el pasado dos veces: DID ya hace el trabajo del pasado.' },
      { wrong: 'I eated pizza', right: 'I ate pizza', why: 'Los 25 irregulares de uso diario (ate, went, saw, had, made...) no llevan -ed.' },
    ],
  },
  '2.2': {
    mentalHack: {
      title: 'La película en pausa: WAS/WERE + -ing es el fondo, Pasado Simple es la acción',
      explanation:
        'Imagina una escena de cine: lo que estaba pasando de fondo ("estaba lloviendo", "estábamos cenando") va con WAS/WERE + -ing. Lo que interrumpe de repente ("sonó el teléfono") va en pasado simple. Igualito que en español.',
    },
    legoFormula: {
      affirmative: 'I/He/She/It was + [Verbo-ing]  |  You/We/They were + [Verbo-ing]',
      negative: '[Persona] + wasn\'t / weren\'t + [Verbo-ing]',
      question: 'Was / Were + [Persona] + [Verbo-ing] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'I was cooking when you arrived.', es: 'Estaba cocinando cuando llegaste.' },
      { label: 'Negativo (−)', en: "I wasn't sleeping when you called.", es: 'No estaba durmiendo cuando llamaste.' },
      { label: 'Pregunta (?)', en: 'Were you studying at 8 PM?', es: '¿Estabas estudiando a las 8 PM?' },
    ],
    commonTraps: [
      { wrong: 'Did you were at home?', right: 'Were you at home?', why: 'WAS y WERE son pasado de TO BE: nunca se mezclan con DID.' },
      { wrong: 'We was happy', right: 'We were happy', why: 'You, We y They siempre usan WERE.' },
    ],
  },
  '2.3': {
    mentalHack: {
      title: '2 botones para el futuro: Plan pensado = GOING TO · Decisión al vuelo = WILL',
      explanation:
        'En español conjugas el futuro cambiando el verbo (comeré, iremos, harás). En inglés el verbo NO se toca: solo pones "going to" si ya lo tenías planeado ("voy a...") o "will" si lo decides/prometes en ese instante.',
    },
    legoFormula: {
      affirmative: '[Persona] + am/is/are going to + [Verbo]  |  [Persona] + will (\'ll) + [Verbo]',
      negative: '[Persona] + isn\'t/aren\'t going to + [Verbo]  |  [Persona] + won\'t + [Verbo]',
      question: 'Are you going to + [Verbo]?  |  Will you + [Verbo]?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: "I'll help you with that.", es: 'Te ayudaré con eso.' },
      { label: 'Negativo (−)', en: "I won't forget your birthday.", es: 'No olvidaré tu cumpleaños.' },
      { label: 'Pregunta (?)', en: 'Are you going to watch the game?', es: '¿Vas a ver el partido?' },
    ],
    commonTraps: [
      { wrong: 'I going to study', right: "I'm going to study", why: '"going to" siempre necesita am/is/are delante.' },
      { wrong: 'I will to call you', right: 'I will call you', why: 'Después de WILL el verbo va directo, sin "to".' },
    ],
  },
  '2.4': {
    mentalHack: {
      title: 'Los Modales son "pegatinas mágicas": 0 conjugaciones, 0 do/does, 0 "to"',
      explanation:
        'Piensa en CAN, COULD, SHOULD, MUST y WOULD como pegatinas que colocas delante de cualquier verbo para cambiarle el sentido. No llevan -s con he/she, no usan do/does y no llevan "to". Especialmente WOULD: es la pegatina que convierte cualquier verbo en "-ría" (go → would go = iría).',
    },
    legoFormula: {
      affirmative: '[Persona] + [can / could / should / must / would] + [Verbo limpio]',
      negative: '[Persona] + [can\'t / couldn\'t / shouldn\'t / mustn\'t / wouldn\'t] + [Verbo limpio]',
      question: '[Can / Could / Should / Would] + [Persona] + [Verbo limpio] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'You should try this app.', es: 'Deberías probar esta app.' },
      { label: 'Negativo (−)', en: "You shouldn't skip practice.", es: 'No deberías saltarte la práctica.' },
      { label: 'Pregunta (?)', en: 'Should we practice together?', es: '¿Deberíamos practicar juntos?' },
    ],
    commonTraps: [
      { wrong: 'I can to swim / She musts go', right: 'I can swim / She must go', why: 'Sin "to" después del modal y sin "-s" en 3ª persona (la única excepción con "to" es "have to").' },
      { wrong: 'Do you can help me?', right: 'Can you help me?', why: 'Para preguntar, el modal salta al principio; nunca pongas "Do".' },
    ],
  },
  '3.1': {
    mentalHack: {
      title: 'El puente exacto de "Haber + -ado/-ido": HAVE/HAS + Participio',
      explanation:
        'Cada vez que en español digas "he visto", "has comido" o "hemos ido", en inglés es exactamente HAVE (o HAS para he/she/it) + la 4ª columna de nuestra tabla de verbos (Participio). La clave: si mencionas una fecha cerrada del pasado ("ayer", "en 2022"), usa Pasado Simple.',
    },
    legoFormula: {
      affirmative: '[I/You/We/They] have (\'ve) + [Participio]  |  [He/She/It] has (\'s) + [Participio]',
      negative: '[Persona] + haven\'t / hasn\'t + [Participio] (+ yet)',
      question: 'Have / Has + [Persona] + (ever) + [Participio] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: "I've seen that movie twice.", es: 'He visto esa película dos veces.' },
      { label: 'Negativo (−)', en: "I haven't seen that movie yet.", es: 'Todavía no he visto esa película.' },
      { label: 'Pregunta (?)', en: 'Have you ever seen that movie?', es: '¿Alguna vez has visto esa película?' },
    ],
    commonTraps: [
      { wrong: 'I have seen him yesterday', right: 'I saw him yesterday', why: 'Con fecha cerrada (yesterday, last week) el inglés exige Pasado Simple.' },
      { wrong: 'I live here since 2020', right: 'I have lived here since 2020', why: 'Para algo que empezó en el pasado y sigue hoy, el inglés usa Presente Perfecto.' },
    ],
  },
  '3.2': {
    mentalHack: {
      title: 'El embudo visual IN → ON → AT (de grande a pequeño)',
      explanation:
        'Visualiza un embudo: arriba (grande y general) está IN (años, meses, ciudades, habitaciones). En medio está ON (días concretos, superficies, calles). En la punta exacta está AT (horas exactas y puntos concretos como at home / at 7:00).',
    },
    legoFormula: {
      affirmative: '[Corto]: big → bigger than / the biggest  |  [Largo]: more / the most + [Adjetivo]',
      negative: '[Cosa A] isn\'t as [adjetivo] as [Cosa B]',
      question: 'Which one is better / faster / more interesting?',
    },
    liveTransform: [
      { label: 'Comparativo', en: 'This phone is faster than my old one.', es: 'Este teléfono es más rápido que el anterior.' },
      { label: 'Superlativo', en: 'It is the fastest phone in the store.', es: 'Es el teléfono más rápido de la tienda.' },
      { label: 'IN / ON / AT', en: 'In July, on Monday, at 8 o\'clock.', es: 'En julio, el lunes, a las 8 en punto.' },
    ],
    commonTraps: [
      { wrong: 'more big / more good', right: 'bigger / better', why: 'Adjetivos cortos llevan -er; "good" cambia a "better" y "bad" a "worse".' },
      { wrong: 'taller that me', right: 'taller than me', why: 'Para comparar ("más ... QUE") siempre es THAN, no "that".' },
    ],
  },
  '3.3': {
    mentalHack: {
      title: 'Regla de oro del IF: Presente + WILL (real) · Pasado + WOULD (imaginar)',
      explanation:
        'No hace falta aprenderse el subjuntivo raro del español ("si tuviera / si pudiera"). En inglés es súper mecánico: si es un plan real usa presente + WILL; si estás soñando o imaginando, simplemente baja el verbo al pasado normal + WOULD.',
    },
    legoFormula: {
      affirmative: 'Real: If + [Presente], [Persona] will + [Verbo]  |  Imaginario: If + [Pasado], [Persona] would + [Verbo]',
      negative: 'If + [don\'t / didn\'t], [Persona] won\'t / wouldn\'t + [Verbo]',
      question: 'What will you do if...?  |  What would you do if...?',
    },
    liveTransform: [
      { label: 'Real (posible)', en: "If it rains, we'll stay home.", es: 'Si llueve, nos quedaremos en casa.' },
      { label: 'Imaginario', en: 'If I had wings, I would fly to Japan.', es: 'Si tuviera alas, volaría a Japón.' },
      { label: 'Consejo', en: "If I were you, I'd practice 10 minutes a day.", es: 'Si yo fuera tú, practicaría 10 minutos al día.' },
    ],
    commonTraps: [
      { wrong: 'If it will rain tomorrow...', right: 'If it rains tomorrow...', why: 'Nunca pongas WILL inmediatamente después de IF.' },
      { wrong: 'If I would have money...', right: 'If I had money, I would...', why: 'WOULD va en el resultado, no en la parte del IF.' },
    ],
  },
  '3.4': {
    mentalHack: {
      title: 'Lee la partícula como una flecha de dirección (UP, OFF, OUT, BACK)',
      explanation:
        'Un phrasal verb no es magia negra: es un verbo simple + una dirección. ON = encendido/conectado, OFF = apagado/fuera, UP = hacia arriba o hasta el final, BACK = de vuelta. Si entiendes la flecha, adivinas el significado sin memorizar.',
    },
    legoFormula: {
      affirmative: '[Persona] + [Verbo] + [Partícula] + [Objeto]',
      negative: '[Persona] + don\'t / didn\'t + [Verbo] + [Partícula]',
      question: 'Can you + [Verbo] + [Partícula] + [Objeto] ?',
    },
    liveTransform: [
      { label: 'Afirmativo (+)', en: 'I turned on the lights.', es: 'Encendí las luces.' },
      { label: 'Negativo (−)', en: "I didn't turn off the TV.", es: 'No apagué la tele.' },
      { label: 'Pregunta (?)', en: 'Are you looking for your keys?', es: '¿Estás buscando tus llaves?' },
    ],
    commonTraps: [
      { wrong: 'I am looking my keys (sin "for")', right: "I'm looking for my keys", why: 'Sin "for", "look" es solo mirar; "look for" es buscar.' },
      { wrong: 'Open the light / Close the TV', right: 'Turn on the light / Turn off the TV', why: 'En inglés los aparatos y luces se encienden/apagan con turn on / turn off.' },
    ],
  },
  '4.1': {
    mentalHack: {
      title: 'El secreto del oído: el inglés "aplasta" las palabras pequeñas',
      explanation:
        'Muchos creen que "no tienen oído para el inglés", pero el truco es simple: los nativos pronuncian fuerte solo las palabras con significado (verbos y sustantivos) y juntan/aplastan las pequeñas (to, of, and, you). Por eso "going to" suena "gonna" y "want to" suena "wanna".',
    },
    legoFormula: {
      affirmative: 'going to → gonna  ·  want to → wanna  ·  got to → gotta',
      negative: 'don\'t know → dunno  ·  kind of → kinda',
      question: 'What do you want to do? → "Whaddaya wanna do?"',
    },
    liveTransform: [
      { label: 'Escrito formal', en: 'I am going to call you later.', es: 'Te voy a llamar más tarde.' },
      { label: 'Hablado natural', en: "I'm gonna call you later.", es: 'Te voy a llamar más tarde (ritmo real).' },
      { label: 'Salvavidas (?)', en: 'Could you say that a bit slower, please?', es: '¿Podrías decir eso un poco más despacio, por favor?' },
    ],
    commonTraps: [
      { wrong: 'Intentar traducir palabra por palabra al escuchar', right: 'Cazar las 2 o 3 palabras fuertes de la frase', why: 'Tu cerebro reconstruye el mensaje con el contexto, igual que en español.' },
      { wrong: 'Escribir "gonna / wanna" en exámenes o correos formales', right: 'Usarlos para entender/hablar, escribir "going to / want to"', why: 'Son formas habladas/informales.' },
    ],
  },
  '4.2': {
    mentalHack: {
      title: 'La regla de las "Islas de Inglés" en casa (10 minutos sin traducción)',
      explanation:
        'Aprender en familia es el mejor atajo que existe: si crean un momento fijo de 10 minutos (la cena o el camino en coche) usando bloques enteros ("How was your day?", "Sounds good!", "It\'s up to you"), el cerebro automatiza el idioma sin estudiar.',
    },
    legoFormula: {
      affirmative: 'Bloque hecho + detalle corto (ej. "The best part was...")',
      negative: 'No pasa nada si falta una palabra → dilo en español y sigue',
      question: 'How was...? · What did you think of...? · Whose turn is it?',
    },
    liveTransform: [
      { label: 'Abrir charla', en: 'How was your day today?', es: '¿Cómo te fue hoy?' },
      { label: 'Responder', en: 'It was busy, but pretty good!', es: 'Estuvo ajetreado, ¡pero bastante bien!' },
      { label: 'Acordar plan', en: 'Sounds good to me, it is up to you.', es: 'Me parece bien, como tú prefieras.' },
    ],
    commonTraps: [
      { wrong: 'Esperar a "saber inglés perfecto" para empezar a hablar', right: 'Hablar desde hoy con frases cortas en casa', why: 'La fluidez llega POR hablar, no antes de hablar.' },
      { wrong: 'Corregir cada sílaba mientras otro habla', right: 'Primero entenderse; corregir solo 1 detalle al final', why: 'Así nadie pierde la confianza ni las ganas.' },
    ],
  },
  '4.3': {
    mentalHack: {
      title: 'Fluidez = saber rodear una palabra cuando te quedas en blanco',
      explanation:
        'Hasta los nativos olvidan palabras. La diferencia es que usan muletillas que compran tiempo ("Well...", "Let me think...", "I mean...") y describen el objeto con palabras fáciles ("It\'s a thing you use to..."). Si dominas eso, nunca te quedas callado.',
    },
    legoFormula: {
      affirmative: '[Muletilla: Well / Actually / By the way] + [Tu idea]',
      negative: 'Even though [obstáculo], [resultado positivo]',
      question: 'Does that make sense?  ·  What do you mean?',
    },
    liveTransform: [
      { label: 'Cambiar tema', en: 'By the way, did you see that video?', es: 'Por cierto, ¿viste ese video?' },
      { label: 'Dar opinión', en: 'In my opinion, it makes total sense.', es: 'En mi opinión, tiene todo el sentido.' },
      { label: 'Rodear palabra', en: "It's the thing you use to charge your phone.", es: 'Es la cosa que usas para cargar tu teléfono.' },
    ],
    commonTraps: [
      { wrong: 'It has sense', right: 'It makes sense', why: 'En inglés el sentido se "hace" (make sense), no se "tiene".' },
      { wrong: 'Quedarse en silencio total si olvidas una palabra', right: 'Usar "Well, let me think... it\'s a kind of..."', why: 'Mantienes el ritmo natural de la conversación.' },
    ],
  },
};
