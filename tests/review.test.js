import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,recordAnswer,reviewWords,restore,finish,course} from '../src/progress.js';
test('mistake review requires written recall and stays separate by language direction',()=>{
 const state=freshState();
 recordAnswer(state,'hello',false);
 recordAnswer(state,'hello',true);
 assert.equal(reviewWords(state).length,1);
 recordAnswer(state,'hello',true,{review:true,written:false});
 assert.equal(reviewWords(state).length,1);
 const restored=restore(state);
 assert.equal(reviewWords(restored)[0].id,'hello');
 restored.to='fr';assert.equal(reviewWords(restored).length,0);
 state.to='es';recordAnswer(state,'hello',true,{review:true,written:true});
 assert.equal(reviewWords(state).length,0);
});
test('review never unlocks lessons or awards repeated round XP',()=>{
 const state=freshState();const result=finish(state,{mode:'review',correct:2,total:2});
 assert.equal(result.passed,true);assert.equal(result.xp,0);assert.deepEqual(course(state).completed,{});
});
test('invalid and obsolete review entries are rejected during backup restore',()=>{
 const state=freshState();state.courses['en-es']={completed:{},review:{hello:{mistakes:-1,lastMissed:'wrong'},unknown:{mistakes:1,lastMissed:'2027-01-01'}}};
 assert.equal(reviewWords(restore(state)).length,0);
});
