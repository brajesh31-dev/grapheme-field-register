import {initial,presets,analyze,commit,undo,equal} from "./model.mjs";
const $=id=>document.getElementById(id);
let segmenter;
try{segmenter=new Intl.Segmenter("und",{granularity:"grapheme"});}catch{}
let applied={...initial},draft={...initial},history=[];
const text=(id,s)=>{$(id).textContent=s};
const label=s=>s==="\r\n"?"CRLF":s==="\n"?"LF":s==="\r"?"CR":s===" "?"SPACE":s;
function sync(){
 $("raw").value=draft.raw;
 $("mode").value=draft.mode;
}
function draw(target,rows){
 const container=$(target);
 container.replaceChildren();
 rows.forEach((r,i)=>{
  const tile=document.createElement("div");
  const char=document.createElement("b");
  char.textContent=label(r.segment);
  const meta=document.createElement("span");
  meta.textContent=(i+1)+" · "+r.start+"–"+r.end;
  tile.append(char,meta);
  container.append(tile);
 });
 if(!rows.length)container.textContent="Empty text";
}
function receipt(model,state){
 return model.clusters.length+" clusters · "+model.points+" code points · "+
  model.units+" UTF-16 units · "+model.bytes+" UTF-8 bytes · "+
  state.mode+" · raw "+model.rawUnits+" units";
}
function table(rows){
 $("rows").replaceChildren();
 for(const r of rows){
  const row=document.createElement("tr");
  for(const v of [label(r.segment),r.start,r.end,r.points.join(" "),r.bytes]){
   const cell=document.createElement("td");cell.textContent=v;row.append(cell);
  }
  $("rows").append(row);
 }
}
function render(message){
 if(!segmenter){
  text("status","Grapheme segmentation is unavailable in this browser");
  text("applied-receipt","No result");text("draft-receipt","No result");
  $("apply").disabled=true;$("undo").disabled=true;return;
 }
 const a=analyze(applied,segmenter);
 text("applied-receipt",receipt(a,applied));draw("tiles",a.clusters);table(a.clusters);
 try{
  const d=analyze(draft,segmenter);
  text("draft-receipt",receipt(d,draft));draw("draft-tiles",d.clusters);
  $("apply").disabled=equal(applied,draft);text("status",message);
 }catch(e){
  text("draft-receipt","Invalid input");draw("draft-tiles",[]);
  $("apply").disabled=true;text("status",e.message);
 }
 $("undo").disabled=history.length===0;text("history",history.length);
}
const names=["Decomposed café","Composed é","Family ZWJ","Flag India","CRLF","Empty"];
presets.forEach((p,i)=>{
 const b=document.createElement("button");b.id="preset-"+i;b.textContent=names[i];
 b.addEventListener("click",()=>{draft={...p};sync();render("Preset drafted");});
 $("presets").append(b);
});
$("raw").addEventListener("input",()=>{draft.raw=$("raw").value;render("Draft edited");});
$("mode").addEventListener("change",()=>{draft.mode=$("mode").value;render("Mode drafted");});
$("apply").addEventListener("click",()=>{
 ({applied,history}=commit(applied,draft,history,segmenter));render("Applied");
});
$("undo").addEventListener("click",()=>{
 ({applied,history}=undo(applied,history));draft={...applied};sync();render("Undone");
});
$("reset").addEventListener("click",()=>{
 applied={...initial};draft={...initial};history=[];sync();render("Reset");
});
sync();render("Ready");
