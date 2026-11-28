// Catálogo de 600+ palabras esenciales de vocabulario en inglés ordenadas de más usadas a menos usadas
// Formato: word|spanish|wordType|category|exampleEn
// wordType: Sustantivo | Adjetivo | Adverbio | Preposición | Conector | Pronombre | Expresión

const TYPE_ICONS = {
  Sustantivo: '📦',
  Adjetivo: '🎨',
  Adverbio: '⚡',
  Preposición: '🧭',
  Conector: '🔗',
  Pronombre: '👤',
  Expresión: '💬',
};

const VOCAB_RAW = `
# === PRONOMBRES, POSESIVOS Y DEMOSTRATIVOS (MÁS USADOS) ===
I|yo|Pronombre|Esenciales|I like learning English.
you|tú / usted / ustedes|Pronombre|Esenciales|You are doing great.
he|él|Pronombre|Esenciales|He lives near here.
she|ella|Pronombre|Esenciales|She works from home.
it|eso / ello (cosas, clima)|Pronombre|Esenciales|It is very easy.
we|nosotros / nosotras|Pronombre|Esenciales|We study together.
they|ellos / ellas|Pronombre|Esenciales|They play soccer on Sundays.
me|me / a mí|Pronombre|Esenciales|Can you help me?
him|lo / le / a él|Pronombre|Esenciales|I saw him yesterday.
her|la / le / a ella|Pronombre|Esenciales|Give her the book.
us|nos / a nosotros|Pronombre|Esenciales|Come with us!
them|los / las / a ellos|Pronombre|Esenciales|I know them well.
my|mi / mis|Pronombre|Esenciales|This is my house.
your|tu / tus / su|Pronombre|Esenciales|What is your name?
his|su / sus (de él)|Pronombre|Esenciales|That is his bike.
our|nuestro / nuestra|Pronombre|Esenciales|Our family loves movies.
their|su / sus (de ellos)|Pronombre|Esenciales|Their dog is friendly.
this|este / esta / esto|Pronombre|Esenciales|This is really good.
that|ese / esa / aquel|Pronombre|Esenciales|That movie was funny.
these|estos / estas|Pronombre|Esenciales|These shoes are new.
those|esos / esas / aquellos|Pronombre|Esenciales|Those clouds look dark.
who|quién|Pronombre|Preguntas|Who is at the door?
what|qué|Pronombre|Preguntas|What do you want?
where|dónde|Adverbio|Preguntas|Where do you live?
when|cuándo|Adverbio|Preguntas|When does it start?
why|por qué|Adverbio|Preguntas|Why are you smiling?
how|cómo|Adverbio|Preguntas|How are you today?
which|cuál / cuáles|Pronombre|Preguntas|Which one do you prefer?
whose|de quién|Pronombre|Preguntas|Whose turn is it?
someone|alguien|Pronombre|Esenciales|Someone left a message.
everyone|todos / todo el mundo|Pronombre|Esenciales|Everyone is ready.
anyone|cualquiera / alguien (preg.)|Pronombre|Esenciales|Does anyone want coffee?
no one|nadie|Pronombre|Esenciales|No one knew the answer.
something|algo|Pronombre|Esenciales|I need something to eat.
everything|todo|Pronombre|Esenciales|Everything is going to be fine.
anything|cualquier cosa / nada (neg.)|Pronombre|Esenciales|I don't need anything else.
nothing|nada|Pronombre|Esenciales|There is nothing to worry about.
myself|yo mismo / me|Pronombre|Esenciales|I made this myself.
yourself|tú mismo / te|Pronombre|Esenciales|Enjoy yourself!

# === CONECTORES Y PALABRAS PUENTE ===
and|y|Conector|Esenciales|You and I can do this.
but|pero|Conector|Esenciales|I want to go, but it is late.
or|o|Conector|Esenciales|Tea or coffee?
because|porque|Conector|Esenciales|I study because I want to travel.
so|así que / entonces|Conector|Esenciales|It rained, so we stayed home.
if|si (condicional)|Conector|Esenciales|If you practice, you improve.
while|mientras|Conector|Tiempo|I listen to music while I cook.
until|hasta|Conector|Tiempo|Wait until I get back.
before|antes de|Conector|Tiempo|Wash your hands before dinner.
after|después de|Conector|Tiempo|Let's play after homework.
although|aunque|Conector|Avanzado|Although it was cold, we walked.
even though|aunque (enfático)|Conector|Avanzado|Even though I was tired, I finished.
however|sin embargo|Conector|Avanzado|It is hard; however, it is worth it.
therefore|por lo tanto|Conector|Avanzado|He studied hard; therefore, he passed.
unless|a menos que|Conector|Avanzado|We will go unless it rains.
since|desde / ya que|Conector|Tiempo|I have lived here since 2020.
though|aunque / sin embargo|Conector|Avanzado|It was tough; I liked it, though.
whether|si (entre opciones)|Conector|Avanzado|I don't know whether to go or stay.
besides|además|Conector|Avanzado|Besides English, she speaks French.
instead|en lugar de / en vez de|Conector|Avanzado|Let's walk instead of driving.
meanwhile|mientras tanto|Conector|Tiempo|Cook the pasta; meanwhile, make the sauce.
otherwise|de lo contrario|Conector|Avanzado|Hurry up, otherwise we'll be late.

# === PREPOSICIONES CLAVE ===
in|en / dentro de|Preposición|Lugar y Tiempo|The keys are in my bag.
on|en / sobre (superficie / días)|Preposición|Lugar y Tiempo|The book is on the table.
at|en / a (hora / punto exacto)|Preposición|Lugar y Tiempo|See you at seven o'clock.
to|a / hacia / para|Preposición|Lugar y Tiempo|We are going to the park.
for|para / por / durante|Preposición|Esenciales|This gift is for you.
with|con|Preposición|Esenciales|Come with me.
without|sin|Preposición|Esenciales|I drink coffee without sugar.
from|de / desde|Preposición|Lugar y Tiempo|Where are you from?
of|de|Preposición|Esenciales|A glass of water, please.
about|sobre / acerca de|Preposición|Comunicación|Tell me about your day.
by|por / junto a / para (fecha)|Preposición|Lugar y Tiempo|Finish it by Friday.
under|debajo de|Preposición|Lugar y Tiempo|The cat is under the bed.
over|encima de / más de|Preposición|Lugar y Tiempo|The plane flew over the city.
above|arriba de / por encima|Preposición|Lugar y Tiempo|The picture is above the sofa.
below|debajo / por debajo|Preposición|Lugar y Tiempo|Temperatures dropped below zero.
between|entre (dos cosas)|Preposición|Lugar y Tiempo|Sit between Mom and Dad.
among|entre (varios)|Preposición|Lugar y Tiempo|He is popular among his friends.
behind|detrás de|Preposición|Lugar y Tiempo|The garden is behind the house.
in front of|delante de|Preposición|Lugar y Tiempo|Park in front of the school.
next to|al lado de|Preposición|Lugar y Tiempo|Sit next to me.
near|cerca de|Preposición|Lugar y Tiempo|We live near the station.
far from|lejos de|Preposición|Lugar y Tiempo|Is it far from here?
through|a través de|Preposición|Lugar y Tiempo|Walk through the park.
across|al otro lado de / cruzando|Preposición|Lugar y Tiempo|The store is across the street.
into|hacia adentro de|Preposición|Lugar y Tiempo|Jump into the pool!
out of|fuera de|Preposición|Lugar y Tiempo|Get out of the car.
during|durante|Preposición|Lugar y Tiempo|Don't use your phone during class.
against|contra|Preposición|Esenciales|We are playing against the best team.
towards|hacia|Preposición|Lugar y Tiempo|Walk towards the light.
around|alrededor de / aprox.|Preposición|Lugar y Tiempo|Let's meet around six.

# === ADVERBIOS DE ALTA FRECUENCIA ===
not|no|Adverbio|Esenciales|It is not difficult.
very|muy|Adverbio|Esenciales|She is very smart.
really|realmente / muy|Adverbio|Esenciales|This pizza is really good.
just|solo / justo / acabar de|Adverbio|Esenciales|I just arrived home.
only|solo / solamente|Adverbio|Esenciales|I only have five minutes.
also|también|Adverbio|Esenciales|He also plays guitar.
too|también / demasiado|Adverbio|Esenciales|I want to go too!
always|siempre|Adverbio|Tiempo|She always smiles.
never|nunca|Adverbio|Tiempo|I have never seen snow.
often|a menudo / frecuentemente|Adverbio|Tiempo|We often cook together.
sometimes|a veces|Adverbio|Tiempo|Sometimes I study at night.
usually|normalmente / usualmente|Adverbio|Tiempo|I usually wake up at seven.
rarely|rara vez|Adverbio|Tiempo|He rarely watches TV.
now|ahora|Adverbio|Tiempo|Let's start now.
right now|ahora mismo|Adverbio|Tiempo|I am busy right now.
today|hoy|Adverbio|Tiempo|Today is a great day.
tomorrow|mañana|Adverbio|Tiempo|See you tomorrow!
yesterday|ayer|Adverbio|Tiempo|We went to the beach yesterday.
tonight|esta noche|Adverbio|Tiempo|What are we eating tonight?
soon|pronto|Adverbio|Tiempo|Dinner will be ready soon.
later|más tarde / luego|Adverbio|Tiempo|I will call you later.
already|ya|Adverbio|Tiempo|I have already finished.
yet|todavía / aún|Adverbio|Tiempo|I haven't eaten yet.
still|todavía / aún (sigue)|Adverbio|Tiempo|Are you still awake?
again|otra vez / de nuevo|Adverbio|Tiempo|Say that again, please.
here|aquí|Adverbio|Lugar y Tiempo|Come here!
there|allí / allá|Adverbio|Lugar y Tiempo|Put the box over there.
everywhere|en todas partes|Adverbio|Lugar y Tiempo|I looked everywhere for my keys.
nowhere|en ningún sitio|Adverbio|Lugar y Tiempo|There is nowhere to park.
inside|adentro|Adverbio|Lugar y Tiempo|Stay inside, it's raining.
outside|afuera|Adverbio|Lugar y Tiempo|The kids are playing outside.
upstairs|arriba (piso superior)|Adverbio|Casa|My bedroom is upstairs.
downstairs|abajo (planta baja)|Adverbio|Casa|Breakfast is ready downstairs.
well|bien|Adverbio|Esenciales|You speak English very well.
fast|rápido|Adverbio|Esenciales|Don't drive so fast.
slowly|despacio / lentamente|Adverbio|Esenciales|Speak slowly, please.
quickly|rápidamente|Adverbio|Esenciales|She finished quickly.
easily|fácilmente|Adverbio|Esenciales|You can learn this easily.
carefully|cuidadosamente|Adverbio|Esenciales|Listen carefully.
together|juntos|Adverbio|Familia|We learn together.
alone|solo|Adverbio|Esenciales|I don't like eating alone.
almost|casi|Adverbio|Esenciales|We are almost done!
enough|suficiente|Adverbio|Esenciales|Do we have enough water?
maybe|tal vez / quizás|Adverbio|Esenciales|Maybe we can go tomorrow.
probably|probablemente|Adverbio|Esenciales|It will probably rain.
definitely|definitivamente|Adverbio|Esenciales|I definitely want to try it.
actually|en realidad / de hecho|Adverbio|Comunicación|Actually, it's pretty simple.
especially|especialmente|Adverbio|Comunicación|I love fruit, especially mangoes.
finally|finalmente|Adverbio|Tiempo|We finally arrived!
suddenly|de repente|Adverbio|Tiempo|Suddenly, the lights went out.
fortunately|afortunadamente|Adverbio|Comunicación|Fortunately, nobody was hurt.
unfortunately|desafortunadamente|Adverbio|Comunicación|Unfortunately, the store is closed.

# === ADJETIVOS ESENCIALES (DESCRIBIR TODO) ===
good|bueno|Adjetivo|Esenciales|That is a good idea.
bad|malo|Adjetivo|Esenciales|Today was not a bad day.
new|nuevo|Adjetivo|Esenciales|I bought new shoes.
old|viejo / antiguo|Adjetivo|Esenciales|This is an old photo.
big|grande|Adjetivo|Esenciales|We have a big family.
small|pequeño|Adjetivo|Esenciales|It is a small town.
little|pequeño / poco|Adjetivo|Esenciales|Just a little bit, please.
large|grande / amplio|Adjetivo|Esenciales|I'd like a large pizza.
long|largo|Adjetivo|Esenciales|It was a long trip.
short|corto / bajo|Adjetivo|Esenciales|Let's take a short break.
tall|alto (personas/edificios)|Adjetivo|Personas|My brother is very tall.
high|alto (altura/nivel)|Adjetivo|Esenciales|The mountain is very high.
low|bajo (nivel/precio)|Adjetivo|Esenciales|The battery is low.
great|genial / grandioso|Adjetivo|Esenciales|You did a great job!
awesome|increíble / genial|Adjetivo|Esenciales|That movie was awesome.
nice|agradable / bonito / amable|Adjetivo|Esenciales|Have a nice day!
happy|feliz / contento|Adjetivo|Emociones|I am happy to see you.
sad|triste|Adjetivo|Emociones|Why do you look sad?
angry|enojado / enfadado|Adjetivo|Emociones|Don't be angry.
tired|cansado|Adjetivo|Emociones|I am tired after work.
excited|emocionado|Adjetivo|Emociones|We are excited for the trip!
bored|aburrido (sentirse)|Adjetivo|Emociones|I'm bored, let's play a game.
boring|aburrido (que aburre)|Adjetivo|Emociones|That lecture was boring.
scared|asustado|Adjetivo|Emociones|The puppy was scared of thunder.
nervous|nervioso|Adjetivo|Emociones|I feel nervous before exams.
proud|orgulloso|Adjetivo|Emociones|I am so proud of you!
hungry|hambriento (tener hambre)|Adjetivo|Comida|I'm really hungry.
thirsty|sediento (tener sed)|Adjetivo|Comida|Are you thirsty?
full|lleno|Adjetivo|Comida|I'm full, that was delicious.
hot|caliente / caluroso|Adjetivo|Naturaleza|Be careful, the soup is hot.
cold|frío|Adjetivo|Naturaleza|It is cold outside today.
warm|cálido / tibio|Adjetivo|Naturaleza|The water feels warm.
cool|fresco / genial|Adjetivo|Esenciales|That jacket looks cool.
easy|fácil|Adjetivo|Estudio|This lesson is easy.
hard|difícil / duro|Adjetivo|Estudio|Don't give up when it's hard.
difficult|difícil|Adjetivo|Estudio|The puzzle was difficult.
simple|simple / sencillo|Adjetivo|Estudio|Keep it simple.
important|importante|Adjetivo|Esenciales|Practice is very important.
different|diferente / distinto|Adjetivo|Esenciales|Every person is different.
same|mismo|Adjetivo|Esenciales|We have the same backpack.
right|correcto / derecho|Adjetivo|Esenciales|Your answer is right!
wrong|incorrecto / equivocado|Adjetivo|Esenciales|Oops, wrong number.
true|verdadero / cierto|Adjetivo|Esenciales|Is that story true?
false|falso|Adjetivo|Esenciales|That rumor is false.
real|real / verdadero|Adjetivo|Esenciales|Is that a real diamond?
ready|listo / preparado|Adjetivo|Rutina|Dinner is ready!
busy|ocupado|Adjetivo|Rutina|Mom is busy right now.
free|libre / gratis|Adjetivo|Esenciales|Are you free this Saturday?
open|abierto|Adjetivo|Ciudad|The store is still open.
closed|cerrado|Adjetivo|Ciudad|The library is closed on Sundays.
fast|rápido|Adjetivo|Esenciales|This computer is super fast.
slow|lento|Adjetivo|Esenciales|The Wi-Fi is slow today.
early|temprano|Adjetivo|Tiempo|We arrived early.
late|tarde|Adjetivo|Tiempo|Sorry I'm late!
young|joven|Adjetivo|Personas|My cousins are still young.
strong|fuerte|Adjetivo|Salud|Exercise makes you strong.
weak|débil|Adjetivo|Salud|I felt weak with the flu.
healthy|saludable / sano|Adjetivo|Salud|Eat healthy food.
sick|enfermo|Adjetivo|Salud|He stayed home because he's sick.
clean|limpio|Adjetivo|Casa|Your room is super clean!
dirty|sucio|Adjetivo|Casa|Put the dirty clothes in the basket.
quiet|silencioso / tranquilo|Adjetivo|Casa|The neighborhood is quiet.
loud|ruidoso / fuerte (sonido)|Adjetivo|Casa|Turn down the loud music.
bright|brillante / luminoso|Adjetivo|Naturaleza|The sun is bright today.
dark|oscuro|Adjetivo|Naturaleza|It gets dark early in winter.
light|ligero / claro|Adjetivo|Esenciales|This suitcase is very light.
heavy|pesado|Adjetivo|Esenciales|This box is too heavy.
cheap|barato|Adjetivo|Dinero|These tickets were cheap.
expensive|caro|Adjetivo|Dinero|That restaurant is too expensive.
rich|rico (dinero/sabor)|Adjetivo|Dinero|The chocolate cake is rich.
poor|pobre|Adjetivo|Dinero|The signal is poor here.
beautiful|hermoso / bonito|Adjetivo|Esenciales|What a beautiful sunset!
ugly|feo|Adjetivo|Esenciales|That's an ugly sweater.
cute|lindo / tierno|Adjetivo|Personas|Look at that cute puppy!
funny|gracioso / divertido|Adjetivo|Ocio|He tells funny jokes.
fun|divertido|Adjetivo|Ocio|Learning together is fun.
interesting|interesante|Adjetivo|Estudio|This book is very interesting.
smart|inteligente / listo|Adjetivo|Personas|You are very smart.
kind|amable / bondadoso|Adjetivo|Personas|Thank you, you are very kind.
friendly|amigable / simpático|Adjetivo|Personas|Our neighbors are friendly.
polite|educado / cortés|Adjetivo|Personas|Always be polite.
brave|valiente|Adjetivo|Personas|That was a brave decision.
honest|honesto / sincero|Adjetivo|Personas|Be honest with me.
patient|paciente|Adjetivo|Personas|Be patient, it takes time.
lazy|perezoso / flojo|Adjetivo|Personas|I feel lazy on Sundays.
safe|seguro (sin peligro)|Adjetivo|Viajes|Wear your seatbelt to stay safe.
dangerous|peligroso|Adjetivo|Viajes|That road is dangerous at night.
delicious|delicioso|Adjetivo|Comida|Mom's pasta is delicious!
sweet|dulce|Adjetivo|Comida|These strawberries are sweet.
salty|salado|Adjetivo|Comida|The fries are a bit salty.
spicy|picante|Adjetivo|Comida|Do you like spicy food?
sour|ácido / agrio|Adjetivo|Comida|Lemons are sour.
fresh|fresco|Adjetivo|Comida|We bought fresh bread.
dry|seco|Adjetivo|Naturaleza|The towels are dry now.
wet|mojado / húmedo|Adjetivo|Naturaleza|My shoes are wet from the rain.
soft|suave / blando|Adjetivo|Casa|This pillow is so soft.
rough|áspero / duro|Adjetivo|Esenciales|It was a rough week.
smooth|liso / fluido|Adjetivo|Esenciales|The flight was very smooth.
sharp|afilado / agudo|Adjetivo|Casa|Careful, that knife is sharp.
empty|vacío|Adjetivo|Casa|The fridge is almost empty.
crowded|lleno de gente / abarrotado|Adjetivo|Ciudad|The subway is crowded at 8 AM.
popular|popular|Adjetivo|Ocio|Soccer is popular worldwide.
famous|famoso|Adjetivo|Ocio|He is a famous actor.
possible|posible|Adjetivo|Esenciales|Everything is possible!
impossible|imposible|Adjetivo|Esenciales|Nothing is impossible if you try.
useful|útil|Adjetivo|Estudio|This app is very useful.
lucky|afortunado / con suerte|Adjetivo|Emociones|We are so lucky!
weird|raro / extraño|Adjetivo|Esenciales|That was a weird dream.
strange|extraño|Adjetivo|Esenciales|I heard a strange noise.
normal|normal|Adjetivo|Esenciales|Making mistakes is normal.
favorite|favorito|Adjetivo|Esenciales|What is your favorite color?
red|rojo|Adjetivo|Colores|She has a red backpack.
blue|azul|Adjetivo|Colores|The sky is blue.
green|verde|Adjetivo|Colores|I love green apples.
yellow|amarillo|Adjetivo|Colores|The taxi is yellow.
black|negro|Adjetivo|Colores|He wears black sneakers.
white|blanco|Adjetivo|Colores|The snow is white.
orange|naranja|Adjetivo|Colores|An orange sunset.
purple|morado / púrpura|Adjetivo|Colores|Her favorite color is purple.
pink|rosa|Adjetivo|Colores|A pink notebook.
brown|marrón / café|Adjetivo|Colores|We have a brown wooden table.
gray|gris|Adjetivo|Colores|Gray clouds mean rain.

# === SUSTANTIVOS ESENCIALES: TIEMPO Y CALENDARIO ===
time|tiempo / hora / vez|Sustantivo|Tiempo|What time is it?
day|día|Sustantivo|Tiempo|Have a great day!
night|noche|Sustantivo|Tiempo|Good night, sleep well.
morning|mañana (parte del día)|Sustantivo|Tiempo|I drink coffee in the morning.
afternoon|tarde|Sustantivo|Tiempo|See you this afternoon.
evening|tarde-noche|Sustantivo|Tiempo|We watch movies in the evening.
week|semana|Sustantivo|Tiempo|See you next week!
weekend|fin de semana|Sustantivo|Tiempo|Any plans for the weekend?
month|mes|Sustantivo|Tiempo|Next month is July.
year|año|Sustantivo|Tiempo|Happy New Year!
hour|hora|Sustantivo|Tiempo|It takes one hour by car.
minute|minuto|Sustantivo|Tiempo|Wait a minute, please.
second|segundo|Sustantivo|Tiempo|Give me a second.
moment|momento|Sustantivo|Tiempo|Just a moment!
Monday|lunes|Sustantivo|Tiempo|School starts on Monday.
Tuesday|martes|Sustantivo|Tiempo|I have practice on Tuesday.
Wednesday|miércoles|Sustantivo|Tiempo|Wednesday is midweek.
Thursday|jueves|Sustantivo|Tiempo|See you on Thursday.
Friday|viernes|Sustantivo|Tiempo|Friday is movie night!
Saturday|sábado|Sustantivo|Tiempo|We sleep late on Saturday.
Sunday|domingo|Sustantivo|Tiempo|Sunday is family day.
spring|primavera|Sustantivo|Naturaleza|Flowers bloom in spring.
summer|verano|Sustantivo|Naturaleza|We love summer vacations.
autumn|otoño (fall)|Sustantivo|Naturaleza|Leaves fall in autumn.
winter|invierno|Sustantivo|Naturaleza|It snows in winter.
birthday|cumpleaños|Sustantivo|Familia|Happy birthday!
holiday|día festivo / vacaciones|Sustantivo|Viajes|We travel during the holidays.

# === SUSTANTIVOS: PERSONAS Y FAMILIA ===
person|persona|Sustantivo|Personas|She is a wonderful person.
people|gente / personas|Sustantivo|Personas|Many people speak English.
family|familia|Sustantivo|Familia|My family is the best.
mother|madre / mamá (mom)|Sustantivo|Familia|My mother cooks amazing food.
father|padre / papá (dad)|Sustantivo|Familia|My father taught me to ride a bike.
parents|padres|Sustantivo|Familia|My parents are at home.
son|hijo|Sustantivo|Familia|Our son loves basketball.
daughter|hija|Sustantivo|Familia|Our daughter plays the piano.
child|niño / niña (pl. children)|Sustantivo|Familia|Every child loves to play.
kid|niño / chico|Sustantivo|Familia|The kids are doing homework.
brother|hermano|Sustantivo|Familia|My brother is older than me.
sister|hermana|Sustantivo|Familia|My sister is very funny.
husband|esposo / marido|Sustantivo|Familia|My husband is cooking dinner.
wife|esposa|Sustantivo|Familia|My wife loves reading.
grandmother|abuela (grandma)|Sustantivo|Familia|We visit grandma on Sundays.
grandfather|abuelo (grandpa)|Sustantivo|Familia|Grandpa tells great stories.
uncle|tío|Sustantivo|Familia|My uncle lives in Spain.
aunt|tía|Sustantivo|Familia|My aunt baked a cake.
cousin|primo / prima|Sustantivo|Familia|I played with my cousins.
friend|amigo / amiga|Sustantivo|Social|She is my best friend.
neighbor|vecino / vecina|Sustantivo|Social|Our neighbor has a cute dog.
man|hombre (pl. men)|Sustantivo|Personas|That man is my teacher.
woman|mujer (pl. women)|Sustantivo|Personas|That woman is a doctor.
boy|chico / niño|Sustantivo|Personas|The boy is riding a bike.
girl|chica / niña|Sustantivo|Personas|The girl is painting.
baby|bebé|Sustantivo|Familia|The baby is sleeping.
teacher|profesor / maestro|Sustantivo|Estudio|Our English teacher is great.
student|estudiante / alumno|Sustantivo|Estudio|She is a good student.
doctor|médico / doctor|Sustantivo|Salud|Go see the doctor.
nurse|enfermero / enfermera|Sustantivo|Salud|The nurse was very kind.
boss|jefe / jefa|Sustantivo|Trabajo|My boss approved my vacation.
team|equipo|Sustantivo|Trabajo|We make a great team!
player|jugador|Sustantivo|Ocio|He is the best player on the team.
driver|conductor / chofer|Sustantivo|Viajes|Thank the bus driver.
chef|chef / cocinero|Sustantivo|Comida|The chef prepared a special dish.

# === SUSTANTIVOS: CASA Y OBJETOS COTIDIANOS ===
house|casa|Sustantivo|Casa|Welcome to our house!
home|hogar / casa|Sustantivo|Casa|I'm going home now.
room|habitación / cuarto|Sustantivo|Casa|Clean your room, please.
bedroom|dormitorio|Sustantivo|Casa|My bedroom has a big window.
kitchen|cocina|Sustantivo|Casa|Dad is in the kitchen.
bathroom|baño|Sustantivo|Casa|Where is the bathroom?
living room|sala de estar|Sustantivo|Casa|Let's watch TV in the living room.
garden|jardín|Sustantivo|Casa|We planted tomatoes in the garden.
door|puerta|Sustantivo|Casa|Please close the door.
window|ventana|Sustantivo|Casa|Open the window for fresh air.
wall|pared|Sustantivo|Casa|Hang the picture on the wall.
floor|suelo / piso|Sustantivo|Casa|Don't leave shoes on the floor.
roof|techo / tejado|Sustantivo|Casa|Rain is hitting the roof.
stairs|escaleras|Sustantivo|Casa|Be careful on the stairs.
table|mesa|Sustantivo|Casa|Dinner is on the table.
chair|silla|Sustantivo|Casa|Pull up a chair.
bed|cama|Sustantivo|Casa|Time to go to bed!
sofa|sofá / sillón|Sustantivo|Casa|The cat is sleeping on the sofa.
desk|escritorio|Sustantivo|Estudio|My laptop is on the desk.
lamp|lámpara|Sustantivo|Casa|Turn on the lamp.
light|luz|Sustantivo|Casa|Turn off the light when you leave.
mirror|espejo|Sustantivo|Casa|Look in the mirror.
clock|reloj (de pared)|Sustantivo|Tiempo|Look at the clock, it's late.
key|llave|Sustantivo|Casa|Have you seen my keys?
bag|bolsa / bolso|Sustantivo|Rutina|Put your snacks in the bag.
backpack|mochila|Sustantivo|Estudio|Pack your backpack for school.
wallet|cartera / billetera|Sustantivo|Dinero|Don't forget your wallet.
box|caja|Sustantivo|Casa|Open the box!
bottle|botella|Sustantivo|Comida|Bring a bottle of water.
cup|taza|Sustantivo|Comida|A cup of tea, please.
glass|vaso / vidrio|Sustantivo|Comida|Can I have a glass of milk?
plate|plato|Sustantivo|Comida|Put your plate in the sink.
bowl|tazón / bol|Sustantivo|Comida|A bowl of cereal.
spoon|cuchara|Sustantivo|Comida|I need a spoon for the soup.
fork|tenedor|Sustantivo|Comida|Pass me a fork, please.
knife|cuchillo|Sustantivo|Comida|Cut the bread with a knife.
towel|toalla|Sustantivo|Casa|Grab a clean towel.
soap|jabón|Sustantivo|Casa|Wash your hands with soap.
pillow|almohada|Sustantivo|Casa|This pillow is comfortable.
blanket|manta / cobija|Sustantivo|Casa|Bring a blanket, it's chilly.
clothes|ropa|Sustantivo|Rutina|Fold your clothes.
shirt|camisa / camiseta|Sustantivo|Rutina|I like your blue shirt.
pants|pantalones|Sustantivo|Rutina|These pants fit great.
jacket|chaqueta|Sustantivo|Rutina|Take a jacket, it might rain.
shoes|zapatos|Sustantivo|Rutina|Tie your shoes.
socks|calcetines / medias|Sustantivo|Rutina|Where is my other sock?
hat|sombrero / gorra|Sustantivo|Rutina|Wear a hat in the sun.
glasses|gafas / lentes|Sustantivo|Rutina|I can't find my glasses.
watch|reloj (de pulsera)|Sustantivo|Rutina|Nice watch!
umbrella|paraguas|Sustantivo|Naturaleza|Take an umbrella today.

# === SUSTANTIVOS: COMIDA Y BEBIDA ===
food|comida|Sustantivo|Comida|What is your favorite food?
water|agua|Sustantivo|Comida|Drink plenty of water.
breakfast|desayuno|Sustantivo|Comida|Breakfast is the first meal.
lunch|almuerzo / comida|Sustantivo|Comida|What are we having for lunch?
dinner|cena|Sustantivo|Comida|Dinner is at eight.
snack|merienda / bocadillo|Sustantivo|Comida|Let's grab a quick snack.
bread|pan|Sustantivo|Comida|Fresh bread smells amazing.
cheese|queso|Sustantivo|Comida|Extra cheese on the pizza!
egg|huevo|Sustantivo|Comida|I ate scrambled eggs.
milk|leche|Sustantivo|Comida|Do we have milk in the fridge?
coffee|café|Sustantivo|Comida|I need a cup of coffee.
tea|té|Sustantivo|Comida|Would you like green tea?
juice|jugo / zumo|Sustantivo|Comida|Fresh orange juice.
meat|carne|Sustantivo|Comida|We grilled some meat.
chicken|pollo|Sustantivo|Comida|Roast chicken with potatoes.
fish|pescado / pez|Sustantivo|Comida|Fish is very healthy.
rice|arroz|Sustantivo|Comida|Rice and beans.
pasta|pasta|Sustantivo|Comida|We're cooking pasta tonight.
salad|ensalada|Sustantivo|Comida|A fresh green salad.
soup|sopa|Sustantivo|Comida|Hot soup on a cold day.
fruit|fruta|Sustantivo|Comida|Eat more fruit!
apple|manzana|Sustantivo|Comida|An apple a day.
banana|plátano / banana|Sustantivo|Comida|Bananas give you energy.
tomato|tomate|Sustantivo|Comida|Fresh tomatoes for the sauce.
potato|patata / papa|Sustantivo|Comida|Baked potatoes.
vegetable|verdura / vegetal|Sustantivo|Comida|Eat your vegetables!
sugar|azúcar|Sustantivo|Comida|No sugar in my tea, please.
salt|sal|Sustantivo|Comida|Pass the salt, please.
cake|pastel / tarta|Sustantivo|Comida|Birthday cake!
ice cream|helado|Sustantivo|Comida|Let's get ice cream!
chocolate|chocolate|Sustantivo|Comida|Dark chocolate is my favorite.

# === SUSTANTIVOS: CUERPO Y SALUD ===
body|cuerpo|Sustantivo|Salud|Take care of your body.
head|cabeza|Sustantivo|Salud|My head hurts a little.
face|cara / rostro|Sustantivo|Salud|Wash your face in the morning.
eye|ojo|Sustantivo|Salud|Close your eyes and imagine.
ear|oreja / oído|Sustantivo|Salud|My ears popped on the plane.
nose|nariz|Sustantivo|Salud|My nose is cold.
mouth|boca|Sustantivo|Salud|Open your mouth.
tooth|diente (pl. teeth)|Sustantivo|Salud|Brush your teeth twice a day.
hand|mano|Sustantivo|Salud|Give me a hand with this.
finger|dedo|Sustantivo|Salud|Count on your fingers.
arm|brazo|Sustantivo|Salud|He broke his arm skiing.
leg|pierna|Sustantivo|Salud|My legs are tired from running.
foot|pie (pl. feet)|Sustantivo|Salud|My feet hurt after walking.
back|espalda|Sustantivo|Salud|Sit straight to protect your back.
heart|corazón|Sustantivo|Salud|My heart is beating fast!
health|salud|Sustantivo|Salud|Health is the most important thing.
medicine|medicina|Sustantivo|Salud|Take your medicine after eating.
pain|dolor|Sustantivo|Salud|No pain, no gain.
sleep|sueño / dormir|Sustantivo|Rutina|Get enough sleep tonight.

# === SUSTANTIVOS: CIUDAD, VIAJES Y LUGARES ===
world|mundo|Sustantivo|Viajes|I want to travel the world.
country|país / campo|Sustantivo|Viajes|Which country would you visit?
city|ciudad|Sustantivo|Ciudad|It is a lively city.
town|pueblo|Sustantivo|Ciudad|A quiet coastal town.
street|calle|Sustantivo|Ciudad|Look both ways before crossing the street.
road|carretera / camino|Sustantivo|Viajes|The road goes straight north.
place|lugar / sitio|Sustantivo|Viajes|This is my favorite place.
school|escuela / colegio|Sustantivo|Estudio|How was school today?
university|universidad|Sustantivo|Estudio|She goes to university.
office|oficina|Sustantivo|Trabajo|I work at the office on Tuesdays.
store|tienda (shop)|Sustantivo|Ciudad|Let's go to the grocery store.
market|mercado|Sustantivo|Ciudad|Fresh fruit at the market.
restaurant|restaurante|Sustantivo|Comida|We tried a new restaurant.
hotel|hotel|Sustantivo|Viajes|The hotel has a great pool.
hospital|hospital|Sustantivo|Salud|The hospital is five minutes away.
bank|banco|Sustantivo|Dinero|I need to go to the bank.
park|parque|Sustantivo|Ciudad|Let's walk the dog in the park.
beach|playa|Sustantivo|Viajes|We love going to the beach.
library|biblioteca|Sustantivo|Estudio|Quiet in the library!
museum|museo|Sustantivo|Ocio|We visited the science museum.
airport|aeropuerto|Sustantivo|Viajes|Arrive early at the airport.
station|estación|Sustantivo|Viajes|Meet me at the train station.
car|coche / auto|Sustantivo|Viajes|Get in the car!
bus|autobús|Sustantivo|Viajes|I take the bus to school.
train|tren|Sustantivo|Viajes|The train leaves at nine.
plane|avión|Sustantivo|Viajes|The plane landed on time.
bike|bicicleta|Sustantivo|Viajes|Let's ride our bikes!
boat|barco / bote|Sustantivo|Viajes|We rented a small boat.
ticket|boleto / entrada|Sustantivo|Viajes|Don't lose your ticket.
passport|pasaporte|Sustantivo|Viajes|Check your passport before flying.
map|mapa|Sustantivo|Viajes|Look at the map on your phone.
trip|viaje|Sustantivo|Viajes|Have a safe trip!

# === SUSTANTIVOS: TECNOLOGÍA, ESTUDIO Y TRABAJO ===
phone|teléfono / celular|Sustantivo|Tecnología|Where is my phone?
computer|computadora / ordenador|Sustantivo|Tecnología|Turn on the computer.
screen|pantalla|Sustantivo|Tecnología|Rest your eyes from the screen.
internet|internet|Sustantivo|Tecnología|The internet is fast today.
password|contraseña|Sustantivo|Tecnología|Enter the family password.
message|mensaje|Sustantivo|Tecnología|Send me a message when you arrive.
email|correo electrónico|Sustantivo|Tecnología|I got an email from school.
photo|foto / fotografía|Sustantivo|Tecnología|Let's take a family photo!
video|video|Sustantivo|Tecnología|Watch this funny video.
app|aplicación|Sustantivo|Tecnología|We built our own English app!
game|juego / partido|Sustantivo|Ocio|Who wants to play a game?
movie|película|Sustantivo|Ocio|What movie should we watch?
music|música|Sustantivo|Ocio|Turn up the music!
song|canción|Sustantivo|Ocio|I love this song.
book|libro|Sustantivo|Estudio|I'm reading a great book.
story|historia / cuento|Sustantivo|Ocio|Tell us a story!
word|palabra|Sustantivo|Estudio|Learn five new words a day.
sentence|oración / frase|Sustantivo|Estudio|Build a sentence in English.
language|idioma / lenguaje|Sustantivo|Estudio|Learning a language opens doors.
question|pregunta|Sustantivo|Estudio|Ask any question you have.
answer|respuesta|Sustantivo|Estudio|Good answer!
idea|idea|Sustantivo|Mente|That's a brilliant idea!
problem|problema|Sustantivo|Trabajo|No problem at all.
solution|solución|Sustantivo|Trabajo|Let's find a solution together.
plan|plan|Sustantivo|Tiempo|What's the plan for today?
goal|meta / objetivo / gol|Sustantivo|Estudio|Our goal is to speak fluently.
mistake|error / equivocación|Sustantivo|Estudio|Mistakes help you learn.
homework|tarea (escolar)|Sustantivo|Estudio|Finish your homework first.
exam|examen (test)|Sustantivo|Estudio|Good luck on your exam!
class|clase|Sustantivo|Estudio|What time is your class?
job|trabajo / empleo|Sustantivo|Trabajo|She loves her new job.
work|trabajo|Sustantivo|Trabajo|Hard work pays off.
money|dinero|Sustantivo|Dinero|Save some money every month.
price|precio|Sustantivo|Dinero|What is the price of this?
number|número|Sustantivo|Estudio|What is your phone number?
name|nombre|Sustantivo|Esenciales|Nice to meet you, my name is...
thing|cosa|Sustantivo|Esenciales|One thing at a time.
way|camino / manera / forma|Sustantivo|Esenciales|This is the best way to learn.
life|vida|Sustantivo|Esenciales|Enjoy life!
love|amor|Sustantivo|Emociones|Family love is everything.
dream|sueño|Sustantivo|Mente|Follow your dreams.
truth|verdad|Sustantivo|Comunicación|Tell the truth.
reason|razón / motivo|Sustantivo|Mente|What is the reason?
choice|elección / opción|Sustantivo|Mente|Good choice!
chance|oportunidad / probabilidad|Sustantivo|Esenciales|Give it a chance!
habit|hábito|Sustantivo|Rutina|Reading daily is a great habit.
skill|habilidad|Sustantivo|Estudio|Speaking English is a useful skill.

# === SUSTANTIVOS: NATURALEZA Y ANIMALES ===
nature|naturaleza|Sustantivo|Naturaleza|We love spending time in nature.
sun|sol|Sustantivo|Naturaleza|The sun is shining!
moon|luna|Sustantivo|Naturaleza|Look at the full moon.
star|estrella|Sustantivo|Naturaleza|The sky is full of stars.
sky|cielo|Sustantivo|Naturaleza|A clear blue sky.
cloud|nube|Sustantivo|Naturaleza|White clouds in the sky.
rain|lluvia|Sustantivo|Naturaleza|I love the sound of rain.
wind|viento|Sustantivo|Naturaleza|The wind is strong today.
snow|nieve|Sustantivo|Naturaleza|Let's build a snowman in the snow.
weather|clima / tiempo|Sustantivo|Naturaleza|How is the weather today?
tree|árbol|Sustantivo|Naturaleza|Sit under the tree.
flower|flor|Sustantivo|Naturaleza|Those flowers smell nice.
mountain|montaña|Sustantivo|Naturaleza|We hiked up the mountain.
river|río|Sustantivo|Naturaleza|The river flows to the sea.
sea|mar (ocean = océano)|Sustantivo|Naturaleza|Swimming in the sea.
fire|fuego|Sustantivo|Naturaleza|Sit around the campfire.
earth|tierra / planeta Tierra|Sustantivo|Naturaleza|Protect planet Earth.
animal|animal|Sustantivo|Naturaleza|What is your favorite animal?
dog|perro|Sustantivo|Naturaleza|The dog wants to go for a walk.
cat|gato|Sustantivo|Naturaleza|Our cat sleeps all day.
bird|pájaro / ave|Sustantivo|Naturaleza|Birds are singing outside.
horse|caballo|Sustantivo|Naturaleza|She learned to ride a horse.

# === EXPRESIONES COTIDIANAS IMPRESCINDIBLES ===
hello|hola (hi)|Expresión|Comunicación|Hello! How are you?
goodbye|adiós (bye)|Expresión|Comunicación|Goodbye, see you tomorrow!
please|por favor|Expresión|Comunicación|Pass the water, please.
thank you|gracias (thanks)|Expresión|Comunicación|Thank you so much!
you're welcome|de nada|Expresión|Comunicación|Thanks! — You're welcome.
sorry|lo siento / perdón|Expresión|Comunicación|Sorry I'm late!
excuse me|disculpa / con permiso|Expresión|Comunicación|Excuse me, where is the exit?
of course|por supuesto / claro|Expresión|Comunicación|Can you help me? — Of course!
no problem|no hay problema|Expresión|Comunicación|Thanks for waiting! — No problem.
see you later|nos vemos luego|Expresión|Comunicación|Gotta go, see you later!
good morning|buenos días|Expresión|Comunicación|Good morning, everyone!
good afternoon|buenas tardes|Expresión|Comunicación|Good afternoon!
good night|buenas noches|Expresión|Comunicación|Good night, sweet dreams.
how are you?|¿cómo estás?|Expresión|Comunicación|Hi! How are you doing?
I'm fine|estoy bien|Expresión|Comunicación|I'm fine, thanks!
what's up?|¿qué tal? / ¿qué pasa?|Expresión|Comunicación|Hey, what's up?
sounds good|me parece bien / suena bien|Expresión|Comunicación|Pizza tonight? — Sounds good!
it's up to you|como tú quieras / depende de ti|Expresión|Comunicación|Movie or game? — It's up to you.
by the way|por cierto|Expresión|Comunicación|By the way, did you call grandma?
for example|por ejemplo|Expresión|Comunicación|I like sports, for example soccer.
in fact|de hecho|Expresión|Comunicación|In fact, it's easier than it looks.
at least|al menos / por lo menos|Expresión|Comunicación|Practice at least 10 minutes a day.
as soon as possible|lo antes posible (ASAP)|Expresión|Comunicación|Let me know as soon as possible.
never mind|no importa / olvídalo|Expresión|Comunicación|Never mind, I found it!
make sense|tener sentido|Expresión|Comunicación|Does that make sense?
take care|cuídate|Expresión|Comunicación|Bye! Take care!
good luck|buena suerte|Expresión|Comunicación|Good luck on your test!
congratulations|felicidades / enhorabuena|Expresión|Comunicación|Congratulations on finishing!
I agree|estoy de acuerdo|Expresión|Comunicación|I totally agree with you.
I don't mind|no me importa|Expresión|Comunicación|I don't mind waiting a bit.
`;

function buildVocabSeed() {
  const seen = new Set();
  const list = [];
  let rank = 1;

  const lines = VOCAB_RAW.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const [word, spanish, wordType = 'Sustantivo', category = 'General', exampleEn = ''] = line
      .split('|')
      .map((s) => s.trim());
    if (!word || !spanish) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    list.push({
      word,
      spanish,
      wordType,
      category,
      icon: TYPE_ICONS[wordType] || '📘',
      exampleEn,
      rankOrder: rank++,
    });
  }

  return list;
}

export const VOCAB_SEED = buildVocabSeed();
