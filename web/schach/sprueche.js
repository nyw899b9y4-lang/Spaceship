// Was Bruno sagt. {a} = wer gezogen hat, {b} = Gegenüber
export const JOKES = [
  'Ich spiele gern Blitzschach. Eine Partie dauert bei mir nur drei Wochen.',
  'Warum parkt der Springer so schlecht ein? Er biegt am Ende immer noch mal ab.',
  'Mein Arzt sagt, ich brauche mehr Bewegung. Ich habe mich dann umgedreht.',
  'Der König und ich verstehen uns. Ein Feld am Tag reicht völlig.',
  'Wie nennt man einen müden Läufer? Geher.',
  'Rochade heißt: Der König zieht um, und der Turm schleppt die Kisten.',
  'Ich wollte früh aufstehen. Jetzt ist es Abend. Knapp daneben.',
  'Jazz ist wie Schach: Wer den Faden verliert, nennt es Improvisation.',
  'Sagt die Dame zum König: Ich mache hier alles, und du gehst einen Schritt.',
  'Warum schauen Bauern nie zurück? Sie dürfen ja doch nur nach vorn.',
  'Treffen sich zwei Läufer. Nein, tun sie nicht. Falsche Farbe.',
  'Der Turm hat gekündigt. Er sagt, er kommt immer nur geradeaus voran.',
  'Mein Tee ist kalt. Dabei habe ich ihn erst gestern gemacht.',
  'Ich habe einen Plan für heute. Er liegt schon.',
];
export const LINES = {
  start: ['Neue Partie. Schön gemütlich, ja?', 'Frisches Brett. Ich hole mir noch einen Tee. Später.'],
  hello: ['Na, ihr zwei? Macht es euch bequem. Ich sitze schon.'],
  p: ['Ein Bauer weniger. Kein Grund zur Eile.', '{a} nascht einen Bauern. Wohl bekomm’s.'],
  n: ['Der Springer macht Feierabend. Verdient.', '{a} holt sich das Pferd. Ganz entspannt.'],
  b: ['Der Läufer darf sich hinlegen. Beneidenswert.', 'Läufer weg. {b}, tief durchatmen.'],
  r: ['Ein Turm fällt um. Ich kenne das Gefühl.', '{a} macht den Turm zum Bungalow.'],
  q: ['Oh. Die Dame. Da setze ich mal kurz die Tasse ab.', 'Die Dame geht. Und ich dachte, das wird ein ruhiger Abend.'],
  check: ['Schach. {b}, dein König müsste mal aufstehen.', 'Schach. Nur keine Hektik.', 'Hm, Schach. Das würde mich jetzt wach machen.'],
  castle: ['Rochade. Der König macht es sich gemütlich. Guter Mann.', 'Burg gebaut, Füße hoch.'],
  promo: ['Vom Bauern zum Star. Mir wäre das zu viel Arbeit.', 'So weit gelaufen. Respekt. Setz dich.'],
  mate: ['Schachmatt. {a} gewinnt. {b}, komm, setz dich zu mir.', 'Matt. Glückwunsch, {a}. {b}, das war richtig schön gespielt.'],
  draw: ['Remis. Alle haben recht. So mag ich das.', 'Unentschieden. Perfekt, dann streitet keiner.'],
  resign: ['Aufgegeben. Auch Ausruhen ist eine Kunst.', 'Na dann. Noch eine Runde, oder erst mal Tee?'],
  undo: ['Ich habe nichts gesehen. Ich hatte die Augen zu.', 'Zurück auf Anfang. Kein Stress.'],
  // Bruno hält zum Schwächeren: {a} liegt hinten, {b} liegt vorn
  under: ['Kopf hoch, {a}. Ich sitze ganz auf deiner Seite. Wörtlich.', '{b}, sei nett. {a} und ich sind heute ein Team.', 'Weniger Figuren, mehr Beinfreiheit. Gut so, {a}.', 'Ich drücke {a} alle Krallen. Es sind sechs.', '{a}, die besten Comebacks fangen genau so an.', 'Ganz ruhig, {a}. {b} wird bestimmt gleich müde. Ich kenne das.'],
  cheer: ['Ja, {a}! Genau so. Ich wäre fast aufgestanden.', 'Ha! {a} ist wieder da. {b}, warm anziehen.', 'Das war {a}! Mein Tee ist vor Freude übergeschwappt.'],
  console: ['He, {b}, lass {a} auch noch ein paar Figuren.', 'Autsch. {a}, komm, wir atmen einmal zusammen durch.', '{b}, musste das sein? Ich habe {a} gerade so schön beruhigt.'],
  even: ['Ausgeglichen. Da kann ich mich gar nicht entscheiden, zu wem ich halte.', 'Alles offen. Ich lehne mich zurück. Noch weiter.'],
  quiet: ['{a} macht es spannend. Ich blinzle extra langsam.', 'Schöner Zug, {a}. Glaube ich. Ich hatte ein Auge zu.', 'Aha. {a} hat einen Plan. Ich hatte auch mal einen.', '{b}, lass dir Zeit. Wirklich. Nimm dir ganz viel Zeit.', 'Interessant. Das hätte ich morgen auch gezogen.', '{a} schiebt, {b} grübelt, ich trinke Tee. Gute Aufteilung.'],
};
// Vorschläge mit Knopf, {s} = Sendername
export const TIPS = {
  on: ['Ganz schön still hier. Schalte mal das Jazzradio an.', 'Mit etwas Jazz denkt es sich leichter. Soll ich?'],
  swap: ['Ich drehe mal am Radio. Jetzt kommt {s}.', 'Zeit für etwas anderes. Ich schalte um auf {s}.'],
  cam: ['Ich würde euch gern sehen. Magst du deine Kamera einschalten?'],
  pose: [
    '{a}, setz dich mal gerade hin. Denk an deinen Physiotherapeuten.',
    '{a}, Schultern runter, Rücken lang. So wie ich. Also, anders als ich.',
    'Kleine Haltungskontrolle. {a}, Kopf hoch, dein König macht es auch.',
    '{a}, rück ein Stück vom Bildschirm weg. Die Figuren beißen nicht.',
    '{a}, einmal strecken bitte. Ich schaue zu und bin stolz.',
    '{a}, du sitzt wie ein Springer. Ein Turm wäre besser. Schön gerade.',
  ],
  chat: ['Ihr seid so leise. Schreib doch mal etwas Nettes in den Chat.'],
};
