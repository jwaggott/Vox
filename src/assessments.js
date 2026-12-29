import {chapters, lessons, words, choices, shuffle} from './course.js';
export function chapterReady(completed, chapterIndex) {
 const chapter=chapters[chapterIndex];
 return Boolean(chapter)&&lessons.filter(lesson=>chapter.units.includes(lesson.unit)).every(lesson=>completed[lesson.id]);
}
export function assessmentQuestions(chapterIndex, language) {
 const chapter=chapters[chapterIndex];
 if(!chapter)throw Error('Unknown chapter');
 const pool=words.filter(word=>chapter.units.includes(word.unit));
 return shuffle(pool).slice(0,12).map((word,index)=>index<6?{word:word.id,type:'choice',options:choices(word,language,pool).map(option=>option.id)}:{word:word.id,type:'type',produce:true});
}
export function placementQuestions(chapterIndex) {
 const chapter=chapters[chapterIndex];
 if(!chapter)throw Error('Unknown chapter');
 return shuffle(words.filter(word=>chapter.units.includes(word.unit))).slice(0,12).map(word=>({word:word.id,type:'type',produce:true}));
}
