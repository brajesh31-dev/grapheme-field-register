export const limit=80;
export const initial={raw:"Cafe\u0301",mode:"raw"};
export const presets=[
 initial,{raw:"é",mode:"raw"},{raw:"👨‍👩‍👧‍👦",mode:"raw"},
 {raw:"🇮🇳",mode:"raw"},{raw:"A\r\nB",mode:"raw"},{raw:"",mode:"raw"}
];
export function wellFormed(s){
 for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){
   const next=s.charCodeAt(++i);
   if(!(next>=0xdc00&&next<=0xdfff))return false;
  }else if(c>=0xdc00&&c<=0xdfff)return false;
 }
 return true;
}
export function analyze(state,segmenter){
 if(typeof state.raw!=="string"||state.raw.length>limit||!wellFormed(state.raw))
  throw new RangeError("Use at most 80 UTF-16 units with no unpaired surrogate");
 if(!["raw","NFC","NFD"].includes(state.mode))throw new RangeError("Unknown mode");
 if(!segmenter)throw new Error("Grapheme segmentation is unavailable in this browser");
 const effective=state.mode==="raw"?state.raw:state.raw.normalize(state.mode);
 const clusters=[...segmenter.segment(effective)].map(({segment,index})=>({
  segment,start:index,end:index+segment.length,
  points:[...segment].map(c=>"U+"+c.codePointAt(0).toString(16).toUpperCase().padStart(4,"0")),
  bytes:new TextEncoder().encode(segment).length
 }));
 return {effective,clusters,units:effective.length,points:[...effective].length,
  bytes:new TextEncoder().encode(effective).length,rawUnits:state.raw.length};
}
export const equal=(a,b)=>a.raw===b.raw&&a.mode===b.mode;
export function commit(applied,draft,history,segmenter){
 analyze(draft,segmenter);
 return equal(applied,draft)?{applied,history}:
  {applied:{...draft},history:[...history,applied].slice(-32)};
}
export function undo(applied,history){
 return history.length?{applied:history.at(-1),history:history.slice(0,-1)}:
  {applied,history};
}
