import test from 'node:test';
import assert from 'node:assert/strict';
import {words,units,sentences,chapters,sentencePracticePool,sentenceTokens} from '../src/course.js';
import {validSession} from '../src/sessions.js';
test('later taught expressions have sentence practice in every supported language without shifting old indices',()=>{
 assert.equal(sentences[0].en,'Hello and thank you');assert.equal(sentences[11].en,'See you tomorrow');
 assert.equal(sentences.length,54);
 for(let unit=6;unit<units.length;unit++){
  const examples=sentences.filter(sentence=>sentence.unit===unit);assert.equal(examples.length,6);
  for(const sentence of examples){const word=words.find(word=>word.id===sentence.sourceWord);assert(word);for(const language of ['en','es','fr'])assert.equal(sentence[language],word[language]);}
 }
});
test('chapter sentence focus excludes future material and remains compatible with earlier saved rounds',()=>{
 assert.equal(sentencePracticePool(0,0).length,3);assert.deepEqual(sentencePracticePool(0,4),[]);assert.deepEqual(sentencePracticePool(12,99),[]);
 const ids=sentencePracticePool(12,4).slice(0,3);assert(ids.every(index=>chapters[4].units.includes(sentences[index].unit)));
 const bank=sentences[ids[0]].es.split(' ').map((text,id)=>({text,id}));
 const session={mode:'sentence',from:'en',to:'es',index:0,correct:0,ids,bank,picked:[],chapterFocus:4};
 assert(validSession(session));assert(!validSession({...session,chapterFocus:0}));delete session.chapterFocus;assert(validSession(session));
});

test('French punctuation stays with its word while both earlier and new sentence banks restore',()=>{
 const index=sentences.findIndex(s=>s.fr==='Comment tu t’appelles ?'),text=sentences[index].fr;
 const tokens=sentenceTokens(text);assert(!tokens.includes('?'));assert.equal(tokens.join(' '),text);
 const ids=[index,index+1,index+2];
 for(const bank of [tokens,text.split(' ')].map(parts=>parts.map((text,id)=>({text,id})))){
  assert(validSession({mode:'sentence',from:'en',to:'fr',index:0,correct:0,ids,bank,picked:[]}));
 }
});
