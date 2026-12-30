/* Pure quiz presentation. Authored questions and canonical answer IDs are unchanged. */
(function(root){
"use strict";
/**
 * Fisher–Yates order for the four displayed choices. The quiz result is an
 * index into this immutable presentation, not an edit to the source catalog.
 * @param {readonly string[]} choices
 * @param {number} canonicalAnswer
 * @param {()=>number} random
 */
function shuffleChoices(choices,canonicalAnswer,random){
 if(choices.length!==4||!Number.isInteger(canonicalAnswer)||canonicalAnswer<0||canonicalAnswer>=choices.length)throw new RangeError("Invalid authored question");
 const order=choices.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){
  const sample=random();
  if(!Number.isFinite(sample)||sample<0||sample>=1)throw new RangeError("Random sample out of range");
  const j=Math.floor(sample*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 return Object.freeze({choices:Object.freeze(order.map(i=>choices[i])),answer:order.indexOf(canonicalAnswer),canonicalOrder:Object.freeze(order)});
}
/** @typedef {{id:string,prompt:string,choices:readonly string[],answer:number,why:string}} AuthoredQuestion */
/** @param {readonly AuthoredQuestion[]} questions @param {()=>number} [random] */
function prepare(questions,random=Math.random){
 const ids=new Set();
 const view=questions.map(question=>{
  if(ids.has(question.id))throw new Error("Duplicate question");
  ids.add(question.id);
  const shuffled=shuffleChoices(question.choices,question.answer,random);
  return Object.freeze({id:question.id,prompt:question.prompt,why:question.why,...shuffled});
 });
 return Object.freeze(view);
}
/** @param {number} choice @param {{answer:number,canonicalOrder:readonly number[]}} question */
function grade(choice,question){
 if(!Number.isInteger(choice)||choice<0||choice>=question.canonicalOrder.length)return null;
 return Object.freeze({correct:choice===question.answer,canonicalChoice:question.canonicalOrder[choice]});
}
const api=Object.freeze({prepare,shuffleChoices,grade});
if(typeof module==="object"&&module.exports)module.exports=api;
root.SchoolQuizPresentation=api;
})(typeof window==="object"?window:globalThis);
