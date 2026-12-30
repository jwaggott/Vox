import test from 'node:test';
import assert from 'node:assert/strict';
import {validSession,missedRoundWords} from '../src/sessions.js';
import {lessons,questions,words,sentences} from '../src/course.js';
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

test('game restores reject duplicated pairs and impossible sentence tiles',()=>{
 const ids=words.slice(0,5).map(word=>word.id);
 const pairs={mode:'pairs',from:'en',to:'es',index:0,correct:0,ids,right:[...ids].reverse(),matched:[]};
 assert.equal(validSession(pairs),true);
 assert.equal(validSession({...pairs,right:[ids[0],ids[0],...ids.slice(2)]}),false);
 assert.equal(validSession({...pairs,matched:[ids[0],ids[0]]}),false);
 const bank=sentences[0].es.split(' ').map((text,id)=>({text,id}));
 const sentence={mode:'sentence',from:'en',to:'es',index:0,correct:0,ids:[0,1,2],bank,picked:[0]};
 assert.equal(validSession(sentence),true);
 assert.equal(validSession({...sentence,picked:[999]}),false);
 assert.equal(validSession({...sentence,bank:bank.map(tile=>({...tile,text:'wrong language'}))}),false);
 assert.equal(validSession({...sentence,index:3}),false);
});
test('Quickfire restores require four distinct valid choices',()=>{
 const options=words.slice(0,4).map(word=>word.id);
 const quick={mode:'quickfire',from:'en',to:'es',index:0,correct:0,endAt:Date.now()+45000,word:options[0],options};
 assert.equal(validSession(quick),true);
 assert.equal(validSession({...quick,options:[options[0]]}),false);
 assert.equal(validSession({...quick,options:[options[0],options[0],options[2],options[3]]}),false);
});

test('written sentence drafts are bounded, language-safe and compatible with old tile sessions',()=>{
 const bank=sentences[0].es.split(' ').map((text,id)=>({text,id}));
 const legacy={mode:'sentence',from:'en',to:'es',index:0,correct:0,ids:[0,1,2],bank,picked:[]};
 assert.equal(validSession(legacy),true);
 const written={...legacy,write:true,answer:'A partial draft'};
 assert.equal(validSession(written),true);
 for(const changed of [{write:'yes'},{listen:true},{answer:{}},{answer:'x'.repeat(501)},{responses:'invalid'},{responses:[true]},{responses:{3:true}},{responses:{0:'yes'}}])assert.equal(validSession({...written,...changed}),false);
});

test('targeted review uses actual missed answers once per word and supports older rounds',()=>{
 const s=session();s.responses={0:false,1:true,2:false,3:false};
 const ids=new Set(s.questions.filter((q,i)=>s.responses[i]===false).map(q=>q.word));
 assert.deepEqual(new Set(missedRoundWords(s).map(w=>w.id)),ids);
 assert.equal(missedRoundWords({...s,responses:undefined}).length,0);
 assert.equal(missedRoundWords({...s,mode:'sentence'}).length,0);
 assert(validSession(s));
});

test('quiz drafts are bounded and old rounds without drafts remain valid',()=>{
 const s=session();assert(validSession(s));assert(validSession({...s,answer:'Enchanté'}));
 assert(!validSession({...s,answer:{text:'hola'}}));assert(!validSession({...s,answer:'x'.repeat(301)}));
});
