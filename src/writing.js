import {answers,normalize} from './course.js';
const spelling=text=>String(text).normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^\p{L}\p{M}\p{N}'\s]/gu,' ').replace(/\s+/g,' ').trim();
export const accentCharacters={es:['á','é','í','ó','ú','ü','ñ'],fr:['à','â','ç','é','è','ê','ë','î','ï','ô','ù','û','ü','œ']};
export function evaluateWriting(answer,word,language,{strict=false}={}){
 const matching=answers(word,language).filter(value=>normalize(value)===normalize(answer));
 if(!matching.length)return {correct:false,correction:null};
 const correction=matching.some(value=>spelling(value)===spelling(answer))?null:matching[0];
 return {correct:!strict||correction===null,correction};
}
export function evaluateSentenceWriting(answer,expected){
 if(typeof expected!=='string'||!expected.trim()||normalize(answer)!==normalize(expected))return {correct:false,correction:null};
 return {correct:true,correction:spelling(answer)===spelling(expected)?null:expected};
}
