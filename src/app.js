import {evaluateWriting,evaluateSentenceWriting,accentCharacters} from "./writing.js";
import { validSession,missedRoundWords } from "./sessions.js";
import { speakText } from "./speech.js";
import { assessmentQuestions, placementQuestions } from "./assessments.js";
import { verbCourses, verbAnswerMatches, restoreVerbPractice, verbTeaching, verbPracticeItems } from "./verbs.js";
import { AccountController } from "./account-controller.js";
import {
  languages,
  chapters,
  lessonNote,
  lessonTeaching,
  units,
  words,
  lessons,
  sentences,
  sentencePracticePool,
  sentenceTokens,
  pairKey,
  shuffle,
  choices,
  questions,
  usageNote,
} from "./course.js";
import {
  STORAGE_KEY,
  recordAnswer,
  reviewWords,
  dueReviewWords,
  practiceWords,
  lessonPlaced,
  placedChapter,
  chapterSatisfied,
  nextPlacementChapter,
  freshState,
  restore,
  dayKey,
  shiftDay,
  course,
  unlocked,
  nextLesson,
  poolUnit,
  daily,
  addCorrect,
  finish,
  totalXP,
  streak,
} from "./progress.js";
const $ = (id) => document.getElementById(id),
  e = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
let state = freshState(),
  notice = "",
  blocked = false,
  view = "learn",
  timer = null;
try {
  state = restore(JSON.parse(localStorage.getItem(STORAGE_KEY)));
} catch {
  notice =
    "Progress is unavailable in this browser. You can still play, but keep this tab open.";
}
state.revision = Number.isSafeInteger(state.revision) ? state.revision : 0;
if (state.session && !validSession(state.session)) {
  state.session = null;
  notice =
    "An unfinished round could not be restored. Your completed lessons are still here.";
}
if (state.session) view = "round";
const account = new AccountController({
  getState: () => state,
  getView: () => view,
  applyState: (data, persist) => {
    const key = account.key;
    let prior = null;
    try {
      prior = JSON.parse(localStorage.getItem(key));
    } catch {}
    state = restore(data);
    if (state.session && !validSession(state.session)) state.session = null;
    blocked = false;
    notice = "";
    preview = null;
    if (persist) {
      state.revision = (prior?.revision || 0) + 1;
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        notice =
          "This browser could not keep a local copy of your account progress.";
      }
    }
  },
  setView: (next) => {
    view = next;
  },
  render: (focus) => render(focus),
  persist: () => save(),
});
function save() {
  if (blocked || account.locked) return false;
  try {
    const prior = JSON.parse(localStorage.getItem(account.key));
    if ((prior?.revision || 0) !== (state.revision || 0)) {
      blocked = true;
      notice =
        "Progress changed in another tab. Reload to continue with the latest save.";
      return false;
    }
    const next = { ...state, revision: (state.revision || 0) + 1 };
    localStorage.setItem(account.key, JSON.stringify(next));
    state.revision = next.revision;
    account.changed(next);
    return true;
  } catch {
    notice =
      "This browser could not save your progress. Keep this tab open; progress may be lost when you leave.";
    return false;
  }
}
window.addEventListener("storage", (event) => {
  if (event.key === account.key) {
    blocked = true;
    notice =
      "Progress changed in another tab. Reload to continue with the latest save.";
    render();
  }
});
const icon = (name) =>
  ({ fire: "♨", xp: "✦", check: "✓", lock: "·", play: "▸", arrow: "↗" })[
    name
  ] || "";
let soundEnabled = false;
try { soundEnabled = localStorage.getItem("vox-sound-enabled") === "true"; } catch {}
let soundContext;
function feedbackSound(correct) {
  if (!soundEnabled) return;
  try {
    soundContext ||= new (window.AudioContext || window.webkitAudioContext)();
    soundContext.resume();
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    oscillator.connect(gain); gain.connect(soundContext.destination);
    const now = soundContext.currentTime;
    oscillator.frequency.setValueAtTime(correct ? 523 : 220, now);
    oscillator.frequency.setValueAtTime(correct ? 659 : 196, now + 0.1);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    oscillator.start(now); oscillator.stop(now + 0.26);
  } catch { /* Learning remains usable when audio is unavailable. */ }
}
function mascot(size = 180) {
  return `<img class="echo-mascot" src="assets/echo.png" width="${size}" height="${size}" alt="Echo the gecko holding word cards">`;
}
function navigationIcon(id) {
  const paths = {
    learn: '<path d="M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Z"/><path d="M12 5v15"/>',
    games: '<path d="M7 7h10c4 0 6 12 3 12l-4-3H8l-4 3C1 19 3 7 7 7Z"/><path d="M7 10v5m-2-2h4m7-2h.01m2 3h.01"/>',
    verbs: '<path d="M4 5h16M8 5v14m8-14v14M4 19h16"/>',
    progress: '<path d="M5 20V12m7 8V4m7 16V8"/>',
  };
  return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`;
}
function shell(content) {
  return `<aside class="sidebar"><a class="brand" href="#learn" aria-label="Vox home"><img src="assets/echo.png" width="38" height="38" alt="">vox<span class="brand-dot">.</span></a><nav aria-label="Main navigation">${[
    ["learn", "Learn", "▱"],
    ["games", "Play", "▷"],
    ["verbs", "Verbs", ""],
    ["progress", "Progress", "▥"],
  ]
    .map(
      ([id, label, symbol]) =>
        `<button data-nav="${id}" ${view === id ? 'aria-current="page"' : ""}><span aria-hidden="true">${navigationIcon(id)}</span>${label}</button>`,
    )
    .join(
      "",
    )}</nav><button class="course-button" data-nav="course">${languages[state.to].name}<span>Change course</span></button><div class="header-account" role="group" aria-label="Account">${account.badge()}</div></aside><div class="workspace">${notice ? `<div class="notice" role="status">${e(notice)}${blocked ? '<button data-action="reload">Reload</button>' : ""}</div>` : ""}<main id="main" tabindex="-1">${content}</main><div id="audio-status" role="status" class="audio-status"></div></div>`;
}
function coursePage(){return `<button class="back-button" data-nav="learn">← Learning path</button><section class="course-page"><h1>Choose your course</h1><div class="course-switch"><label for="from">I speak</label><select id="from">${Object.entries(
    languages,
  )
    .map(
      ([id, l]) =>
        `<option value="${id}" ${state.from === id ? "selected" : ""}>${l.native}</option>`,
    )
    .join(
      "",
    )}</select><label for="to">I’m learning</label><select id="to">${Object.entries(
    languages,
  )
    .map(
      ([id, l]) =>
        `<option value="${id}" ${state.to === id ? "selected" : ""} ${id === state.from ? "disabled" : ""}>${l.native}</option>`,
    )
    .join(
      "",
    )}</select></div><button class="primary" data-nav="learn">Back to learning</button></section>`;}
function lessonCard(l, index) {
  const placed=lessonPlaced(state,l);
  const done = course(state).completed[l.id],
    open = unlocked(state, index);
  return `<button class="lesson ${done ? "complete" : placed ? "placed" : ""} ${open ? "" : "locked"}" data-lesson="${l.id}" ${!open ? "disabled" : ""}><span class="lesson-number" aria-hidden="true">${done ? "✓" : index + 1}</span><span><strong>${e(l.title)}</strong><small>${l.words.length === 3 ? "6 questions" : "Practice"} · ${done ? "Completed · play again" : placed ? "Placement checked · practise" : open ? "Ready to start" : "Complete the previous lesson"}</small></span><span class="lesson-arrow" aria-hidden="true">${done ? "✓" : open ? "▶" : "◇"}</span></button>`;
}
function chapterCheck(index) {
 const current=course(state),ready=chapterSatisfied(state,index),placed=placedChapter(state,index);
 return `<div class="chapter-check"><p>${placed ? 'Placement check passed · '+current.placements[index].best+'/12 written answers' : current.assessments?.[index] ? 'Chapter check passed · '+current.assessments[index].best+'/12 best' : 'Check what you remember with 12 mixed questions. Pass with at least 10 correct.'}</p><button class="secondary" data-chapter-check="${index}" ${ready?'':'disabled'}>${ready?'Take chapter check':'Complete chapter lessons first'}</button>${index===nextPlacementChapter(state)&&!ready?`<details class="placement-offer"><summary>Already know this material?</summary><p>Try 12 written questions without answer choices. At least 11 correct opens the next chapter. This checks a sample of Vox’s taught expressions; it does not certify a language level. Lesson completion and placement remain separate.</p><button class="secondary" data-placement="${index}">Try chapter placement</button></details>`:''}</div>`;
}
function challenge() {
  const d = state.activity[dayKey()] || { correct: 0, bonus: false };
  return `<section class="challenge card"><h2>Today</h2><p class="daily-count"><strong>${Math.min(5, d.correct)} of 5</strong> answers</p><progress class="daily-meter" max="5" value="${Math.min(5, d.correct)}" aria-label="Daily answers"></progress><div class="daily-streak">${icon("fire")} <strong>${streak(state).current} day streak</strong></div><span class="sr-only">Five correct answers earn 20 XP once a day.</span></section>`;
}
function home() {
  const next = nextLesson(state) || lessons[0];
  const done = Object.keys(course(state).completed).length;
  const current = units[next.unit];
  const mistakes = reviewWords(state),due = dueReviewWords(state);
  const pendingReview = [...mistakes,...due];
  return `<section class="dashboard"><h1 class="dashboard-title">Ready for a conversation?</h1><div class="dashboard-top"><section class="welcome-panel"><div><p class="section-kicker">${languages[state.to].name} · Unit ${next.unit + 1}</p><h2>${e(current.title)}</h2><p>${e(current.description)}</p>${state.session ? '<button class="primary" data-action="resume">Resume your round →</button>' : `<button class="primary" data-lesson="${next.id}">Start lesson →</button>`}</div><div class="mascot-scene">${mascot()}<span class="hello-bubble" lang="${state.to}">${e(units[0].words[0][state.to])}!</span></div></section>${challenge()}</div>${pendingReview.length ? `<section class="review-invitation"><div><h2>${mistakes.length ? "Make these words stick" : "Time for a quick review"}</h2><p>${mistakes.length ? mistakes.length+" expressions from earlier mistakes. " : ""}${due.length ? due.length+" expressions are due for another look. " : ""}Practise writing them from memory.</p></div><button class="secondary" data-action="start-review">${mistakes.length ? "Review mistakes" : "Review due words"}</button></section>` : ''}<nav class="chapter-nav" aria-label="Chapters"><h2>Explore the chapters</h2><div>${chapters.map((chapter,index)=>`<a href="#chapter-${index+1}" ${chapter.units.includes(next.unit)?'aria-current="step"':''}><span>${index+1}</span>${e(chapter.title)}</a>`).join('')}</div></nav><section class="journey" aria-label="Language learning path">${chapters.map((unit, index) => `<section id="chapter-${index+1}" tabindex="-1" class="journey-unit ${unit.units.includes(next.unit) ? 'journey-current' : ''}"><div class="journey-heading"><span>Chapter ${index + 1}</span><h2>${e(unit.title)}</h2><p>${e(unit.goal)}</p></div><div class="journey-stops">${lessons.filter(l => unit.units.includes(l.unit)).map(l => lessonCard(l, lessons.indexOf(l))).join('')}</div>${chapterCheck(index)}</section>`).join('')}</section><section class="practice-section"><h2>Practise your way</h2><div class="practice-cards"><button data-game="pairs" class="practice-card"><span><strong>Word pairs</strong><small>Match words with their meaning.</small></span><span class="tile-art" aria-hidden="true"><span lang="${state.to}">${e(words[0][state.to])}</span> <i lang="${state.from}">${e(words[0][state.from])}</i></span></button><button data-game="sentence" class="practice-card"><span><strong>Sentence studio</strong><small>Put useful phrases together.</small></span><span class="tile-art" aria-hidden="true"><span lang="${state.to}">${e(({en:"I am Alex",es:"Me llamo Alex",fr:"Je m’appelle Alex"})[state.to])}</span></span></button></div></section><details class="course-note"><summary>About this course</summary><p>An expanding collection of ${words.length} words and expressions. Past-tense examples include masculine forms. Course completion measures this material, rather than a certified proficiency level. Audio uses available browser voices.</p></details></section>`;
}
let verbRound = null;
let verbSaveWarning = "";
function saveVerbRound() {
 course(state).verbPractice=verbRound;
 verbSaveWarning=save()?"":"Practice could not be saved. Keep this tab open to finish the round.";
}
function restoreVerbRound() {
 const current=course(state);
 if (Object.hasOwn(current,'verbPractice')) {
  verbRound=current.verbPractice;
  return;
 }
 verbRound=null;
 // Older releases stored practice separately. Preserve it and migrate only this
 // account's current language pair into the normal, revision-protected save.
 try {
  const legacyKey=account.key+'-verbs-'+state.from+'-'+state.to;
  const legacy=restoreVerbPractice(JSON.parse(localStorage.getItem(legacyKey)||'null'),state.to);
  if (legacy) {verbRound=legacy;saveVerbRound();}
 } catch {}
}
const teachingVerbs = {};
function verbLesson(data) {
 const selected=data.verbs.find(([verb])=>verb===teachingVerbs[state.to])||data.verbs[0];
 const [verb,meaning,forms]=selected;
 return `<div class="verb-chooser" role="group" aria-label="Choose a verb">${data.verbs.map(([word,translation])=>`<button type="button" data-teach-verb="${e(word)}" aria-pressed="${word===verb}"><strong lang="${state.to}">${e(word)}</strong><span>${e(translation)}</span></button>`).join('')}</div><section class="verb-lesson"><h2>${e(verb)} <span>${e(meaning)}</span></h2><p>${e(verbTeaching(state.to,verb))}</p><table><thead><tr><th scope="col">Subject</th><th scope="col">Verb form</th></tr></thead><tbody>${forms.map((form,index)=>`<tr><th scope="row">${e(data.subjects[index])}</th><td lang="${state.to}">${e(form)} ${speakButton(form,state.to)}</td></tr>`).join('')}</tbody></table><div class="verb-practice-actions"><button class="primary" data-verb-action="start">Practise conjugations</button><button class="secondary" data-verb-action="start" data-verb-mixed>Practise mixed verbs</button></div><p class="verb-course-note">${e(data.lesson)}</p></section>`;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-teach-verb]');
 if(!button||blocked||account.locked||!verbCourses[state.to].verbs.some(([verb])=>verb===button.dataset.teachVerb))return;
 teachingVerbs[state.to]=button.dataset.teachVerb;render(false);
 document.querySelector(`[data-teach-verb="${CSS.escape(teachingVerbs[state.to])}"]`)?.focus({preventScroll:true});
});
function verbsPage() {
  const data = verbCourses[state.to];
  restoreVerbRound();
  if (verbRound?.language !== state.to) verbRound = null;
  const question = verbRound?.items[verbRound.index];
  return `<section class="intro-card verb-page"><h1>${data.title}</h1>${verbSaveWarning ? `<p role="status">${verbSaveWarning}</p>` : ""}${!verbRound?'<p>Choose a verb, learn its forms, then practise.</p>':''}${!verbRound ? verbLesson(data) : !question ? `<h2>${verbRound.correct} of ${verbRound.items.length} correct</h2>${verbRound.missed?.length ? `<h3>Practise these forms again</h3><ul class="missed-verbs">${verbRound.missed.map(index => {const item=verbRound.items[index];return `<li>${item.subject} · ${item.verb} → <strong lang="${state.to}">${item.answer}</strong> ${speakButton(item.answer,state.to)}</li>`;}).join('')}</ul><button class="primary" data-verb-action="retry">Retry missed forms</button>` : '<p>Every form was correct. Try another round to practise different subjects.</p>'}<button class="primary" data-verb-action="review">Back to the lesson</button>` : `<p>Question ${verbRound.index + 1} of ${verbRound.items.length}</p><h2>${question.subject} · ${question.verb}</h2><p>Type only the conjugated verb. Include the correct accents.</p><form id="verb-form"><label for="verb-answer">Verb form</label><input id="verb-answer" name="verb-answer" autocomplete="off" spellcheck="false" lang="${state.to}" required ${verbRound.feedback ? 'disabled' : ''}>${!verbRound.feedback?accentPicker(state.to,"verb-answer"):""}<button class="primary" ${verbRound.feedback ? 'disabled' : ''}>Check answer</button></form>${verbRound.feedback ? `<div role="status"><h3>${verbRound.feedback.ok ? 'Correct' : 'Keep practising'}</h3><p>${question.subject} → <strong lang="${state.to}">${question.answer}</strong></p>${!verbRound.feedback.ok ? `<p>${e(verbTeaching(state.to,question.verb))}</p>` : ''}<button class="primary" data-verb-action="next">Continue</button></div>` : ''}`}</section>`;
}
document.addEventListener('click', event => {
 const button = event.target.closest('[data-verb-action]');
 if (!button || blocked || account.locked) return;
 if (button.dataset.verbAction === 'start') {
  const items = shuffle(verbPracticeItems(state.to,button.hasAttribute('data-verb-mixed')?'':teachingVerbs[state.to]||verbCourses[state.to].verbs[0][0])).slice(0,10);
  verbRound = { language: state.to, items, index: 0, correct: 0, feedback: null, missed: [] };
 } else if (button.dataset.verbAction === 'retry') {
  const items = shuffle(verbRound.missed.map(index => verbRound.items[index]));
  verbRound = {language: state.to, items, index: 0, correct: 0, feedback: null, missed: []};
 } else if (button.dataset.verbAction === 'review') verbRound = null;
 else { verbRound.index++; verbRound.feedback = null; }
 saveVerbRound();
 render(false);
});
document.addEventListener('submit', event => {
 if (event.target.id !== 'verb-form') return;
 event.preventDefault();
 if (blocked || account.locked || !verbRound || verbRound.feedback) return;
 const ok = verbAnswerMatches(new FormData(event.target).get('verb-answer') || document.getElementById('verb-answer').value, verbRound.items[verbRound.index].answer);
 if (ok) verbRound.correct++;
 else { verbRound.missed ||= []; if (!verbRound.missed.includes(verbRound.index)) verbRound.missed.push(verbRound.index); }
 verbRound.feedback = {ok}; saveVerbRound(); feedbackSound(ok); render(false);
});
function games() {
 const art=id=>id==='pairs'?`<span lang="${state.to}">${e(words[0][state.to])}</span><span lang="${state.from}">${e(words[0][state.from])}</span>`:id==='quickfire'?'<span>45</span>':id==='listening'?'<span><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg></span>':`<span lang="${state.to}">${e(({en:'I am Alex',es:'Me llamo Alex',fr:'Je m’appelle Alex'})[state.to])}</span>`;
 const gameCard=([id,title,desc,detail,style])=>`<article class="game-card"><div class="game-art ${style}" aria-hidden="true">${art(id)}</div><div class="game-info"><h3>${title}</h3><p>${desc}</p><small>${detail}</small><button class="primary" data-game="${id}">Play ${title.toLowerCase()} →</button></div></article>`;
 return `<div class="page-heading"><h1>Choose your practice</h1><p>Practise ${languages[state.to].name} with material from your unlocked lessons.</p></div>
 <section class="practice-group" aria-labelledby="word-practice-title"><h2 id="word-practice-title">Words</h2><div class="game-grid">${[
 ['pairs','Word pairs','Match words with their meanings.','5 pairs · Untimed','match-art'],
 ['quickfire','Quickfire','Choose the right meaning before time runs out.','45 seconds · 3 correct to complete','rush-art']
 ].map(gameCard).join('')}</div></section>
 <section class="practice-group sentence-practice" aria-labelledby="sentence-practice-title"><div class="practice-group-heading"><h2 id="sentence-practice-title">Sentences</h2><div class="practice-focus"><label for="sentence-chapter">Practise from</label><select id="sentence-chapter"><option value="">Current and earlier chapters</option>${chapters.map((chapter,index)=>sentencePracticePool(poolUnit(state),index).length>=3?`<option value="${index}">${e(chapter.title)}</option>`:'').join('')}</select></div></div><div class="game-grid">${[
 ['sentence','Sentence studio','Arrange words to build a complete sentence.','3 sentences · Untimed','sentence-art'],
 ['writing','Writing studio','Write the whole sentence without word tiles.','3 sentences · 2 correct to complete','writing-art'],
 ['listening','Listening studio','Listen, then rebuild the sentence.','3 sentences · Device speech','listening-art']
 ].map(gameCard).join('')}</div></section>`;
}

function progress() {
  const s = streak(state),
    done = Object.keys(course(state).completed).length;
  return `<section class="progress-page"><div class="page-heading"><h1>Your progress</h1><p>${languages[state.to].name}</p></div><div class="progress-stats"><article><span>Current streak</span><strong>${s.current}<small> days</small></strong></article><article><span>Longest streak</span><strong>${s.longest}<small> days</small></strong></article><article><span>Total XP</span><strong>${totalXP(state)}</strong></article></div><section class="card week-card"><h2>Your last seven days</h2><div class="week">${Array.from(
    { length: 7 },
    (_, i) => {
      const key = shiftDay(dayKey(), i - 6),
        d = state.activity[key],
        date = new Date(key + "T12:00:00");
      return `<div><span>${date.toLocaleDateString("en", { weekday: "short" })}</span><b class="${d?.sessions ? "active-day" : ""}" title="${key}: ${d?.sessions || 0} completed sessions">${d?.sessions ? "✓" : date.getDate()}</b><small>${d?.xp || 0} XP</small></div>`;
    },
  ).join(
    "",
  )}</div></section><div class="progress-bottom"><section class="card course-progress"><h2>${languages[state.to].name} course</h2><p>${done} of ${lessons.length} lessons completed.${Object.keys(course(state).placements||{}).length?` ${Object.keys(course(state).placements).length} chapters checked through placement.`:""}</p><progress max="${lessons.length}" value="${done}" aria-label="Completed lessons">${done}</progress><p class="small">Pass a lesson to open the next one. Completed lessons and game rounds count toward your streak.</p><button class="secondary" data-nav="learn">Back to your path →</button></section><section class="progress-settings"><h2>Progress and sound settings</h2><button class="sound-toggle" data-action="toggle-sound" aria-pressed="${soundEnabled}">Sound effects ${soundEnabled?"on":"off"}</button><label class="check-setting"><input id="sound-setting" type="checkbox" ${state.sound ? "checked" : ""}>Enable pronunciation buttons</label><div class="backup-actions"><button class="secondary" data-action="backup">Download progress backup</button><button class="secondary" data-action="restore-progress">Restore backup</button></div><input id="progress-file" type="file" accept="application/json,.json" hidden><p id="restore-status" role="status">${account.user ? "Account progress can sync when online. Keep a backup for your own records." : "Guest progress stays in this browser. Backups let you move it to another device."}</p></section></div></section>`;
}
let preview = null;
function startLesson(id) {
  const l = lessons.find((l) => l.id === id);
  if (!l || !unlocked(state, lessons.indexOf(l))) return;
  preview = l;
  view = "intro";
  render();
}
function intro() {
  const l = preview;
  return `<button class="back-button" data-nav="learn">← Learning path</button><section class="intro-card"><span class="unit-label">Unit ${l.unit + 1} · ${units[l.unit].title}</span><h1>${l.title}</h1><section class="teaching-note"><h2>How it works</h2><p>${e(lessonTeaching(l, state.to))}</p></section><p>Meet your words, then try six questions. Get at least five right to complete this lesson.</p><div class="word-preview">${l.words.map((w) => `<article><div><strong lang="${state.to}">${e(w[state.to])}</strong><span lang="${state.from}">${e(w[state.from])}</span></div>${speakButton(w[state.to], state.to)}${usageNote(w, state.to) ? `<p class="word-usage">${e(usageNote(w, state.to))}</p>` : ""}</article>`).join("")}</div><button class="primary" data-action="begin-lesson">Let’s try it →</button></section>`;
}
function replaceRound() {
  return (
    !state.session ||
    state.session.result ||
    window.confirm(
      "Start a new round? The unfinished round will be replaced. Your earned progress stays saved.",
    )
  );
}
function beginLesson() {
  if (!preview || !replaceRound()) return;
  state.session = {
    mode: "lesson",
    from: state.from,
    to: state.to,
    lessonId: preview.id,
    questions: questions(preview, state.from, state.to),
    index: 0,
    correct: 0,
    feedback: null,
  };
  save();
  view = "round";
  render();
}
function allowedWords() {
  return words.filter((w) => w.unit <= poolUnit(state));
}
function newRushQuestion(s) {
  const pool = allowedWords();
  const w = shuffle(pool)[0];
  s.word = w.id;
  s.options = choices(w, s.to, pool).map((w) => w.id);
  s.selected = null;
  s.feedback = null;
}
function sentenceBank(s) {
  s.bank = shuffle(
    sentenceTokens(sentences[s.ids[s.index]][s.to])
      .map((text, id) => ({ text, id })),
  );
  s.picked = [];
  s.answer = "";
  s.feedback = null;
}
function startGame(mode,chapterFocus=null) {
  if (!replaceRound()) return;
  const listening=mode==="listening",writing=mode==="writing";
  if(listening||writing)mode="sentence";
  const s = {
    mode,
    from: state.from,
    to: state.to,
    index: 0,
    correct: 0,
    feedback: null,
  };
  if (mode === "pairs") {
    s.ids = shuffle(allowedWords())
      .slice(0, 5)
      .map((w) => w.id);
    s.right = shuffle(s.ids);
    s.matched = [];
    s.left = null;
    s.rightSelected = null;
  }
  if (mode === "sentence") {
    if(listening)s.listen=true;
    if(writing)s.write=true;
    const rawFocus=document.getElementById('sentence-chapter')?.value||'',focus=chapterFocus??(/^\d+$/.test(rawFocus)?Number(rawFocus):null);
    const pool=sentencePracticePool(poolUnit(state),focus);if(pool.length<3)return;
    if(focus!==null)s.chapterFocus=focus;
    s.ids=shuffle(pool).slice(0,3);
    sentenceBank(s);
  }
  if (mode === "quickfire") {
    s.endAt = Date.now() + 45000;
    s.answered = 0;
    newRushQuestion(s);
  }
  state.session = s;
  save();
  view = "round";
  render();
}
function speakButton(text, lang) {
  if (!state.sound || !("speechSynthesis" in window)) return "";
  return `<button class="sound-button" data-speak="${e(text)}" data-lang="${lang}" aria-label="Hear ${e(text)} pronounced"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg></button>`;
}
function roundHeader(title, position, total) {
  return `<div class="round-top"><button class="back-button" data-nav="learn">← Save & leave</button><span>${e(title)}</span>${state.session.mode === "quickfire" ? '<span id="countdown" class="countdown" role="timer"></span>' : `<span>${Math.min(position + 1, total)} / ${total}</span>`}</div>${total ? `<progress max="${total}" value="${position}" aria-label="Round progress"></progress>` : ""}`;
}
function feedbackPanel(s) {
  if (!s.feedback) return "";
  return `<section class="answer-feedback ${s.feedback.ok ? "correct" : "incorrect"}" role="status"><h2>${s.feedback.ok ? "That’s right." : "Let’s learn this one."}</h2><p>${e(s.feedback.text)}</p>${s.feedback.note ? `<p class="small">${e(s.feedback.note)}</p>` : ""}<button class="primary" data-action="next-question">Continue →</button></section>`;
}
function quiz(s) {
  const q =
    ["lesson", "assessment", "review"].includes(s.mode)
      ? s.questions[s.index]
      : { word: s.word, type: "choice", options: s.options };
  if (!q) return "";
  const w = words.find((v) => v.id === q.word),
    typed = q.type === "type",
    choiceLanguage = q.listen ? s.from : s.to;
  return `${roundHeader(s.mode === "assessment" ? (s.placement ? "Placement check" : "Chapter check") : s.mode === "review" ? "Mistake review" : s.mode === "lesson" ? "Lesson" : "Quickfire", s.index, ["lesson", "assessment", "review"].includes(s.mode) ? s.questions.length : 0)}<section class="exercise"><span class="exercise-type">${q.listen ? "Listening practice" : typed ? "Written recall" : "Choose a response"}</span><h1>${q.listen ? "Listen and choose the meaning." : q.context ? e(q.context) : typed && q.produce ? "Write it from memory." : typed ? "What does this mean?" : "How do you say this?"}</h1>${q.listen ? `<div class="listening-prompt">${speakButton(w[s.to],s.to)}<details><summary>Read the transcript</summary><p lang="${s.to}">${e(w[s.to])}</p></details></div>` : q.context ? "" : `<div class="question-word"><span lang="${typed && !q.produce ? s.to : s.from}">${e(w[typed && !q.produce ? s.to : s.from])}</span>${speakButton(w[typed && !q.produce ? s.to : s.from], typed && !q.produce ? s.to : s.from)}</div>`}<p class="answer-direction">Answer in ${languages[q.listen ? s.from : typed && !q.produce ? s.from : s.to].name}.${typed&&s.mode==='assessment'?' Include the accents.':''}</p><form id="answer-form">${
    typed
      ? `<label class="sr-only" for="typed-answer">Your answer in ${languages[q.produce ? s.to : s.from].name}</label><input id="typed-answer" name="answer" maxlength="300" placeholder="Type your answer…" autocomplete="off" autocapitalize="off" spellcheck="false" ${s.feedback ? "disabled" : ""} value="${e(s.answer || "")}" lang="${q.produce ? s.to : s.from}">${!s.feedback?accentPicker(q.produce ? s.to : s.from,"typed-answer"):""}<p id="quiz-draft-status" class="small" role="status"></p>`
      : `<div class="answer-options">${q.options
          .map((id, i) => {
            const opt = words.find((w) => w.id === id);
            return `<button type="button" class="answer-option ${s.selected === id ? "selected" : ""} ${s.feedback && id === w.id ? "right-answer" : ""}" data-option="${id}" aria-pressed="${s.selected === id}" ${s.feedback ? "disabled" : ""}><span class="option-index">${i + 1}</span><span lang="${choiceLanguage}">${e(opt[choiceLanguage])}</span></button>`;
          })
          .join("")}</div>`
  }${!s.feedback ? `<button class="primary check-answer" ${!typed && !s.selected ? "disabled" : ""}>Check answer</button>` : ""}</form>${feedbackPanel(s)}</section>`;
}
function matchGame(s) {
  return `${roundHeader("Word pairs", s.matched.length, 5)}<section class="exercise"><h1>Find the pairs.</h1><p>Choose a word on the left, then its translation on the right.</p><div class="pair-board">${[
    s.ids,
    s.right,
  ]
    .map(
      (ids, col) =>
        `<div class="pair-column" aria-label="${languages[col ? s.to : s.from].name}">${ids
          .map((id) => {
            const w = words.find((w) => w.id === id),
              matched = s.matched.includes(id);
            return `<button class="pair-tile ${matched ? "matched" : ""} ${(col ? s.rightSelected : s.left) === id ? "selected" : ""}" data-pair="${id}" data-column="${col}" aria-pressed="${(col ? s.rightSelected : s.left) === id}" ${matched ? "disabled" : ""}><span lang="${col ? s.to : s.from}">${e(w[col ? s.to : s.from])}</span>${matched ? ' <span aria-hidden="true">✓</span>' : ""}</button>`;
          })
          .join("")}</div>`,
    )
    .join(
      "",
    )}</div><p class="pair-message" role="status">${e(s.message || "Five matches. No timer.")}</p></section>`;
}
function sentenceGame(s) {
  const sentence = sentences[s.ids[s.index]];
  if(s.write)return `${roundHeader('Sentence writing',s.index,3)}<section class="exercise"><h1>Write the sentence from memory.</h1><p class="sentence-prompt" lang="${s.from}">${e(sentence[s.from])}</p><p class="answer-direction">Write the taught sentence in ${languages[s.to].name}.</p><form id="sentence-writing-form"><label for="sentence-writing-answer">Your sentence in ${languages[s.to].name}</label><textarea id="sentence-writing-answer" name="answer" lang="${s.to}" rows="3" maxlength="500" required autocomplete="off" autocapitalize="off" spellcheck="false" ${s.feedback?'disabled':''}>${e(s.answer||'')}</textarea>${!s.feedback?accentPicker(s.to,'sentence-writing-answer'):''}<p class="small">Your draft saves as you type. Enter checks it; Shift + Enter adds a line.</p><p id="sentence-draft-status" class="small" role="status"></p>${!s.feedback?'<button class="primary" type="submit">Check sentence</button>':''}</form>${feedbackPanel(s)}${s.feedback?speakButton(sentence[s.to],s.to):''}</section>`;
  return `${roundHeader(s.listen ? "Listening studio" : "Sentence studio", s.index, 3)}<section class="exercise"><h1>${s.listen ? "Listen, then build the sentence." : "Build the sentence."}</h1>${s.listen ? `<div class="listening-prompt">${speakButton(sentence[s.to],s.to)}${!state.sound||!("speechSynthesis" in window)?'<p>Device pronunciation is unavailable or switched off. Use the transcript to practise this sentence.</p>':''}<details><summary>Read the transcript</summary><p lang="${s.to}">${e(sentence[s.to])}</p></details></div>` : `<p class="sentence-prompt" lang="${s.from}">${e(sentence[s.from])}</p>`}<p class="answer-direction">Arrange the words in ${languages[s.to].name}.</p><div class="sentence-answer" aria-label="Your sentence">${s.picked.map((id) => `<button data-unpick="${id}" ${s.feedback ? "disabled" : ""} lang="${s.to}">${e(s.bank.find((v) => v.id === id)?.text)}</button>`).join("") || "<span>Your words go here</span>"}</div><div class="word-bank" aria-label="Available words">${s.bank.map(({ id, text }, index) => `<button ${index < 10 ? `data-key="${(index + 1) % 10}" aria-keyshortcuts="${(index + 1) % 10}"` : ""} data-pick="${id}" ${s.picked.includes(id) || s.feedback ? "disabled" : ""} lang="${s.to}">${e(text)}</button>`).join("")}</div>${!s.feedback ? '<button class="primary" data-action="check-sentence" ' + (s.picked.length !== s.bank.length ? "disabled" : "") + ">Check sentence</button>" : ""}${feedbackPanel(s)}</section>`;
}
function completeRound() {
  const s = state.session;
  if (!s || s.result || blocked) return;
  const total =
    ["lesson", "assessment", "review"].includes(s.mode)
      ? s.questions.length
      : s.mode === "pairs"
        ? 5
        : s.mode === "sentence"
          ? 3
          : s.answered;
  s.result = {
    ...finish(state, { ...s, total }),
    correct: s.correct,
    total,
    mode: s.mode,
  };
  save();
  render();
}
function assessmentFeedback(s) {
  if (s.mode !== "assessment" || !s.questions || !s.responses) return "";
  const recognition = s.questions.filter((q,index)=>q.type === "choice" && s.responses[index] === true).length;
  const recall = s.questions.filter((q,index)=>q.type === "type" && s.responses[index] === true).length;
  const missed = s.questions.filter((q,index)=>s.responses[index] === false);
  return `<section class="assessment-feedback"><h2>What to practise next</h2><dl class="assessment-scores">${s.placement ? `<div><dt>Written recall</dt><dd>${recall}/12</dd></div>` : `<div><dt>Recognition</dt><dd>${recognition}/6</dd></div><div><dt>Written recall</dt><dd>${recall}/6</dd></div>`}</dl>${missed.length ? `<ul>${missed.map(q=>{const word=words.find(w=>w.id===q.word);return `<li><strong lang="${s.to}">${e(word[s.to])}</strong> · ${e(word[s.from])} ${speakButton(word[s.to],s.to)}</li>`;}).join('')}</ul><p>Review these expressions before taking another check.</p>` : '<p>You answered every item correctly. Return later to check what you retain.</p>'}<p class="small">This checks the chapter’s taught material. It does not certify a language level.</p></section>`;
}
function resultScreen(s) {
  const r = s.result,missed=missedRoundWords(s);
  return `<section class="round-result">${mascot(140)}<p class="section-kicker">${r.passed ? "Round complete" : "Practice makes progress"}</p><h1>${r.passed ? (r.newLesson ? "A new lesson, learned." : "Nicely played.") : "Give it another go."}</h1><p>${r.correct} of ${r.total} correct${s.mode === "assessment" ? (s.placement ? " · Eleven of twelve opens the next chapter." : " · Ten of twelve passes this chapter check.") : s.mode === "lesson" ? " · Five out of six completes a lesson." : s.mode === "quickfire" ? " · Three correct answers completes Quickfire." : s.write ? " · Two correct sentences complete a writing round." : "."}</p><div class="result-rewards"><span>+${r.xp} XP <small>round reward</small></span><span>${streak(state).current} <small>day streak</small></span></div>${!r.passed ? '<p class="small">Your correct answers still count toward today’s challenge. There’s no limit on retries.</p>' : ""}${assessmentFeedback(s)}${missed.length?`<section class="review-invitation"><div><h2>Practise what you missed</h2><p>${missed.length} ${missed.length===1?"expression":"expressions"} from this round.${missed.length>3?" Start with three; the rest stay in your mistake review.":""}</p></div><button class="secondary" data-action="review-round-mistakes">Practise missed words</button></section>`:""}<div class="result-actions"><button class="primary" data-action="finish-round">${["lesson", "assessment", "review"].includes(s.mode) ? "Back to learning" : "Choose another game"} →</button><button class="secondary" data-action="replay">Play again</button></div></section>`;
}
function round() {
  const s = state.session;
  if (!s) {
    view = "learn";
    return home();
  }
  if (s.result) return resultScreen(s);
  return s.mode === "pairs"
    ? matchGame(s)
    : s.mode === "sentence"
      ? sentenceGame(s)
      : quiz(s);
}
function render(focus = true) {
  clearInterval(timer);
  timer = null;
  const content =
    view === "account"
      ? account.page()
      : view === "course"
        ? coursePage()
        : view === "learn"
        ? home()
        : view === "games"
          ? games()
          : view === "verbs"
            ? verbsPage()
          : view === "progress"
            ? progress()
            : view === "intro" && preview
              ? intro()
              : round();
  $("app").innerHTML = shell(content);
  if (blocked || account.locked)
    document
      .querySelectorAll("aside select")
      .forEach((n) => (n.disabled = true));
  if ((blocked || account.locked) && view !== "account")
    document
      .querySelectorAll("main button,main input,main select,aside select")
      .forEach((n) => (n.disabled = true));
  if (focus) {
    const h = document.querySelector("main h1");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  if (
    view === "round" &&
    state.session?.mode === "quickfire" &&
    !state.session.result
  ) {
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((state.session.endAt - Date.now()) / 1000),
      );
      if ($("countdown")) $("countdown").textContent = remaining + "s";
      if (!remaining) completeRound();
    };
    tick();
    if (!state.session?.result) timer = setInterval(tick, 250);
  }
}
function accentPicker(language,inputId){
 const characters=accentCharacters[language];
 return characters?`<details class="accent-picker"><summary>Add an accent</summary><div class="accent-keys" role="group" aria-label="Accent characters">${characters.map(character=>`<button type="button" class="secondary" data-accent="${character}" data-writing-input="${inputId}">${character}</button>`).join('')}</div></details>`:'';
}
function checkQuiz(form) {
  const s = state.session;
  if (!s || s.feedback || s.result) return;
  if (s.mode === "quickfire" && Date.now() >= s.endAt) {
    completeRound();
    return;
  }
  const q =
      ["lesson", "assessment", "review"].includes(s.mode)
        ? s.questions[s.index]
        : { word: s.word, type: "choice" },
    w = words.find((w) => w.id === q.word);
  if (q.type === "choice" && !s.selected) return;
  const answer =
    q.type === "type" ? new FormData(form).get("answer")?.trim() : s.selected;
  if (!answer) return;
  const lang = q.type === "type" && !q.produce ? s.from : s.to,
    writing = q.type === "type" ? evaluateWriting(answer,w,lang,{strict:s.mode === "assessment"}) : null,
    ok = writing ? writing.correct : answer === w.id;
  if (ok) {
    s.correct++;
    addCorrect(state);
  }
  feedbackSound(ok);
  recordAnswer(state, w.id, ok, {review:s.mode === "review",written:q.type === "type" && q.produce === true});
  if (["lesson","assessment","review"].includes(s.mode)) {
    s.responses ||= {};
    s.responses[s.index] = ok;
  }
  s.answer = q.type === "type" ? answer : "";
  s.feedback = {
    ok,
    text: w[s.to] + " = " + w[s.from],
    note: writing?.correction
      ? (ok ? 'Meaning correct. Check the accents: “' : 'This check also requires the accents: “') + writing.correction + '”.'
      : (!ok && q.type === "type" ? "Suggested correction: “" + w[lang] + "”. " : "") + usageNote(w, state.to),
  };
  if (s.mode === "quickfire") s.answered++;
  save();
  render(false);
  document.querySelector('[data-action="next-question"]')?.focus();
}
function checkSentence(answer){
 const s=state.session;if(!s||s.mode!=='sentence'||s.feedback||s.result||!String(answer||'').trim())return;
 const sentence=sentences[s.ids[s.index]],result=evaluateSentenceWriting(answer,sentence[s.to]);
 if(result.correct){s.correct++;addCorrect(state);}
 feedbackSound(result.correct);
 s.responses??={};s.responses[s.index]=result.correct;
 s.feedback={ok:result.correct,text:sentence[s.to]+' = '+sentence[s.from],note:(result.correction?'Meaning correct. Check the accents: “'+result.correction+'”. ':s.write&&!result.correct?'Try the taught sentence shown above. ':'')+lessonNote(sentence.unit,s.to)};
 save();render(false);document.querySelector('[data-action="next-question"]')?.focus();
}
function nextQuestion() {
  const s = state.session;
  if (!s?.feedback || s.result) return;
  s.index++;
  s.feedback = null;
  s.answer = "";
  s.selected = null;
  if (
    (["lesson", "assessment", "review"].includes(s.mode) && s.index === s.questions.length) ||
    (s.mode === "sentence" && s.index === 3)
  ) {
    completeRound();
    return;
  }
  if (s.mode === "sentence") sentenceBank(s);
  if (s.mode === "quickfire") {
    if (Date.now() >= s.endAt) {
      completeRound();
      return;
    }
    newRushQuestion(s);
  }
  save();
  render();
}
document.addEventListener("keydown", (event) => {
  if (view === "verbs" && event.key === "Enter" && !event.repeat && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && !blocked && !account.locked && verbRound?.feedback) {
    const next = document.querySelector('[data-verb-action="next"]');
    if (next) { event.preventDefault(); next.click(); }
    return;
  }
  if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || blocked || account.locked || view !== "round") return;
  const session = state.session;
  const target = event.target;
  if(session?.mode==='sentence'&&session.write&&!session.result){
    if(event.key!=='Enter'||event.shiftKey||target?.dataset?.accent||(target instanceof Element&&target.closest('summary')))return;
    const next=document.querySelector('[data-action="next-question"]');
    if(session.feedback&&next){event.preventDefault();next.click();return;}
    const form=document.getElementById('sentence-writing-form');
    if(form&&form.contains(target)){event.preventDefault();form.requestSubmit();}return;
  }
  if (session?.mode === "sentence" && !session.write && !session.result) {
    if (target instanceof Element && target.closest("input, textarea, select, [contenteditable], summary")) return;
    if (/^[0-9]$/.test(event.key) && !session.feedback) {
      const tile = document.querySelector(`.word-bank [data-key="${event.key}"]`);
      if (tile && !tile.disabled) { event.preventDefault(); tile.click(); }
      return;
    }
    if (event.key !== "Enter" || event.shiftKey) return;
    const next = document.querySelector('[data-action="next-question"]');
    const check = document.querySelector('[data-action="check-sentence"]');
    if (session.feedback && next && (target === document.body || target.id === "main" || target.closest?.(".exercise"))) {
      event.preventDefault(); next.click();
    } else if (check && !check.disabled && (target === document.body || target.id === "main" || target === check)) {
      event.preventDefault(); check.click();
    }
    return;
  }
  if (!session || session.result || !["lesson", "assessment", "review", "quickfire"].includes(session.mode)) return;
  const editing = target instanceof Element && target.closest("input, textarea, select, [contenteditable]");
  if (/^[1-4]$/.test(event.key) && !editing && !session.feedback) {
    const option = document.querySelectorAll("#answer-form [data-option]")[Number(event.key) - 1];
    if (option && !option.disabled) { event.preventDefault(); option.click(); }
    return;
  }
  if (event.key !== "Enter" || event.shiftKey || target?.dataset?.accent || (target instanceof Element && target.closest("summary"))) return;
  if (editing && target.id !== "typed-answer") return;
  const continueButton = document.querySelector('[data-action="next-question"]');
  if (session.feedback && continueButton) {
    event.preventDefault(); continueButton.click(); return;
  }
  if (target instanceof HTMLElement && target.dataset.option && session.selected !== target.dataset.option) {
    event.preventDefault(); target.click(); return;
  }
  const form = document.getElementById("answer-form");
  if (form && (target === document.body || target.id === "main" || form.contains(target))) {
    event.preventDefault(); form.requestSubmit();
  }
});
document.addEventListener("submit", (event) => {
  if (event.target.id === "answer-form") {
    event.preventDefault();
    if (!blocked && !account.locked) checkQuiz(event.target);
  }
});
document.addEventListener('input',event=>{
 if(event.target.id!=='typed-answer'||blocked||account.locked)return;
 const s=state.session;if(!s||s.feedback||s.result||!['lesson','assessment','review'].includes(s.mode)||s.questions[s.index]?.type!=='type')return;
 s.answer=event.target.value.slice(0,300);
 if(!save()){const status=document.getElementById('quiz-draft-status');if(status)status.textContent=notice;}
});
document.addEventListener('input',event=>{
 if(event.target.id!=='sentence-writing-answer'||blocked||account.locked||state.session?.mode!=='sentence'||!state.session.write||state.session.feedback)return;
 state.session.answer=event.target.value.slice(0,500);
 if(!save()){
  const status=document.getElementById('sentence-draft-status');
  if(status&&!status.textContent)status.textContent='This draft could not be saved. Keep the page open.';
 }
});
document.addEventListener('submit',event=>{
 if(event.target.id!=='sentence-writing-form')return;event.preventDefault();
 if(!blocked&&!account.locked&&state.session?.write)checkSentence(new FormData(event.target).get('answer'));
});
document.addEventListener("change", (event) => {
  if (blocked || account.locked) return;
  if (["from", "to"].includes(event.target.id)) {
    const id = event.target.id,
      value = event.target.value;
    if (
      state.session &&
      !state.session.result &&
      !confirm(
        "Switch languages? Your unfinished round will end. Completed lessons stay saved.",
      )
    ) {
      render(false);
      return;
    }
    if (id === "from") {
      const old = state.from;
      state.from = value;
      if (state.to === value) state.to = old;
    } else state.to = value;
    state.session = null;
    preview = null;
    view = "course";
    save();
    render();
  }
  if (event.target.id === "sound-setting") {
    state.sound = event.target.checked;
    save();
  }
});
document.addEventListener("click", (event) => {
  const b = event.target.closest("button,a.brand");
  if (!b || b.disabled) return;
  if (b.dataset.accent) {
    if (blocked || account.locked) return;
    const input=document.getElementById(b.dataset.writingInput);
    if (!input || input.disabled || !(accentCharacters[input.lang]||[]).includes(b.dataset.accent)) return;
    const start=input.selectionStart??input.value.length,end=input.selectionEnd??input.value.length;
    if(input.maxLength>=0&&input.value.length-(end-start)+b.dataset.accent.length>input.maxLength)return;
    input.setRangeText(b.dataset.accent,start,end,'end');
    input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();return;
  }
  if (b.dataset.chapterCheck !== undefined) {
    const chapterIndex = Number(b.dataset.chapterCheck);
    if (blocked || account.locked || !chapterSatisfied(state,chapterIndex) || !replaceRound()) return;
    state.session = { mode: "assessment", chapterIndex, from: state.from, to: state.to, questions: assessmentQuestions(chapterIndex, state.to), index: 0, correct: 0, feedback: null };
    save(); view = "round"; render(); return;
  }
  if (b.dataset.placement!==undefined) {
    const chapterIndex=Number(b.dataset.placement);
    if(blocked||account.locked||chapterIndex!==nextPlacementChapter(state)||!replaceRound())return;
    state.session={mode:'assessment',placement:true,chapterIndex,from:state.from,to:state.to,questions:placementQuestions(chapterIndex),index:0,correct:0,feedback:null};
    save();view='round';render();return;
  }
  if (b.dataset.action === "toggle-sound") { soundEnabled = !soundEnabled; try { localStorage.setItem("vox-sound-enabled", String(soundEnabled)); } catch {} feedbackSound(true); render(false); return; }
  if (b.matches("a.brand")) {
    event.preventDefault();
    view = "learn";
    render();
    return;
  }
  if (b.dataset.nav) {
    view = b.dataset.nav;
    render();
    return;
  }
  if (b.dataset.speak) {
    speakText(b.dataset.speak, languages[b.dataset.lang].locale, () => {
      const status = $("audio-status");
      if (status) status.textContent = "Pronunciation is unavailable on this device. Use the transcript to continue.";
    });
    return;
  }
  if (b.dataset.action === "reload") {
    location.reload();
    return;
  }
  if (blocked || account.locked) return;
  if (b.dataset.lesson) {
    startLesson(b.dataset.lesson);
    return;
  }
  if (b.dataset.game) {
    startGame(b.dataset.game);
    return;
  }
  const s = state.session;
  if (b.dataset.option && s && !s.feedback && !s.result) {
    s.selected = b.dataset.option;
    save();
    render(false);
    document.querySelector(`[data-option="${b.dataset.option}"]`)?.focus();
    return;
  }
  if (b.dataset.pair && s?.mode === "pairs" && !s.result) {
    if (b.dataset.column === "0") s.left = b.dataset.pair;
    else s.rightSelected = b.dataset.pair;
    if (s.left && s.rightSelected) {
      const w = words.find((v) => v.id === s.left);
      if (s.left === s.rightSelected) {
        s.matched.push(s.left);
        s.correct++;
        addCorrect(state);
        s.message = w[s.from] + " = " + w[s.to] + " ✓";
      } else {
        s.message = w[s.from] + " means " + w[s.to] + ". Try that pair.";
      }
      s.left = null;
      s.rightSelected = null;
    }
    save();
    if (s.matched.length === 5) completeRound();
    else render(false);
    return;
  }
  if (b.dataset.pick !== undefined && s?.mode === "sentence" && !s.feedback) {
    const id = Number(b.dataset.pick);
    if (!s.picked.includes(id)) s.picked.push(id);
    save();
    render(false);
    return;
  }
  if (b.dataset.unpick !== undefined && s?.mode === "sentence" && !s.feedback) {
    s.picked = s.picked.filter((id) => id !== Number(b.dataset.unpick));
    save();
    render(false);
    return;
  }
  switch (b.dataset.action) {
    case "resume":
      view = "round";
      render();
      break;
    case "begin-lesson":
      beginLesson();
      break;
    case "review-round-mistakes": {
      if(!s?.result)break;
      const pending=missedRoundWords(s).slice(0,3);
      if(!pending.length)break;
      state.session={mode:"review",from:s.from,to:s.to,questions:questions({words:pending},s.from,s.to),index:0,correct:0,feedback:null};
      save();view="round";render();break;
    }
    case "start-review": {
      const pending = practiceWords(state).slice(0,3);
      if (!pending.length || !replaceRound()) break;
      const practice = {words:pending};
      state.session = {mode:"review",from:state.from,to:state.to,questions:questions(practice,state.from,state.to),index:0,correct:0,feedback:null};
      save(); view="round"; render(); break;
    }
    case "next-question":
      nextQuestion();
      break;
    case "check-sentence": {
      if (!s || s.feedback || s.picked.length !== s.bank.length) return;
      checkSentence(s.picked.map(id=>s.bank.find(tile=>tile.id===id).text).join(' '));
      break;
    }
    case "finish-round": {
      const mode = s.mode;
      state.session = null;
      save();
      view = ["lesson", "assessment", "review"].includes(mode) ? "learn" : "games";
      render();
      break;
    }
    case "replay":
      if (s?.mode === "review") {
        view="learn";state.session=null;save();render();break;
      }
      if (s?.mode === "assessment") {
        state.session = {mode:"assessment",...(s.placement?{placement:true}:{}),chapterIndex:s.chapterIndex,from:state.from,to:state.to,questions:s.placement?placementQuestions(s.chapterIndex):assessmentQuestions(s.chapterIndex,state.to),index:0,correct:0,feedback:null};
        save(); view="round"; render(); break;
      } {
      const { mode, lessonId, listen, write,chapterFocus } = s;
      state.session = null;
      if (mode === "lesson") startLesson(lessonId);
      else startGame(write ? "writing" : listen ? "listening" : mode,chapterFocus??null);
      break;
    }
    case "restore-progress":
      $("progress-file")?.click();
      break;
    case "backup": {
      const blob = new Blob([JSON.stringify(state, null, 2)], {
          type: "application/json",
        }),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "vox-progress.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      break;
    }
  }
});
document.addEventListener("change", async (event) => {
  if (event.target.id !== "progress-file" || blocked) return;
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 2_000_000)
      throw Error("Choose a Vox backup smaller than 2 MB.");
    const raw = JSON.parse(await file.text());
    if (raw?.version !== 1 || !raw.courses || !raw.activity)
      throw Error("This is not a Vox progress backup.");
    pairKey(raw.from, raw.to);
    const clean = restore(raw);
    if (clean.session && !validSession(clean.session)) clean.session = null;
    if (
      !confirm(
        "Restore this backup? It will replace your current progress. If signed in, this replacement will sync to your account.",
      )
    )
      return;
    clean.revision = state.revision;
    state = clean;
    view = "progress";
    preview = null;
    save();
    render();
  } catch (error) {
    const status = $("restore-status");
    if (status) status.textContent = "Could not restore: " + error.message;
  }
});
render(false);
document.addEventListener("submit", (event) => {
  if (event.target.id === "account-form") {
    event.preventDefault();
    void account.submit(event.target);
  }
});
document.addEventListener("click", (event) => {
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.authMode) {
    account.setMode(b.dataset.authMode);
    return;
  }
  if (
    [
      "sign-out",
      "send-password-reset",
      "import-guest",
      "fresh-account",
      "retry-sync",
      "reload-cloud",
      "download-local",
      "use-cloud",
    ].includes(b.dataset.action)
  )
    void account.action(b.dataset.action);
});
void account.init();
