import test from "node:test";
import assert from "node:assert/strict";
import {analyze,initial,commit,undo,wellFormed} from "../site/model.mjs";
const seg=new Intl.Segmenter("und",{granularity:"grapheme"});
const cases=[
 ["A",[[0,1]],1,1,1],["e\u0301",[[0,2]],2,2,3],["é",[[0,1]],1,1,2],
 ["👨‍👩‍👧‍👦",[[0,11]],11,7,25],["🇮🇳",[[0,4]],4,2,8],
 ["A\r\nB",[[0,1],[1,3],[3,4]],4,4,4],["",[],0,0,0],
 ["नमस्ते",[[0,1],[1,2],[2,6]],6,6,18]
];
test("Fixed curated boundaries, lengths and normalization",()=>{
 for(const [raw,offsets,units,points,bytes] of cases){
  const a=analyze({raw,mode:"raw"},seg);
  assert.deepEqual(a.clusters.map(c=>[c.start,c.end]),offsets);
  assert.deepEqual([a.units,a.points,a.bytes],[units,points,bytes]);
  assert.equal(a.clusters.map(c=>c.segment).join(""),raw);
 }
 const a=analyze({raw:"e\u0301",mode:"NFC"},seg);
 assert.deepEqual([a.effective,a.rawUnits,a.units,a.points,a.bytes],["é",2,1,1,2]);
 const b=analyze({raw:"é",mode:"NFD"},seg);
 assert.deepEqual([b.effective,b.rawUnits,b.units,b.points,b.bytes],["e\u0301",1,2,2,3]);
});
test("Safe delimiter concatenation, independent expected offsets and byte counts",()=>{
 for(const [x,xoff,xu,xp,xb] of cases)for(const [y,yoff,yu,yp,yb] of cases){
  const a=analyze({raw:x+"|"+y,mode:"raw"},seg);
  const expected=[...xoff,[xu,xu+1],...yoff.map(([s,e])=>[s+xu+1,e+xu+1])];
  assert.deepEqual(a.clusters.map(c=>[c.start,c.end]),expected);
  assert.deepEqual([a.units,a.points,a.bytes],[xu+1+yu,xp+1+yp,xb+1+yb]);
  assert.equal(a.clusters.reduce((n,c)=>n+c.bytes,0),a.bytes);
 }
});
test("Input validation and immutable transactions",()=>{
 assert.equal(wellFormed("😀"),true);
 for(const raw of ["\ud800","\udc00","a\ud800b","\ud800\ud800","a".repeat(81)])
  assert.throws(()=>analyze({raw,mode:"raw"},seg),RangeError);
 assert.equal(analyze({raw:"a".repeat(80),mode:"raw"},seg).units,80);
 assert.throws(()=>analyze(initial,null),/unavailable/);
 let applied={...initial},history=[],draft={raw:"é",mode:"NFD"};
 ({applied,history}=commit(applied,draft,history,seg));assert.equal(history.length,1);
 ({applied,history}=commit(applied,draft,history,seg));assert.equal(history.length,1);
 ({applied,history}=undo(applied,history));assert.deepEqual(applied,initial);
});
