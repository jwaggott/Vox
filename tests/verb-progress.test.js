import test from 'node:test';
import assert from 'node:assert/strict';
import {verbCourses,restoreVerbPractice,verbPracticeItems,verbTeaching} from '../src/verbs.js';
import {freshState,course,restore} from '../src/progress.js';
function round(language='es') {const data=verbCourses[language];return {language,items:data.verbs.slice(0,2).map(([verb,,forms])=>({verb,answer:forms[0],subject:data.subjects[0]})),index:0,correct:0,feedback:null,missed:[]};}
test('conjugation rounds survive validated progress backups in each language direction',()=>{
 for (const language of ['es','fr','en']) {
  const state=freshState();state.to=language;state.from=language==='en'?'fr':'en';
  course(state).verbPractice=round(language);
  assert.deepEqual(course(restore(state)).verbPractice,course(state).verbPractice);
  course(state).verbPractice=null;assert.equal(course(restore(state)).verbPractice,null);
 }
});
test('invalid practice forms, impossible indices and injected fields cannot enter a restored round',()=>{
 const valid=round();assert.ok(restoreVerbPractice(valid,'es'));
 assert.equal(restoreVerbPractice({...valid,index:3},'es'),null);
 assert.equal(restoreVerbPractice({...valid,items:[valid.items[0],valid.items[0]]},'es'),null);
 assert.equal(restoreVerbPractice({...valid,items:[{...valid.items[0],answer:'wrong'}]},'es'),null);
 assert.equal(restoreVerbPractice(valid,'fr'),null);
 const restored=restoreVerbPractice({...valid,feedback:{ok:false,html:'unsafe'},missed:[0,0,999],extra:'discard'},'es');
 assert.deepEqual(restored.feedback,{ok:false});assert.deepEqual(restored.missed,[0]);assert.equal(restored.extra,undefined);
});

test('focused practice covers every subject of one verb with useful teaching guidance',()=>{
 for (const language of ['en','es','fr'])for(const [verb] of verbCourses[language].verbs){
  const items=verbPracticeItems(language,verb);
  assert.equal(items.length,verbCourses[language].subjects.length);
  assert.ok(items.every(item=>item.verb===verb));
  assert.ok(verbTeaching(language,verb).length>40);
 }
 assert.deepEqual(verbPracticeItems('es','not-a-verb'),[]);
});
