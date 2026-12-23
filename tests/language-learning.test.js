import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons, questions, lessonNote, usageNote, words } from '../src/course.js';
import { verbCourses, verbAnswerMatches } from '../src/verbs.js';
test('Spanish please explanations stay in Spanish context', () => {
 const note = usageNote(words.find(w => w.id === 'please'), 'es');
 assert.match(note, /Por favor/);
 assert.doesNotMatch(note, /French|bonjour|s’il/i);
 assert.match(lessonNote(7, 'es'), /Quisiera/);
});
test('lessons include contextual decisions and target-language production', () => {
 const qs = questions(lessons[0], 'en', 'es');
 assert.ok(qs.some(q => q.context));
 assert.equal(qs.filter(q => q.type === 'type' && q.produce).length, 3);
});
test('verb lessons cover all supported languages and accent-sensitive answers', () => {
 for (const data of Object.values(verbCourses))
  for (const [, , forms] of data.verbs) assert.equal(forms.length, data.subjects.length);
 assert.ok(verbAnswerMatches(' ÊTES ', 'êtes'));
 assert.equal(verbAnswerMatches('etes', 'êtes'), false);
});
