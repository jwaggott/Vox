import test from 'node:test';
import assert from 'node:assert/strict';
import {placementQuestions} from '../src/assessments.js';
import {chapters,lessons} from '../src/course.js';
import {freshState,course,finish,unlocked,nextLesson,nextPlacementChapter,restore} from '../src/progress.js';
import {validSession} from '../src/sessions.js';
test('placement uses twelve distinct written responses within the requested chapter',()=>{
 chapters.forEach((chapter,index)=>{
  const questions=placementQuestions(index);
  assert.equal(questions.length,12);assert.equal(new Set(questions.map(q=>q.word)).size,12);
  assert.ok(questions.every(q=>q.type==='type'&&q.produce));
  assert.equal(validSession({mode:'assessment',placement:true,chapterIndex:index,from:'en',to:'es',index:0,correct:0,questions}),true);
 });
});
test('eleven answers opens the next chapter without fabricating lesson completion or round XP',()=>{
 const state=freshState();
 assert.equal(finish(state,{mode:'assessment',placement:true,chapterIndex:0,correct:10,total:12}).passed,false);
 assert.equal(unlocked(state,4),false);
 const result=finish(state,{mode:'assessment',placement:true,chapterIndex:0,correct:11,total:12});
 assert.equal(result.passed,true);assert.equal(result.xp,0);
 assert.deepEqual(course(state).completed,{});assert.equal(course(state).assessments,undefined);
 assert.equal(nextLesson(state).id,lessons[4].id);assert.equal(unlocked(state,4),true);assert.equal(unlocked(state,5),false);
 assert.equal(nextPlacementChapter(state),1);
 assert.deepEqual(course(restore(state)).placements,{'0':{best:11,total:12}});
 state.to='fr';assert.equal(unlocked(state,4),false);
});
test('placement cannot bypass unresolved earlier chapters or accept malformed written checks',()=>{
 const state=freshState();
 assert.equal(finish(state,{mode:'assessment',placement:true,chapterIndex:2,correct:12,total:12}).passed,false);
 assert.equal(finish(state,{mode:'assessment',placement:true,chapterIndex:0,correct:12,total:11}).passed,false);
 const questions=placementQuestions(0);questions[0]={...questions[0],type:'choice',options:questions.slice(0,4).map(q=>q.word)};
 assert.equal(validSession({mode:'assessment',placement:true,chapterIndex:0,from:'en',to:'es',index:0,correct:0,questions}),false);
 course(state).placements={'0':{best:10,total:12},'1':{best:12,total:0}};
 assert.equal(course(restore(state)).placements,undefined);
});
