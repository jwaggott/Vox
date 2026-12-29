import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,recordAnswer,dueReviewWords,practiceWords,reviewWords,course,restore} from '../src/progress.js';
test('written recall returns after one, three and seven days without early-repeat inflation',()=>{
 const state=freshState();
 recordAnswer(state,'hello',true,{written:true,date:'2028-02-28'});
 assert.equal(dueReviewWords(state,'2028-02-28').length,0);
 assert.equal(dueReviewWords(state,'2028-02-29')[0].id,'hello');
 recordAnswer(state,'hello',true,{written:true,date:'2028-02-28'});
 assert.deepEqual(course(state).retention.hello,{streak:1,due:'2028-02-29'});
 recordAnswer(state,'hello',true,{review:true,written:true,date:'2028-02-29'});
 assert.deepEqual(course(state).retention.hello,{streak:2,due:'2028-03-03'});
 recordAnswer(state,'hello',true,{review:true,written:true,date:'2028-03-03'});
 assert.deepEqual(course(state).retention.hello,{streak:3,due:'2028-03-10'});
});
test('mistakes take priority, reset intervals and require written review to clear',()=>{
 const state=freshState();
 recordAnswer(state,'hello',true,{written:true,date:'2027-01-01'});
 recordAnswer(state,'thanks',true,{written:true,date:'2027-01-01'});
 recordAnswer(state,'hello',false,{date:'2027-01-02'});
 assert.deepEqual(practiceWords(state,'2027-01-02').map(word=>word.id),['hello','thanks']);
 recordAnswer(state,'hello',true,{review:true,date:'2027-01-02'});
 assert.equal(reviewWords(state).length,1);
 recordAnswer(state,'hello',true,{review:true,written:true,date:'2027-01-02'});
 assert.equal(reviewWords(state).length,0);
 assert.deepEqual(course(state).retention.hello,{streak:1,due:'2027-01-03'});
 state.to='fr';assert.equal(practiceWords(state,'2027-01-03').length,0);
});
test('backup restores valid schedules and rejects invalid dates, intervals and unknown words',()=>{
 const state=freshState();course(state).retention={hello:{streak:2,due:'2027-02-28'},thanks:{streak:8,due:'2027-03-01'},please:{streak:1,due:'2027-02-30'},unknown:{streak:1,due:'2027-01-01'}};
 assert.deepEqual(course(restore(state)).retention,{hello:{streak:2,due:'2027-02-28'}});
 assert.equal(course(restore(freshState())).retention,undefined);
});
