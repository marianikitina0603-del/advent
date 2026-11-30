"use strict";
(()=>{
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const preview=query.get("preview")==="1";
let exam=query.get("exam")==="ege"?"ege":"oge";
const collection=window.ChronburgCollection.mount($("chronburgCollection"),exam);
const stages=["Тепло","Вода","Свет"];
let bank=null,progress=null,demo=false,demoData={solved:0,errors:0},activeTask=-1,reserve=false,review=false,busy=false,prevFocus=null,sound=false,audio=null,armed=false;
const steps=()=>exam==="ege"?4:3;
const key=()=> "chronburg:2026:day08:"+exam+":v1";
const initial=()=>({solved:[],errors:[],hints:0,complete:false});
function load(){try{const x=JSON.parse(localStorage.getItem(key()));if(x&&Array.isArray(x.solved))return {solved:[...new Set(x.solved.filter(n=>Number.isInteger(n)&&n>=0&&n<steps()))].sort((a,b)=>a-b),errors:Array.isArray(x.errors)?x.errors:[],hints:0,complete:x.complete===true}}catch(e){}return initial()}
function save(){try{localStorage.setItem(key(),JSON.stringify(progress))}catch(e){$("status").textContent="Не удалось сохранить прогресс."}}
const count=()=>demo?demoData.solved:progress.solved.length;
const errors=()=>demo?demoData.errors:progress.errors.length;
const finished=()=>count()===steps();
const tasks=()=>bank?.exams?.[exam];
const stage=()=>finished()?3:Math.min(2,Math.min(count(),2));
function soundNote(freq=590){if(!sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch(e){}}
const path="assets/locations/day08_";
const root=$("garlandSVG");
const art=(name,cls,style)=>{const a=document.createElement("img");a.src=path+name+".webp";a.alt="";a.className=cls;a.style.cssText=style||"";a.draggable=false;root.append(a);return a};
const effect=(cls)=>{const a=document.createElement("div");a.className=cls;root.append(a);return a};
art("frost","gh-frost");
effect("gh-heat");effect("gh-light");effect("gh-water");
art("fire","gh-fire","left:8%;top:51%;width:8%");
// Soil anchors calibrated from the supplied in-game screenshot; rear pots render first.
const trees=[[41,55,14,"fir"],[60,55,14,"pine"],[31,63,19,"fir"],[71,61,19,"pine"],[50,68,24,"fir"]].map(([x,y,w,type])=>({type,el:art(type+"_0","gh-tree","left:"+x+"%;top:"+y+"%;width:"+w+"%")}));
for(const type of ["fir","pine"])for(let i=0;i<3;i++){const a=new Image();a.src=path+type+"_"+i+".webp"}
const controls=["heat","water","lamp"].map((kind,i)=>{const b=document.createElement("button");b.type="button";b.className="gh-control gh-"+kind+"-control";b.setAttribute("aria-label",stages[i]);if(i<2){const a=document.createElement("img");a.src=path+kind+"_valve.webp";a.alt="";b.append(a)}else b.title="Включить светильник";b.onclick=()=>activate(i);root.append(b);return b});
function activate(i){if(i!==stage()||finished()||demo||!tasks())return;armed=true;render()}
function applyLights(){const s=stage();$("lightScene").dataset.stage=s;$("lightScene").classList.toggle("armed",armed);for(const t of trees){const src=path+t.type+"_"+Math.min(s,2)+".webp";if(!t.el.src.endsWith(src))t.el.src=src}controls.forEach((b,i)=>{b.disabled=finished()||i!==s||demo||!tasks();b.classList.toggle("done",i<s);b.classList.toggle("current",i===s&&!finished());b.classList.toggle("armed",i===s&&armed)})}
function stopAnimation(){busy=false;armed=false}
function fault(){armed=false;applyLights();soundNote(310)}
function link(){return "index.html?exam="+exam+(preview?"&preview=1":"")}
function render(){const s=stage(),done=finished();$("oge").className="btn "+(exam==="oge"?"selected":"secondary");$("ege").className="btn "+(exam==="ege"?"selected":"secondary");$("examPill").textContent=exam==="oge"?"ОГЭ":"ЕГЭ профиль";$("stagePill").textContent=done?"Питомник восстановлен!":stages[s]+" · "+(s+1)+"/3";$("stageCount").textContent=count()+" из "+steps()+" заданий";$("litCount").textContent=s+" из 3 систем";$("errorCount").textContent="Ошибки: "+errors();$("meterText").textContent="Готовность "+Math.round(s/3*100)+"%";$("meterFill").style.width=s/3*100+"%";$("sceneLabel").textContent=done?"Питомник ожил!":stages[s];$("finishPanel").classList.toggle("hidden",!done);$("finishText").textContent=demo?"Демонстрация завершена. Награда не сохранена.":"Восьмая Искра времени спасена!";$("reviewTask").disabled=!tasks()||demo;$("openTask").classList.toggle("hidden",done);$("openTask").disabled=demo||done||!tasks();$("openTask").textContent=!tasks()?"🔒 Задания ждут публикации":armed?"📜 Открыть задание "+(count()+1):"Активировать: "+stages[s];$("status").textContent=done?"Все деревья ожили!":armed?"Открой математическое задание.":"Восстанови систему: "+stages[s];$("tikText").textContent=done?"Тик: «Ура! Ёлочки и сосны спасены!»":"Тик: «Вернём маленьким деревьям тепло, воду и свет!»";$("teacherPanel").classList.toggle("hidden",!preview);$("demoToggle").textContent=demo?"Выключить демонстрацию":"Включить демонстрацию";$("demoStatus").textContent=demo?"Демонстрация без сохранения.":"Демонстрация выключена.";$("demoWrong").disabled=!demo||done;$("demoCorrect").disabled=!demo||done;$("mapLink").href=link();$("finishMap").href=link();$("routeList").replaceChildren();stages.forEach((name,i)=>{const b=document.createElement("button");b.type="button";b.className="light-route "+(i<s?"done":i===s?"current":"");b.textContent=(i+1)+". "+name+(i<s?" ✓":"");b.disabled=i!==s||done||demo||!tasks();b.onclick=()=>activate(i);$("routeList").append(b)});applyLights();collection.refresh(exam)}
function numeric(raw){
 const s=String(raw??"").replace(/\s/g,"").replace(",",".").replace("−","-");
 if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\/-?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(s))return NaN;
 const v=s.split("/");if(v.length===2&&Number(v[1])===0)return NaN;
 return v.length===2?Number(v[0])/Number(v[1]):Number(v[0]);
}
function symbolic(raw){return String(raw??"").toLowerCase().replace(/\s/g,"").replace(/²/g,"^2").replace(/\*\*/g,"^").replace(/[·×*]/g,"").replace(/\{(\d+)\}/g,"$1").replace(/^\((.*)\)$/,"$1")}
function validKey(t){return t.answer_type==="expression"?["t^2","8t"].includes(symbolic(t.answer)):Number.isFinite(numeric(t.answer))}
function validateBank(x){
 if(x?.kind!=="chronburg-private-day8"||x.day!==8||!x.exams)throw Error("Это не комплект дня 8");
 for(const e of ["oge","ege"]){
  if(!Array.isArray(x.exams[e])||x.exams[e].length!==(e==="ege"?4:3))throw Error(e+": неверное число заданий");
  for(const [i,t] of x.exams[e].entries()){
   if(!t?.text||!t.reserve?.text||t.answer===undefined||t.reserve.answer===undefined)throw Error(e+" №"+(i+1)+": нет основного задания или резерва");
   if(!validKey(t)||!validKey(t.reserve))throw Error(e+" №"+(i+1)+": неверный числовой ключ");
  }
 }
 return x;
}
function currentTask(){const t=tasks()?.[activeTask];return t?(reserve?t.reserve:t):null}
function reply(s){$("taskReply").textContent=s}
function showTask(){
 const t=currentTask();if(!t)return;
 $("taskTitle").textContent=(reserve?"Резервный аналог":"Ключ оранжереи")+" "+(activeTask+1)+" из "+steps();
 window.ChronburgMath.render($("taskText"),t.text,choice=>{$("answer").value=String(choice)});
 $("taskFigure").replaceChildren();
 if(t.image&&/^assets\/pic\/[a-z0-9_./-]+$/i.test(t.image)){
  const img=document.createElement("img");img.src=t.image;img.alt="Рисунок к заданию";$("taskFigure").append(img);
 }
 if(Array.isArray(t.table?.columns)&&Array.isArray(t.table.rows)){
  const table=document.createElement("table");
  const head=document.createElement("tr");for(const v of t.table.columns){const th=document.createElement("th");th.textContent=String(v);head.append(th)}table.append(head);
  for(const row of t.table.rows){const tr=document.createElement("tr");for(const v of row){const td=document.createElement("td");td.textContent=String(v);tr.append(td)}table.append(tr)}
  $("taskFigure").append(table);
 }
 $("answer").value="";$("answer").inputMode=t.answer_type==="expression"?"text":"decimal";$("answer").placeholder=t.answer_type==="expression"?"Выражение через t":"Ответ";$("answer").setAttribute("aria-label",t.answer_type==="expression"?"Выражение через t":"Числовой ответ");
 const attempted=progress.errors.some(x=>x.task===activeTask+1);
 $("reserve").classList.toggle("hidden",review||reserve||!attempted);
 reply(review?"Повторение не изменяет прогресс.":"Реши задачу и восстанови систему.");
}
function openTask(i,asReview=false){
 if(demo||busy||!tasks()||i<0||i>=steps()||(!asReview&&(!armed||i!==count())))return;
 activeTask=i;reserve=false;review=asReview;showTask();prevFocus=document.activeElement;
 $("dialog").classList.remove("hidden");document.body.style.overflow="hidden";$("closeTask").focus();
}
function closeTask(){
 if($("dialog").classList.contains("hidden"))return;
 $("dialog").classList.add("hidden");document.body.style.overflow="";
 if(prevFocus?.isConnected)prevFocus.focus();prevFocus=null;
}
function check(){
 if(busy||$("dialog").classList.contains("hidden"))return;
 const t=currentTask();if(!t)return;
 const expr=t.answer_type==="expression";const got=expr?symbolic($("answer").value):numeric($("answer").value),want=expr?symbolic(t.answer):numeric(t.answer);
 if(expr?!got:!Number.isFinite(got)){reply(expr?"Введи выражение через t.":"Введи числовой ответ (для дроби можно использовать /).");return}
 if(!validKey(t)){reply("Не удалось проверить ключ задания. Сообщи преподавателю.");return}
 if(expr?!(got===want||(want==="t^2"&&got==="tt")||(want==="8t"&&got==="t8")):Math.abs(got-want)>1e-8){
  if(review){reply("Проверь вычисления и попробуй снова.");return}
  progress.errors.push({task:activeTask+1,reserve,time:new Date().toISOString()});save();fault();
  $("errorCount").textContent="Ошибки: "+errors();
  reply("Проверь решение и повтори ответ. Уже восстановленные системы сохраняются.");
  if(!reserve)$("reserve").classList.remove("hidden");
  return;
 }
 if(review){reply("Верно! Это задание уже было решено.");soundNote(720);return}
 const old=count();
 progress.solved.push(activeTask);
 progress.solved=[...new Set(progress.solved)].sort((a,b)=>a-b);
 progress.complete=progress.solved.length===steps();
 save();closeTask();armed=false;soundNote(720);render();
}
function toggleDemo(){if(!preview)return;closeTask();demo=!demo;armed=false;demoData={solved:0,errors:0};render()}
function demoWrong(){if(!demo||finished())return;demoData.errors++;fault();render()}
function demoCorrect(){if(!demo||finished())return;demoData.solved++;render()}
function changeExam(e){if(e===exam)return;closeTask();demo=false;armed=false;exam=e;progress=load();history.replaceState({},"","day08.html?exam="+exam+(preview?"&preview=1":""));render()}
function exportProgress(){
 const content=JSON.stringify({app:"chronburg",day:8,exam,progress},null,2);
 const url=URL.createObjectURL(new Blob([content],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download="chronburg-day08-"+exam+"-progress.json";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1200);
}
$("oge").onclick=()=>changeExam("oge");$("ege").onclick=()=>changeExam("ege");
$("openTask").onclick=()=>{if(!armed)activate(stage());else openTask(count())};$("reviewTask").onclick=()=>openTask(0,true);
$("closeTask").onclick=closeTask;$("check").onclick=check;
$("answer").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();check()}});
$("dialog").addEventListener("click",e=>{if(e.target===$("dialog"))closeTask()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeTask()});
$("reserve").onclick=()=>{reserve=true;showTask();reply("Это резервный аналог: при верном решении восстановление продолжится.")};
$("hint").onclick=()=>{const t=currentTask();if(!t)return;reply(t.hint||"Выпиши известные данные и внимательно проверь последовательность вычислений.");if(!review){progress.hints++;save()}};
$("sound").onclick=()=>{sound=!sound;$("sound").textContent=sound?"♫ Звук: вкл.":"♪ Звук: выкл.";if(sound)soundNote(550)};
$("exportProgress").onclick=exportProgress;
$("demoToggle").onclick=toggleDemo;$("demoWrong").onclick=demoWrong;$("demoCorrect").onclick=demoCorrect;
$("resetProgress").onclick=()=>{
 if(!preview||!confirm("Сбросить результаты 8 декабря для "+exam.toUpperCase()+"?"))return;
 stopAnimation();closeTask();demo=false;progress=initial();save();render();
};
$("importTasks").onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{bank=validateBank(JSON.parse(await file.text()));$("importStatus").textContent="✓ Локально загружен комплект с резервами.";demo=false;stopAnimation();render()}
 catch(err){$("importStatus").textContent="Ошибка: "+err.message}
 e.target.value="";
};
for(const value of ["1","2","3","4","5","6","7","8","9","0","/","−",",","t","^","*","⌫"]){
 const button=document.createElement("button");button.type="button";button.textContent=value;
 button.onclick=()=>{const input=$("answer");input.value=value==="⌫"?input.value.slice(0,-1):input.value+(value==="−"?"-":value);input.focus()};
 $("keys").append(button);
}
const canvas=$("scratch"),ctx=canvas.getContext("2d");let drawing=false;
function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]}
canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.setPointerCapture(e.pointerId);const [x,y]=point(e);ctx.beginPath();ctx.moveTo(x,y);e.preventDefault()});
canvas.addEventListener("pointermove",e=>{if(!drawing)return;const [x,y]=point(e);ctx.lineTo(x,y);ctx.strokeStyle="#2e455d";ctx.lineWidth=3;ctx.lineCap="round";ctx.stroke()});
canvas.addEventListener("pointerup",()=>drawing=false);canvas.addEventListener("pointercancel",()=>drawing=false);
$("scratchToggle").onclick=()=>$("scratchWrap").classList.toggle("hidden");
$("clearScratch").onclick=()=>ctx.clearRect(0,0,canvas.width,canvas.height);
progress=load();render();
window.ChronburgRelease.attach({day:8,onReady:x=>{try{bank=validateBank(x);render();return true}catch(e){return false}},onStatus:(msg,kind)=>{const s=$("releaseStatus");s.textContent=msg;s.dataset.status=kind}});
window.addEventListener("pageshow",()=>{if(!demo){progress=load();armed=false;render()}});
})();