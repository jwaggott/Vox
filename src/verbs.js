export const verbCourses = {
 es: { title: "Spanish present tense", lesson: "For regular verbs, remove -ar, -er or -ir and add the ending for the subject. Hablar becomes hablo for yo. Common verbs such as ser and tener have irregular forms. Spanish often omits subject pronouns because the verb ending identifies the subject. Tú is informal singular; usted uses the él/ella form. This set uses ustedes for plural you.", subjects: ["yo", "tú", "él / ella / usted", "nosotros / nosotras", "ustedes / ellos / ellas"], verbs: [
  ["hablar", "to speak", ["hablo", "hablas", "habla", "hablamos", "hablan"]],
  ["comer", "to eat", ["como", "comes", "come", "comemos", "comen"]],
  ["vivir", "to live", ["vivo", "vives", "vive", "vivimos", "viven"]],
  ["ser", "to be", ["soy", "eres", "es", "somos", "son"]],
  ["tener", "to have", ["tengo", "tienes", "tiene", "tenemos", "tienen"]],
 ] },
 fr: { title: "French present tense", lesson: "For regular -er verbs, remove -er and add -e, -es, -e, -ons, -ez or -ent. French usually includes a subject pronoun. Être and avoir are irregular. Je becomes j’ before a vowel. Many written endings sound alike, so practise both spelling and pronunciation.", subjects: ["je / j’", "tu", "il / elle / on", "nous", "vous", "ils / elles"], verbs: [
  ["parler", "to speak", ["parle", "parles", "parle", "parlons", "parlez", "parlent"]],
  ["aimer", "to like", ["aime", "aimes", "aime", "aimons", "aimez", "aiment"]],
  ["finir", "to finish", ["finis", "finis", "finit", "finissons", "finissez", "finissent"]],
  ["être", "to be", ["suis", "es", "est", "sommes", "êtes", "sont"]],
  ["avoir", "to have", ["ai", "as", "a", "avons", "avez", "ont"]],
 ] },
 en: { title: "English present tense", lesson: "Most present-simple verbs use the base form, adding -s for he, she and it. Have becomes has. Be is irregular: I am, you are, he/she/it is. Use do or does to form most questions and negatives, followed by the base verb.", subjects: ["I", "you", "he / she / it", "we", "they"], verbs: [
  ["speak", "to speak", ["speak", "speak", "speaks", "speak", "speak"]],
  ["eat", "to eat", ["eat", "eat", "eats", "eat", "eat"]],
  ["live", "to live", ["live", "live", "lives", "live", "live"]],
  ["be", "to be", ["am", "are", "is", "are", "are"]],
  ["have", "to have", ["have", "have", "has", "have", "have"]],
 ] },
};
export function verbAnswerMatches(answer, expected) {
 return answer.trim().normalize('NFC').toLocaleLowerCase() === expected.normalize('NFC').toLocaleLowerCase();
}

export function restoreVerbPractice(saved, language) {
 const data=verbCourses[language];
 if (!data || !saved || saved.language!==language || !Array.isArray(saved.items) || saved.items.length<1 || saved.items.length>10) return null;
 const items=[];
 for (const item of saved.items) {
  if (!item || !data.verbs.some(([verb,,forms])=>verb===item.verb && forms.some((answer,index)=>answer===item.answer && data.subjects[index]===item.subject))) return null;
  items.push({verb:item.verb,answer:item.answer,subject:item.subject});
 }
 if (new Set(items.map(item=>JSON.stringify([item.verb,item.subject]))).size!==items.length) return null;
 const feedback=saved.feedback;
 if (!Number.isInteger(saved.index) || saved.index<0 || saved.index>items.length || !Number.isInteger(saved.correct) || saved.correct<0 || saved.correct>Math.min(items.length,saved.index+(feedback?1:0)) || feedback && (typeof feedback.ok!=='boolean'||saved.index===items.length)) return null;
 const missed=Array.isArray(saved.missed)?[...new Set(saved.missed.filter(index=>Number.isInteger(index)&&index>=0&&index<items.length&&index<=saved.index))]:[];
 return {language,items,index:saved.index,correct:saved.correct,feedback:feedback?{ok:feedback.ok}:null,missed};
}
