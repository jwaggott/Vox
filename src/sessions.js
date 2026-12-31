import {pairKey,lessons,chapters,words,sentences,sentenceTokens} from "./course.js";

const unique = values => new Set(values).size === values.length;

export function validSession(s) {
  if (!s || !Number.isInteger(s.index) || s.index < 0 || !Number.isInteger(s.correct) || s.correct < 0) return false;
  try {
    pairKey(s.from, s.to);
    if (["lesson", "assessment", "review"].includes(s.mode))
      return (
        (s.mode === "review" ? true : s.mode === "assessment" ? Number.isInteger(s.chapterIndex) && chapters[s.chapterIndex] : lessons.some((l) => l.id === s.lessonId)) &&
        (s.answer===undefined||typeof s.answer==='string'&&s.answer.length<=300) &&
        (s.placement===undefined || typeof s.placement==='boolean') &&
        (!s.placement || s.mode==='assessment' && new Set(s.questions?.map(q=>q.word)).size===12 && s.questions.every(q=>q.type==='type' && q.produce===true && chapters[s.chapterIndex].units.includes(words.find(word=>word.id===q.word)?.unit))) &&
        Array.isArray(s.questions) &&
        (s.mode === "review" ? [2,4,6].includes(s.questions.length) : s.questions.length === (s.mode === "assessment" ? 12 : 6)) &&
        s.questions.every(
          (q) =>
            words.some((w) => w.id === q.word) &&
            ["choice", "type"].includes(q.type) &&
            (q.type !== "choice" ||
              (Array.isArray(q.options) && q.options.length === 4 && new Set(q.options).size === 4 &&
                q.options.includes(q.word) &&
                q.options.every((id) => words.some((w) => w.id === id)))),
        ) &&
        s.index <= s.questions.length &&
        s.correct <= s.questions.length &&
        s.correct <= s.index + (s.feedback ? 1 : 0) &&
        (s.index < s.questions.length || Boolean(s.result)) &&
        (!s.result || (s.index === s.questions.length && typeof s.result.passed === "boolean" && s.result.correct === s.correct && s.result.total === s.questions.length && Number.isInteger(s.result.xp) && s.result.xp >= 0))
      );
    if (s.mode === "pairs")
      return (
        Array.isArray(s.ids) &&
        s.ids.length === 5 && unique(s.ids) &&
        s.ids.every((id) => words.some((w) => w.id === id)) &&
        Array.isArray(s.right) &&
        Array.isArray(s.matched) &&
        s.right.length === 5 && unique(s.right) && unique(s.matched) &&
        s.right.every((id) => s.ids.includes(id)) &&
        s.matched.every((id) => s.ids.includes(id))
      );
    if (s.mode === "sentence")
      return (
        (s.chapterFocus===undefined||Number.isInteger(s.chapterFocus)&&chapters[s.chapterFocus]&&s.ids?.every(index=>chapters[s.chapterFocus].units.includes(sentences[index]?.unit))) &&
        Array.isArray(s.ids) &&
        s.ids.length === 3 && unique(s.ids) &&
        (s.listen === undefined || typeof s.listen === "boolean") &&
        (s.write === undefined || typeof s.write === "boolean") &&
        !(s.listen && s.write) &&
        (s.answer === undefined || typeof s.answer === "string" && s.answer.length <= 500) &&
        (s.responses === undefined || s.responses && typeof s.responses === "object" && !Array.isArray(s.responses) && Object.entries(s.responses).every(([key,value])=>["0","1","2"].includes(key)&&typeof value==="boolean")) &&
        s.ids.every((i) => Number.isInteger(i) && sentences[i]) &&
        Array.isArray(s.bank) &&
        Array.isArray(s.picked) &&
        s.index <= 3 &&
        s.correct <= s.index + (s.feedback ? 1 : 0) &&
        (s.index < 3 || Boolean(s.result)) &&
        validSentenceBank(s)
      );
    if (s.mode === "quickfire")
      return (
        Number.isFinite(s.endAt) && s.endAt > 0 &&
        words.some((w) => w.id === s.word) &&
        Array.isArray(s.options) && s.options.length === 4 && unique(s.options) &&
        s.options.includes(s.word) &&
        s.options.every((id) => words.some((w) => w.id === id))
      );
  } catch {}
  return false;
}

function validSentenceBank(s) {
  // Completed rounds retain the previous sentence's bank, but render a result.
  const index = Math.min(s.index, 2);
  const text=sentences[s.ids[index]][s.to];
  // Retain earlier punctuation-only tiles in saved rounds; new rounds attach them.
  return [sentenceTokens(text),text.split(' ')].some(expected=>s.bank.length === expected.length &&
    unique(s.bank.map(tile => tile?.id)) &&
    s.bank.every(tile => Number.isInteger(tile?.id) && tile.id >= 0 && tile.id < expected.length && tile.text === expected[tile.id]) &&
    unique(s.picked) && s.picked.every(id => s.bank.some(tile => tile.id === id)));

}

// Use recorded answers only; older rounds without responses keep their existing result.
export function missedRoundWords(session){
 if(!session||!['lesson','assessment','review'].includes(session.mode)||!Array.isArray(session.questions))return [];
 const missed=new Set(session.questions.filter((q,index)=>session.responses?.[index]===false).map(q=>q.word));
 return words.filter(word=>missed.has(word.id));
}
