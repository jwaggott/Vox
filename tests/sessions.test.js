import test from 'node:test';
import assert from 'node:assert/strict';
import {validSession} from '../src/sessions.js';
import {lessons,questions} from '../src/course.js';
function session(){return {mode:'lesson',lessonId:lessons[0].id,from:'en',to:'es',index:0,correct:0,questions:questions(lessons[0],'en','es'),feedback:null};}
test('legitimate earlier lesson sessions and interrupted answers remain restorable',()=>{
 const s=session();delete s.questions[3].produce;assert.equal(validSession(s),true);
 s.feedback={ok:true};s.correct=1;assert.equal(validSession(s),true);
 s.index=6;s.correct=5;s.feedback=null;s.result={passed:true,correct:5,total:6,xp:20};assert.equal(validSession(s),true);
});
test('inconsistent question counts cannot restore to a blank or impossible quiz',()=>{
 const s=session();s.index=6;assert.equal(validSession(s),false);
 s.index=0;s.correct=6;assert.equal(validSession(s),false);
 s.correct=0;s.questions[0].options=[s.questions[0].word];assert.equal(validSession(s),false);
});
