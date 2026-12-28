import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterReady,assessmentQuestions} from '../src/assessments.js';
import {chapters,lessons,words} from '../src/course.js';
import {freshState,finish,restore,course} from '../src/progress.js';
test('chapter checks cover distinct chapter vocabulary and require every chapter lesson',()=>{
 chapters.forEach((chapter,index)=>{
  assert.equal(chapterReady({},index),false);
  const completed=Object.fromEntries(lessons.filter(l=>chapter.units.includes(l.unit)).map(l=>[l.id,{best:6,total:6}]));
  assert.equal(chapterReady(completed,index),true);
  const qs=assessmentQuestions(index,'es');
  assert.equal(qs.length,12);assert.equal(new Set(qs.map(q=>q.word)).size,12);
  assert.equal(qs.filter(q=>q.produce).length,6);
  assert.ok(qs.every(q=>chapter.units.includes(words.find(w=>w.id===q.word).unit)));
 });
});
test('assessment pass, rewards, direction isolation and backups preserve lesson completion',()=>{
 const state=freshState();
 assert.equal(finish(state,{mode:'assessment',chapterIndex:0,correct:9,total:12}).passed,false);
 assert.equal(finish(state,{mode:'assessment',chapterIndex:0,correct:10,total:12}).xp,20);
 assert.equal(finish(state,{mode:'assessment',chapterIndex:0,correct:12,total:12}).xp,0);
 assert.deepEqual(course(state).completed,{});
 assert.equal(restore(state).courses['en-es'].assessments[0].best,12);
 state.to='fr';assert.equal(course(state).assessments,undefined);
});

test('malformed assessments cannot earn rewards or streak credit',()=>{
 const state=freshState();
 for(const record of [{chapterIndex:99,correct:12,total:12},{chapterIndex:0,correct:13,total:12},{chapterIndex:0,correct:1,total:1}]){
  assert.equal(finish(state,{mode:'assessment',...record}).passed,false);
 }
 assert.equal(Object.values(state.activity).reduce((sum,day)=>sum+day.sessions,0),0);
});
