import test from 'node:test';
import assert from 'node:assert/strict';
import {words,answers,sentences} from '../src/course.js';
import {evaluateWriting,evaluateSentenceWriting} from '../src/writing.js';
test('taught answers and accepted alternatives retain strict spelling credit',()=>{
 for(const language of ['en','es','fr'])for(const word of words)for(const answer of answers(word,language)){
  assert.equal(evaluateWriting(answer,word,language,{strict:true}).correct,true,word.id+' '+language);
  assert.equal(evaluateWriting(answer.normalize('NFD').toUpperCase()+'!',word,language,{strict:true}).correct,true);
 }
});
test('beginner writing teaches missing accents while checks require them',()=>{
 const yes=words.find(word=>word.id==='yes');
 assert.deepEqual(evaluateWriting('si',yes,'es'),{correct:true,correction:'sí'});
 assert.deepEqual(evaluateWriting('si',yes,'es',{strict:true}),{correct:false,correction:'sí'});
 assert.deepEqual(evaluateWriting('non',yes,'es'),{correct:false,correction:null});
 const meet=words.find(word=>word.id==='nice-meeting');
 assert.equal(evaluateWriting('enchantée',meet,'fr',{strict:true}).correction,null);
 assert.equal(evaluateWriting('enchantee',meet,'fr',{strict:true}).correction,'enchantée');
});

test('sentence writing requires the taught word order while teaching accent corrections',()=>{
 for(const language of ['en','es','fr'])for(const sentence of sentences){
  assert.equal(evaluateSentenceWriting(sentence[language],sentence[language]).correct,true);
  assert.equal(evaluateSentenceWriting(sentence[language].toUpperCase()+'!',sentence[language]).correct,true);
 }
 assert.deepEqual(evaluateSentenceWriting('Ou est la gare','Où est la gare ?'),{correct:true,correction:'Où est la gare ?'});
 assert.equal(evaluateSentenceWriting('la gare est Où','Où est la gare ?').correct,false);
 assert.equal(evaluateSentenceWriting('', 'Hola').correct,false);
 assert.equal(evaluateSentenceWriting('anything',null).correct,false);
});
