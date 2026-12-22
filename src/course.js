export const languages = {
  en: { name: "English", native: "English", locale: "en-GB", mark: "EN" },
  es: { name: "Spanish", native: "Español", locale: "es-ES", mark: "ES" },
  fr: { name: "French", native: "Français", locale: "fr-FR", mark: "FR" },
};
// Original introductory content. Each row is a concept, not a machine translation request.
const groups = [
  [
    "greetings",
    "Hello, world",
    "Greet someone and be polite.",
    [
      ["hello", "hello", "hola", "bonjour"],
      ["goodbye", "goodbye", "adiós", "au revoir"],
      ["thanks", "thank you", "gracias", "merci"],
      ["please", "please", "por favor", "s’il vous plaît"],
      ["yes", "yes", "sí", "oui"],
      ["no", "no", "no", "non"],
    ],
  ],
  [
    "people",
    "Meet the people",
    "Talk about the people around you.",
    [
      ["friend", "a friend", "un amigo", "un ami"],
      ["family", "the family", "la familia", "la famille"],
      ["woman", "a woman", "una mujer", "une femme"],
      ["man", "a man", "un hombre", "un homme"],
      ["child", "a child", "un niño", "un enfant"],
      ["teacher", "a teacher", "un profesor", "un professeur"],
    ],
  ],
  [
    "food",
    "At the table",
    "Order a drink and something to eat.",
    [
      ["water", "water", "agua", "de l’eau"],
      ["bread", "bread", "pan", "du pain"],
      ["apple", "an apple", "una manzana", "une pomme"],
      ["coffee", "a coffee", "un café", "un café"],
      ["milk", "milk", "leche", "du lait"],
      ["rice", "rice", "arroz", "du riz"],
    ],
  ],
  [
    "travel",
    "Out and about",
    "Find your way around a new place.",
    [
      ["station", "the station", "la estación", "la gare"],
      ["ticket", "a ticket", "un billete", "un billet"],
      ["street", "the street", "la calle", "la rue"],
      ["hotel", "the hotel", "el hotel", "l’hôtel"],
      ["train", "the train", "el tren", "le train"],
      ["airport", "the airport", "el aeropuerto", "l’aéroport"],
    ],
  ],
  [
    "everyday",
    "Your everyday",
    "Name the things in your day.",
    [
      ["house", "the house", "la casa", "la maison"],
      ["book", "a book", "un libro", "un livre"],
      ["school", "the school", "la escuela", "l’école"],
      ["work", "work", "el trabajo", "le travail"],
      ["music", "music", "la música", "la musique"],
      ["garden", "the garden", "el jardín", "le jardin"],
    ],
  ],
  [
    "time",
    "Make a plan",
    "Talk about when things happen.",
    [
      ["today", "today", "hoy", "aujourd’hui"],
      ["tomorrow", "tomorrow", "mañana", "demain"],
      ["morning", "the morning", "la mañana", "le matin"],
      ["evening", "the evening", "la tarde", "le soir"],
      ["week", "a week", "una semana", "une semaine"],
      ["now", "now", "ahora", "maintenant"],
    ],
  ],
];
export const units = groups.map(([id, title, description, rows], unit) => ({
  id,
  title,
  description,
  words: rows.map(([id, en, es, fr]) => ({ id, en, es, fr, unit })),
}));
export const words = units.flatMap((u) => u.words);
const lessonNames = [
  ["Greetings and thanks", "Yes, no and please"],
  ["Friends and family", "People you meet"],
  ["A bite to eat", "Coffee, milk and rice"],
  ["Find your way", "Hotels and transport"],
  ["Home and school", "Work and play"],
  ["Today and tomorrow", "Morning to evening"],
];
export const lessons = units.flatMap((u, unit) =>
  [0, 1].map((part) => ({
    id: u.id + "-" + part,
    unit,
    part,
    title: lessonNames[unit][part],
    description:
      part === 0 ? u.description : "Practise another three useful expressions.",
    words: part === 0 ? u.words.slice(0, 3) : u.words.slice(3),
  })),
);
export const sentences = [
  {
    unit: 0,
    en: "Hello and thank you",
    es: "Hola y gracias",
    fr: "Bonjour et merci",
    note: "A greeting and a thank-you are a useful place to start.",
  },
  {
    unit: 0,
    en: "Yes please",
    es: "Sí por favor",
    fr: "Oui s’il vous plaît",
    note: "French uses several words for the polite expression “please”.",
  },
  {
    unit: 0,
    en: "No thank you",
    es: "No gracias",
    fr: "Non merci",
    note: "Use this expression to decline something politely.",
  },
  {
    unit: 1,
    en: "She is a teacher",
    es: "Ella es profesora",
    fr: "Elle est professeure",
    note: "Spanish often leaves out the article before a profession after ser.",
  },
  {
    unit: 1,
    en: "He is a friend",
    es: "Él es un amigo",
    fr: "Il est un ami",
    note: "These sentences describe one male friend.",
  },
  {
    unit: 2,
    en: "A coffee please",
    es: "Un café por favor",
    fr: "Un café s’il vous plaît",
    note: "This is a polite way to order a coffee.",
  },
  {
    unit: 2,
    en: "I eat an apple",
    es: "Como una manzana",
    fr: "Je mange une pomme",
    note: "Spanish como already tells you the subject is “I”.",
  },
  {
    unit: 3,
    en: "Where is the station",
    es: "Dónde está la estación",
    fr: "Où est la gare",
    note: "These are question phrases; punctuation is omitted in the word tiles.",
  },
  {
    unit: 3,
    en: "I have a ticket",
    es: "Tengo un billete",
    fr: "J’ai un billet",
    note: "The French words je and ai combine into j’ai.",
  },
  {
    unit: 4,
    en: "I read a book",
    es: "Leo un libro",
    fr: "Je lis un livre",
    note: "The verb form changes with the person doing the action.",
  },
  {
    unit: 4,
    en: "I like music",
    es: "Me gusta la música",
    fr: "J’aime la musique",
    note: "Spanish gustar follows a different pattern: the music is pleasing to me.",
  },
  {
    unit: 5,
    en: "See you tomorrow",
    es: "Hasta mañana",
    fr: "À demain",
    note: "Useful expressions do not always translate word for word.",
  },
];
export function pairKey(from, to) {
  if (!languages[from] || !languages[to] || from === to)
    throw Error("Choose two different languages.");
  return from + "-" + to;
}
export function normalize(text) {
  return String(text)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
export function answers(word, lang) {
  const value = word[lang];
  const variants = [value];
  if (lang === "en") {
    if (word.id === "hello") variants.push("hi");
    if (word.id === "thanks") variants.push("thanks");
    if (word.id === "goodbye") variants.push("bye");
  }
  if (lang === "en") variants.push(value.replace(/^(a |an |the )/, ""));
  if (lang === "fr" && word.id === "please") variants.push("s’il te plaît");
  if (lang === "es" && word.id === "ticket") variants.push("un boleto");
  return variants;
}
export function isCorrect(answer, word, lang) {
  return answers(word, lang).some((v) => normalize(v) === normalize(answer));
}
export function shuffle(items, random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function choices(word, lang, pool = words, random = Math.random) {
  const other = shuffle(
    pool.filter((w) => w.id !== word.id && w[lang] !== word[lang]),
    random,
  ).slice(0, 3);
  return shuffle([word, ...other], random);
}
export function questions(lesson, from, to) {
  pairKey(from, to);
  return [
    ...lesson.words.map((w) => ({
      word: w.id,
      type: "choice",
      options: choices(w, to).map((v) => v.id),
    })),
    ...shuffle(lesson.words).map((w) => ({ word: w.id, type: "type" })),
  ];
}
