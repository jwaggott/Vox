import {pairKey,lessons,chapters,words,sentences} from "./course.js";

export function validSession(s) {
  if (!s || !Number.isInteger(s.index) || s.index < 0 || !Number.isInteger(s.correct) || s.correct < 0) return false;
  try {
    pairKey(s.from, s.to);
    if (["lesson", "assessment", "review"].includes(s.mode))
      return (
        (s.mode === "review" ? true : s.mode === "assessment" ? Number.isInteger(s.chapterIndex) && chapters[s.chapterIndex] : lessons.some((l) => l.id === s.lessonId)) &&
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
        s.ids.length === 5 &&
        s.ids.every((id) => words.some((w) => w.id === id)) &&
        Array.isArray(s.right) &&
        Array.isArray(s.matched) &&
        s.right.length === 5 &&
        s.right.every((id) => s.ids.includes(id)) &&
        s.matched.every((id) => s.ids.includes(id))
      );
    if (s.mode === "sentence")
      return (
        Array.isArray(s.ids) &&
        s.ids.length === 3 &&
        s.ids.every((i) => sentences[i]) &&
        Array.isArray(s.bank) &&
        Array.isArray(s.picked) &&
        s.index <= 3
      );
    if (s.mode === "quickfire")
      return (
        Number.isFinite(s.endAt) &&
        words.some((w) => w.id === s.word) &&
        Array.isArray(s.options) &&
        s.options.includes(s.word) &&
        s.options.every((id) => words.some((w) => w.id === id))
      );
  } catch {}
  return false;
}
