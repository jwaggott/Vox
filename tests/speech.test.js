import test from 'node:test';
import assert from 'node:assert/strict';
import {selectVoice} from '../src/speech.js';
import {questions,lessons,words} from '../src/course.js';
test('pronunciation chooses the requested language rather than a different default',()=>{
 const voices=[{lang:'en-US',default:true},{lang:'es-MX',default:false},{lang:'es-ES',default:false}];
 assert.equal(selectVoice(voices,'es-ES'),voices[2]);
 assert.equal(selectVoice(voices,'es-AR'),voices[1]);
 assert.equal(selectVoice(voices,'fr-FR'),null);
});
test('listening questions offer meanings in the source language',()=>{
 const qs=questions(lessons[0],'en','es');const listening=qs.find(q=>q.listen);
 assert.ok(listening);assert.equal(listening.context,'');
 assert.ok(listening.options.includes(listening.word));
 assert.ok(listening.options.every(id=>words.find(w=>w.id===id).en));
});
