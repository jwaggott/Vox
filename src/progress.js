import {restoreVerbPractice} from "./verbs.js";
import { lessons, chapters, words, pairKey } from "./course.js";
export const STORAGE_KEY = "vox-progress-v1";
export function freshState() {
  return {
    version: 1,
    revision: 0,
    from: "en",
    to: "es",
    courses: {},
    activity: {},
    session: null,
    sound: true,
  };
}
export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDay(key, offset) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + offset, 12));
}
export function activeDays(state) {
  return Object.keys(state.activity)
    .filter((k) => state.activity[k].sessions > 0)
    .sort();
}
export function streak(state, today = dayKey()) {
  const active = new Set(activeDays(state));
  let cursor = active.has(today) ? today : shiftDay(today, -1),
    current = 0;
  while (active.has(cursor)) {
    current++;
    cursor = shiftDay(cursor, -1);
  }
  let longest = 0,
    run = 0,
    prev = null;
  for (const d of [...active].sort()) {
    run = prev && shiftDay(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest };
}
export function course(state) {
  const key = pairKey(state.from, state.to);
  return (state.courses[key] ??= { completed: {} });
}
export function recordAnswer(state, wordId, correct, { review = false, written = false, date = dayKey() } = {}) {
  if (!words.some(word => word.id === wordId)) return;
  const current = course(state);
  if (!correct) {
    current.review ??= {};
    current.review[wordId] = { mistakes: Math.min(999, (current.review[wordId]?.mistakes || 0) + 1), lastMissed: date };
    current.retention ??= {};
    current.retention[wordId] = {streak:0,due:date};
  } else if (written) {
    if (review && current.review) {
      delete current.review[wordId];
      if (!Object.keys(current.review).length) delete current.review;
    }
    const previous=current.retention?.[wordId];
    // Early repeats do not lengthen the interval. Only due written retrieval does.
    if (!previous || previous.due<=date) {
      const streak=Math.min(5,(previous?.streak||0)+1);
      current.retention ??= {};
      current.retention[wordId]={streak,due:shiftDay(date,[1,3,7,14,30][streak-1])};
    }
  }
}
export function reviewWords(state) {
  const pending = course(state).review || {};
  return words.filter(word => pending[word.id]).sort((a, b) => pending[b.id].mistakes - pending[a.id].mistakes);
}
export function dueReviewWords(state, date = dayKey()) {
  const current=course(state),scheduled=current.retention||{};
  return words.filter(word=>!current.review?.[word.id] && scheduled[word.id]?.due<=date)
    .sort((a,b)=>scheduled[a.id].due.localeCompare(scheduled[b.id].due));
}
export function practiceWords(state, date = dayKey()) {
  return [...reviewWords(state),...dueReviewWords(state,date)];
}
export function placedChapter(state,index) { return Boolean(chapters[index] && course(state).placements?.[index]); }
export function lessonPlaced(state,lesson) { return Boolean(lesson && placedChapter(state,chapters.findIndex(chapter=>chapter.units.includes(lesson.unit)))); }
export function chapterSatisfied(state,index) {
 const chapter=chapters[index];
 return Boolean(chapter) && (placedChapter(state,index) || lessons.filter(lesson=>chapter.units.includes(lesson.unit)).every(lesson=>course(state).completed[lesson.id]));
}
export function nextPlacementChapter(state) { return chapters.findIndex((chapter,index)=>!chapterSatisfied(state,index)); }
export function unlocked(state, index) {
 return index===0 || lessonPlaced(state,lessons[index]) || lessonPlaced(state,lessons[index-1]) || Boolean(course(state).completed[lessons[index-1]?.id]);
}
export function nextLesson(state) {
 const p=course(state);
 return lessons.find(lesson=>!p.completed[lesson.id]&&!lessonPlaced(state,lesson)) || null;
}
export function poolUnit(state) {
  const next = nextLesson(state);
  return next?.unit ?? lessons.at(-1).unit;
}
export function daily(state, key = dayKey()) {
  return (state.activity[key] ??= {
    xp: 0,
    correct: 0,
    sessions: 0,
    bonus: false,
  });
}
export function addCorrect(state, key = dayKey()) {
  const d = daily(state, key);
  d.correct++;
  if (d.correct >= 5 && !d.bonus) {
    d.bonus = true;
    d.xp += 20;
    return 20;
  }
  return 0;
}
export function completionDay({ mode, endAt }, now = new Date()) {
  // A timed round reopened tomorrow belongs to its original deadline,
  // not to the day a learner happens to revisit the page.
  return mode === "quickfire" && Number.isFinite(endAt)
    ? dayKey(new Date(Math.min(endAt, now.getTime())))
    : dayKey(now);
}
export function finish(
  state,
  { mode, lessonId, chapterIndex, placement = false, write = false, correct, total, endAt, from = state.from, to = state.to },
  key = completionDay({ mode, endAt }),
) {
  const d = daily(state, key);
  let passed =
    ["lesson", "assessment", "review"].includes(mode)
      ? correct / total >= 0.8
      : correct >= (mode === "quickfire" ? 3 : mode === "sentence" && write ? 2 : 1);
  if (mode === "assessment" && (!Number.isInteger(chapterIndex) || !chapters[chapterIndex] || total !== 12 || !Number.isInteger(correct) || correct < 0 || correct > total)) passed = false;
  if (placement && (mode!=="assessment" || correct<11 || chapterIndex!==nextPlacementChapter({...state,from,to}) && !placedChapter({...state,from,to},chapterIndex))) passed=false;
  if(mode === "sentence" && write && (total !== 3 || !Number.isInteger(correct) || correct < 0 || correct > total))passed=false;
  let xp = 0,
    newLesson = false;
  if (mode === "lesson" && passed) {
    const c = (state.courses[pairKey(from, to)] ??= { completed: {} });
    newLesson = !c.completed[lessonId];
    c.completed[lessonId] = {
      best: Math.max(c.completed[lessonId]?.best || 0, correct),
      total,
    };
    xp = newLesson ? 20 + (correct === total ? 10 : 0) : 5;
  } else if (mode === "assessment" && passed && chapters[chapterIndex] && total === 12) {
    const c = (state.courses[pairKey(from,to)] ??= {completed:{}});
    if (placement) {
      c.placements ??= {};
      c.placements[chapterIndex]={best:Math.max(c.placements[chapterIndex]?.best||0,correct),total:12};
    } else {
      c.assessments ??= {};
      xp = c.assessments[chapterIndex] ? 0 : 20;
      c.assessments[chapterIndex] = {best:Math.max(c.assessments[chapterIndex]?.best || 0,correct),total:12};
    }
  } else if (mode !== "lesson" && mode !== "assessment" && mode !== "review" && passed)
    xp = mode === "quickfire" ? Math.min(20, correct * 2) : 10;
  if (passed) {
    d.sessions++;
    d.xp += xp;
  }
  return { passed, xp, newLesson };
}
export function totalXP(state) {
  return Object.values(state.activity).reduce((n, d) => n + d.xp, 0);
}
export function restore(raw) {
  const clean = freshState();
  if (!raw || raw.version !== 1) return clean;
  try {
    pairKey(raw.from, raw.to);
  } catch {
    return clean;
  }
  clean.revision =
    Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0;
  clean.from = raw.from;
  clean.to = raw.to;
  clean.sound = raw.sound !== false;
  for (const [key, value] of Object.entries(raw.courses || {})) {
    if (
      !/^(en|es|fr)-(en|es|fr)$/.test(key) ||
      key.slice(0, 2) === key.slice(3)
    )
      continue;
    const completed = {};
    for (const l of lessons) {
      const item = value?.completed?.[l.id];
      if (
        item &&
        Number.isInteger(item.best) &&
        Number.isInteger(item.total) &&
        item.total > 0 &&
        item.best >= 0 &&
        item.best <= item.total
      )
        completed[l.id] = { best: item.best, total: item.total };
    }
    const assessments = {};
    chapters.forEach((chapter,index)=>{
      const item=value?.assessments?.[index];
      if(item?.total===12 && Number.isInteger(item.best) && item.best>=10 && item.best<=12)assessments[index]={best:item.best,total:12};
    });
    const placements={};
    chapters.forEach((chapter,index)=>{
      const item=value?.placements?.[index];
      if(item?.total===12 && Number.isInteger(item.best) && item.best>=11 && item.best<=12)placements[index]={best:item.best,total:12};
    });
    const review = {};
    for (const word of words) {
      const item = value?.review?.[word.id];
      if (item && Number.isInteger(item.mistakes) && item.mistakes > 0 && item.mistakes <= 999 && /^\d{4}-\d{2}-\d{2}$/.test(item.lastMissed)) review[word.id] = {mistakes:item.mistakes,lastMissed:item.lastMissed};
    }
    const retention = {};
    for (const word of words) {
      const item=value?.retention?.[word.id];
      if (item && Number.isInteger(item.streak) && item.streak>=0 && item.streak<=5 && /^\d{4}-\d{2}-\d{2}$/.test(item.due) && dayKey(new Date(item.due+'T12:00:00'))===item.due) retention[word.id]={streak:item.streak,due:item.due};
    }
    clean.courses[key] = {completed};
    if (Object.hasOwn(value||{},"verbPractice")) clean.courses[key].verbPractice=restoreVerbPractice(value.verbPractice,key.slice(3));
    if (Object.keys(retention).length) clean.courses[key].retention=retention;
    if (Object.keys(placements).length) clean.courses[key].placements=placements;
    if (Object.keys(assessments).length) clean.courses[key].assessments = assessments;
    if (Object.keys(review).length) clean.courses[key].review = review;
  }
  for (const [key, d] of Object.entries(raw.activity || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !d) continue;
    if (
      ["xp", "correct", "sessions"].every(
        (k) => Number.isInteger(d[k]) && d[k] >= 0 && d[k] <= 1e7,
      )
    )
      clean.activity[key] = {
        xp: d.xp,
        correct: d.correct,
        sessions: d.sessions,
        bonus: d.bonus === true,
      };
  }
  // An interrupted round is resumed only if its structure is recognizable.
  const s = raw.session;
  if (
    s &&
    ["lesson", "assessment", "review", "pairs", "sentence", "quickfire"].includes(s.mode) &&
    s.from === clean.from &&
    s.to === clean.to &&
    Number.isInteger(s.index) &&
    s.index >= 0 &&
    Number.isInteger(s.correct) &&
    s.correct >= 0
  ) {
    clean.session = s;
  }
  return clean;
}
