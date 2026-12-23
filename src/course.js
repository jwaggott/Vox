import { notes, situations } from "./language-notes.js";
import { expandedGroups, expandedLessonNames } from "./expanded-course.js";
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
// Append new units so existing lesson IDs and saved progress keep their meaning.
groups.push([
  "introductions",
  "Introduce yourself",
  "Ask someone’s name, introduce yourself and respond politely.",
  [
    ["ask-name", "What is your name?", "¿Cómo te llamas?", "Comment tu t’appelles ?"],
    ["my-name", "My name is Alex", "Me llamo Alex", "Je m’appelle Alex"],
    ["nice-meeting", "Nice to meet you", "Mucho gusto", "Enchanté"],
    ["how-are-you", "How are you?", "¿Cómo estás?", "Comment ça va ?"],
    ["doing-well", "I’m well, thank you", "Estoy bien, gracias", "Je vais bien, merci"],
    ["and-you", "And you?", "¿Y tú?", "Et toi ?"],
  ],
]);

const usageNotes = {
  hello: "Bonjour is a daytime greeting. Hola works throughout the day. English hello is neutral; hi is more casual.",
  thanks: "Use this after someone helps you or offers you something. Thank you and thanks have the same basic meaning.",
  please: "S’il vous plaît is polite or plural French. S’il te plaît is for one person you address informally.",
  "ask-name": "This asks for the other person’s name. Cómo te llamas and comment tu t’appelles use an informal form for one person.",
  "my-name": "Use this to give your own name. Replace Alex with your name. Spanish me llamo and French je m’appelle mean ‘I’m called’.",
  "nice-meeting": "Say this after introductions. French enchanté is the masculine written form; enchantée is the feminine form. They sound alike.",
  "how-are-you": "Use this to ask how someone is doing. Spanish estás comes from estar, used here for someone’s current condition.",
  "doing-well": "This answers ‘How are you?’ French uses je vais bien, literally ‘I go well’. Spanish estoy bien describes how you feel.",
  "and-you": "Ask this after answering a question to invite the other person to answer too. Tú and toi are informal singular forms.",
};
export function usageNote(word, language = "en") {
  if (word.id === "please") return {
    es: "Por favor makes a request polite: un café, por favor. It stays the same regardless of who you address.",
    fr: "S’il vous plaît is polite or plural. S’il te plaît addresses one person informally.",
    en: "Please makes a request polite: a coffee, please. It can also appear before a request: please help me.",
  }[language] || "";
  return notes[language]?.[word.unit] || "";
}
export function lessonNote(unit, language) { return notes[language]?.[unit] || ""; }


groups.push(...expandedGroups);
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
  ["Names and introductions", "Ask how someone is"],
  ...expandedLessonNames,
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
  if (word.id === "nice-meeting" && lang === "fr") variants.push("enchantée");
  if (word.id === "ask-name" && lang === "en") variants.push("what’s your name", "what is your name");
  if (word.id === "doing-well" && lang === "en") variants.push("I am well, thank you", "I’m fine, thank you");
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
      context: situations[w.id] || "",
      options: choices(w, to).map((v) => v.id),
    })),
    ...shuffle(lesson.words).map((w) => ({ word: w.id, type: "type", produce: true })),
  ];
}

// Chapter presentation is separate from stable lesson IDs and saved unit indices.
export const chapters = [
  { title: "People and first words", goal: "Greet people and talk about the people around you.", units: [0, 1] },
  { title: "Food and getting around", goal: "Name food, order a drink and find your way.", units: [2, 3] },
  { title: "Your world", goal: "Talk about everyday life, time and introductions.", units: [4, 5, 6] },
  { title: "Keep a conversation going", goal: "Ask for help, describe routines and arrange plans.", units: [7, 8, 9] },
  { title: "Stories, opinions and possibilities", goal: "Describe past events, give reasons and explore hypothetical choices.", units: [10, 11, 12] },
];

export const teachingNotes = [
  "Start a short exchange with a greeting, then thank the other person. French bonjour is a daytime greeting; Spanish hola works throughout the day.",
  "Learn nouns with their articles. French un and une and Spanish un and una give useful clues about grammatical gender; this does not always describe a person’s gender.",
  "Requests often use a short noun phrase followed by please. French du, de la and de l’ express an unspecified amount; Spanish often uses the noun directly.",
  "Learn a complete question such as où est la gare or dónde está la estación. Replace the destination to reuse the pattern.",
  "A sentence usually needs a verb. French normally states the subject; Spanish verb endings can identify the subject without a separate pronoun.",
  "Time expressions anchor a conversation. Spanish mañana means tomorrow, while la mañana means the morning. Context and the article distinguish them.",
  "Ask the other person’s name, give your own, then respond politely. French tu and Spanish tú address one person informally.",
  "Use a repair phrase when communication breaks down. French ne … pas surrounds a conjugated verb; Spanish no normally comes before it.",
  "Present-tense verbs describe routines. Spanish no comes before the verb. Standard French negation surrounds the verb with ne and pas.",
  "For intentions, Spanish ir a and French aller can be followed by an infinitive. Tengo que and je dois express obligation.",
  "Completed past events use different verb forms. French passé composé commonly uses avoir plus a past participle; movement verbs such as partir can use être. Examples here include masculine forms.",
  "Give a claim and then a reason. Spanish porque and French parce que introduce reasons. Contrast markers help introduce a different viewpoint.",
  "Hypothetical statements use coordinated verb forms. French si j’avais … je voyagerais pairs an imperfect condition with a conditional result. Spanish si tuviera … viajaría uses an imperfect subjunctive condition.",
];
