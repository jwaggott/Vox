import test from "node:test";
import assert from "node:assert/strict";
import {
  languages,
  units,
  words,
  lessons,
  sentences,
  pairKey,
  questions,
  isCorrect,
  normalize,
} from "../src/course.js";
import {
  completionDay,
  freshState,
  course,
  unlocked,
  nextLesson,
  addCorrect,
  finish,
  daily,
  streak,
  shiftDay,
  totalXP,
  restore,
} from "../src/progress.js";

test("all six language directions have a coherent 26-lesson introductory path", () => {
  assert.equal(words.length, 78);
  assert.equal(units.length, 13);
  assert.equal(lessons.length, 26);
  for (const from of Object.keys(languages))
    for (const to of Object.keys(languages)) {
      if (from === to) continue;
      assert.equal(pairKey(from, to), from + "-" + to);
      for (const lesson of lessons) {
        const qs = questions(lesson, from, to);
        assert.equal(qs.length, 6);
        assert.equal(qs.filter((q) => q.type === "type").length, 3);
        for (const q of qs) {
          const w = words.find((w) => w.id === q.word);
          assert.ok(w[from] && w[to]);
          if (q.options) {
            assert.equal(q.options.length, 4);
            assert.equal(new Set(q.options).size, 4);
            assert.equal(q.options.filter((id) => id === q.word).length, 1);
            assert.equal(
              new Set(q.options.map((id) => words.find((w) => w.id === id)[to]))
                .size,
              4,
            );
          }
        }
      }
    }
  assert.throws(() => pairKey("en", "en"));
  assert.throws(() => pairKey("xx", "fr"));
});
test("typed meaning checks accept accents, curly apostrophes, case, and common English alternatives", () => {
  const word = (id) => words.find((w) => w.id === id);
  assert.equal(normalize("  S’IL VOUS PLAÎT! "), "s'il vous plait");
  assert.ok(isCorrect("THANKS!", word("thanks"), "en"));
  assert.ok(isCorrect("apple", word("apple"), "en"));
  assert.ok(isCorrect("si", word("yes"), "es"));
  assert.ok(!isCorrect("non", word("yes"), "fr"));
  assert.ok(isCorrect("s'il te plait", word("please"), "fr"));
});
test("five correct out of six unlocks a lesson, failed practice and another course do not", () => {
  const s = freshState();
  assert.equal(unlocked(s, 1), false);
  assert.equal(
    finish(
      s,
      { mode: "lesson", lessonId: lessons[0].id, correct: 4, total: 6 },
      "2027-01-01",
    ).passed,
    false,
  );
  assert.equal(unlocked(s, 1), false);
  assert.equal(
    finish(
      s,
      { mode: "lesson", lessonId: lessons[0].id, correct: 5, total: 6 },
      "2027-01-01",
    ).xp,
    20,
  );
  assert.equal(unlocked(s, 1), true);
  assert.equal(nextLesson(s).id, lessons[1].id);
  assert.equal(
    finish(
      s,
      { mode: "lesson", lessonId: lessons[0].id, correct: 6, total: 6 },
      "2027-01-01",
    ).xp,
    5,
  );
  assert.equal(course(s).completed[lessons[0].id].best, 6);
  s.to = "fr";
  assert.equal(unlocked(s, 1), false);
  assert.equal(Object.keys(course(s).completed).length, 0);
});
test("daily challenge awards its bonus once per local date, shared across games and languages", () => {
  const s = freshState();
  for (let i = 0; i < 5; i++) addCorrect(s, "2027-01-01");
  assert.equal(totalXP(s), 20);
  for (let i = 0; i < 10; i++) addCorrect(s, "2027-01-01");
  assert.equal(totalXP(s), 20);
  assert.equal(daily(s, "2027-01-01").correct, 15);
  assert.equal(
    streak(s, "2027-01-01").current,
    0,
    "Answers alone do not create an activity streak",
  );
  s.to = "fr";
  for (let i = 0; i < 5; i++) addCorrect(s, "2027-01-02");
  assert.equal(totalXP(s), 40);
});
test("streaks count completed rounds, retain yesterday, reset after gaps, and cross month/leap boundaries", () => {
  const s = freshState();
  const round = { mode: "pairs", correct: 5, total: 5 };
  finish(s, round, "2028-02-28");
  finish(s, round, "2028-02-29");
  finish(s, round, "2028-03-01");
  assert.deepEqual(streak(s, "2028-03-02"), { current: 3, longest: 3 });
  assert.equal(streak(s, "2028-03-03").current, 0);
  finish(s, round, "2028-03-04");
  assert.deepEqual(streak(s, "2028-03-04"), { current: 1, longest: 3 });
  assert.equal(shiftDay("2028-03-01", -1), "2028-02-29");
  assert.equal(
    finish(s, { mode: "quickfire", correct: 2, total: 10 }, "2028-03-05")
      .passed,
    false,
  );
  assert.equal(streak(s, "2028-03-05").current, 1);
  assert.equal(daily(s, "2028-03-05").sessions, 0);
});
test("all sentence games have complete text in every supported language and no blank tiles", () => {
  for (const sentence of sentences)
    for (const lang of Object.keys(languages)) {
      assert.ok(sentence[lang]);
      assert.ok(sentence[lang].split(" ").every(Boolean));
    }
  assert.ok(
    sentences.filter((s) => s.unit === 0).length >= 3,
    "First-time players can play a whole sentence round",
  );
});
test("saved progress restores revision and completed courses while rejecting invalid records", () => {
  const s = freshState();
  s.revision = 8;
  finish(
    s,
    { mode: "lesson", lessonId: lessons[0].id, correct: 6, total: 6 },
    "2027-01-01",
  );
  const back = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(back.revision, 8);
  assert.deepEqual(back.courses, s.courses);
  assert.deepEqual(back.activity, s.activity);
  const bad = structuredClone(s);
  bad.activity["bad-date"] = { xp: 10, correct: 1, sessions: 1 };
  bad.activity["2027-01-02"] = { xp: -1, correct: 0, sessions: 0 };
  bad.courses["en-fr"] = {
    completed: { [lessons[0].id]: { best: 99, total: 6 } },
  };
  const clean = restore(bad);
  assert.equal(clean.activity["bad-date"], undefined);
  assert.equal(clean.activity["2027-01-02"], undefined);
  assert.deepEqual(clean.courses["en-fr"].completed, {});
  assert.deepEqual(restore({ version: 1, from: "en", to: "en" }), freshState());
});

test("an expired Quickfire round does not invent activity on the next visit", () => {
 const endAt = new Date(2027, 0, 1, 23, 59, 30).getTime();
 const now = new Date(2027, 0, 2, 12);
 assert.equal(completionDay({mode:"quickfire",endAt},now),"2027-01-01");
 assert.equal(completionDay({mode:"lesson"},now),"2027-01-02");
});

test('written sentence rounds need two of three and never unlock a lesson',()=>{
 const state=freshState();
 assert.equal(finish(state,{mode:'sentence',write:true,correct:1,total:3}).passed,false);
 assert.equal(finish(state,{mode:'sentence',write:true,correct:2,total:3}).xp,10);
 assert.equal(finish(state,{mode:'sentence',write:true,correct:3,total:1}).passed,false);
 assert.deepEqual(course(state).completed,{});
});
