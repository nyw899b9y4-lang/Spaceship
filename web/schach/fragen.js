// Fragekarten: wer eine Figur schlägt, löst eine Frage für beide aus. Je wertvoller die Figur, desto tiefer.
export const FRAGEN = {
  leicht: [
    'Was hat dich heute zum Lachen gebracht?', 'Welches Lied passt gerade zu dir?', 'Süß oder salzig, und warum hat der andere unrecht?', 'Was war heute das Schönste, das du gesehen hast?',
    'Welches Tier wärst du auf diesem Schachbrett?', 'Was isst du heimlich direkt aus der Packung?', 'Welches Wort magst du einfach, weil es schön klingt?', 'Was wäre dein Name als Superheld?',
    'Welchen Geruch verbindest du mit Zuhause?', 'Was hast du zuletzt zum ersten Mal gemacht?', 'Welchen Film kannst du immer wieder sehen?', 'Frühstück im Bett: Was liegt auf dem Tablett?',
    'Welche kleine Sache macht jeden Tag besser?', 'Was kannst du überraschend gut?', 'Welche Farbe hat der heutige Abend?', 'Was würdest du Bruno kochen?',
    'Welchen Ort in deiner Stadt sollte jeder kennen?', 'Worüber kannst du dich herrlich unnötig aufregen?', '¿Cuál es tu palabra favorita en español? || Was ist dein Lieblingswort auf Spanisch?', '¿Qué te hace sonreír? || Was bringt dich zum Lächeln?',
  ],
  mittel: [
    'Welcher Moment von uns ist dir besonders im Kopf geblieben?', 'Was sollten wir unbedingt einmal zusammen ausprobieren?', 'Wann hast du dich zuletzt richtig mutig gefühlt?', 'Was hast du als Kind geglaubt, das nicht stimmte?',
    'Wofür würdest du nachts um drei aufstehen?', 'Was möchtest du in einem Jahr können?', 'Welche Eigenschaft bewunderst du am anderen?', 'Was war dein bester Fehler?',
    'Wie sieht ein perfekter freier Tag zu zweit aus?', 'Welche Geschichte erzählt deine Familie immer wieder über dich?', 'Was entspannt dich sofort?', 'Was hast du am anderen erst spät entdeckt?',
    'Wenn wir morgen losfahren könnten: Meer, Berge oder Stadt?', 'Was würdest du gern öfter hören?', 'Welchen Rat würdest du deinem jüngeren Ich geben?', '¿Qué viaje sueñas con hacer? || Von welcher Reise träumst du?',
  ],
  tief: [
    'Wobei fühlst du dich ganz bei dir?', 'Was wünschst du dir für uns im neuen Jahr?', 'Wann hast du dich vom anderen besonders verstanden gefühlt?', 'Wohin würdest du morgen mit mir fahren, wenn alles möglich wäre?',
    'Was traust du dem anderen zu, das er sich selbst noch nicht zutraut?', 'Wofür bist du heute dankbar?', 'Welcher Traum wartet schon lange auf dich?', '¿Qué es para ti un hogar? || Was bedeutet für dich ein Zuhause?',
  ],
};
export const stufe = p => (p === 'p' ? 'leicht' : p === 'q' ? 'tief' : 'mittel');
