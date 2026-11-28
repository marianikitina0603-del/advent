"use strict";
(()=>{
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const preview=query.get("preview")==="1";
let exam=query.get("exam")==="ege"?"ege":"oge";
const collection=window.ChronburgCollection.mount($("chronburgCollection"),exam);
const stages=["Несущие балки","Настил","Перила","Фонари"];
let bank=null,progress=null,demo=false,demoData={solved:0,errors:0},activeTask=-1,reserve=false,review=false,busy=false,prevFocus=null,sound=false,audio=null,armed=false,selected=-1,angle=0,feedback="",finalTimer=null,finalPlaying=false;
const steps=()=>exam==="ege"?4:3;
const key=()=> "chronburg:2026:day09:"+exam+":v1";
const initial=()=>({solved:[],errors:[],hints:0,complete:false});
function load(){try{const x=JSON.parse(localStorage.getItem(key()));if(x&&Array.isArray(x.solved)){const solved=[];while(solved.length<steps()&&x.solved.includes(solved.length))solved.push(solved.length);return {solved,errors:Array.isArray(x.errors)?x.errors:[],hints:0,complete:solved.length===steps()}}}catch(e){}return initial()}
function save(){try{localStorage.setItem(key(),JSON.stringify(progress))}catch(e){feedback="Не удалось сохранить прогресс."}}
const count=()=>demo?demoData.solved:progress.solved.length;
const errors=()=>demo?demoData.errors:progress.errors.length;
const finished=()=>count()===steps();
const tasks=()=>bank?.exams?.[exam];
const stage=()=>Math.min(count(),3);
function soundNote(freq=590){if(!sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch(e){}}
const path="assets/locations/day09_";
const root=$("garlandSVG");
const frames=[0,1,2,3].map(i=>{const img=document.createElement("img");img.src=path+"bridge_"+i+".webp";img.className="bridge-frame";img.alt="";img.draggable=false;root.append(img);return img});
const sleigh=document.createElement("img");sleigh.src="assets/locations/day05_sleigh_tree.png";sleigh.className="bridge-sleigh";sleigh.alt="Сани с ёлочкой";root.append(sleigh);
// Use a clipped copy of the exact final frame, not the independently generated railing,
// so the foreground rail covers the sleigh without introducing a second mismatched railing.
const foreground=document.createElement("img");foreground.src=path+"bridge_3.webp";foreground.className="bridge-foreground";foreground.alt="";root.append(foreground);
const lamps=[[28.4,33.5],[71.4,33.6],[23.4,41.4],[76.6,42.5]].map(([x,y],i)=>{const a=document.createElement("span");a.className="bridge-lamp";a.style.cssText="left:"+x+"%;top:"+y+"%;--delay:"+i*.24+"s";root.append(a);return a});
const target=document.createElement("button");target.type="button";target.className="bridge-target";target.setAttribute("aria-label","Место установки детали");target.onclick=()=>place();root.append(target);
const parts=["beam","deck","railing"].map((p,i)=>{const b=document.createElement("button");b.type="button";b.className="bridge-part";b.setAttribute("aria-label",stages[i]);const img=document.createElement("img");img.src=path+p+".webp";img.alt="";img.draggable=false;const label=document.createElement("span");label.textContent=stages[i];b.append(img,label);$("inventory").append(b);b.onclick=()=>choose(i);let start=null,ghost=null;b.addEventListener("pointerdown",e=>{if(b.disabled||e.button!==0)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};b.setPointerCapture(e.pointerId)});b.addEventListener("pointermove",e=>{if(!start||start.id!==e.pointerId)return;if(!ghost&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8){choose(i);ghost=img.cloneNode();ghost.className="bridge-drag";document.body.append(ghost)}if(ghost){ghost.style.left=e.clientX+"px";ghost.style.top=e.clientY+"px";ghost.style.transform="translate(-50%,-50%) rotate("+angle+"deg)"}});const end=e=>{if(!start)return;if(ghost){ghost.remove();ghost=null;if(e.type==="pointerup"){const r=target.getBoundingClientRect();if(e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12)place();else{feedback="Перенеси деталь в подсвеченную область.";render()}}}start=null};b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end);return b});
function choose(i){if(finished()||armed||busy||i<stage()||(!demo&&!tasks()))return;if(selected!==i){selected=i;angle=i===1?90:i===2?180:0}feedback="Проверь ориентацию и установи деталь.";render()}
function place(){if(finished()||armed||busy||(!demo&&!tasks()))return;if(stage()===3){armed=true;feedback="Фонари готовы к включению.";render();return}if(selected!==stage()){feedback="Выбери подходящую деталь для текущего этапа.";render();return}if(angle!==0){feedback="Поверни деталь в правильное положение.";render();return}armed=true;feedback="Деталь на месте. Закрепи её математическим ключом.";soundNote(550);render()}
function stopAnimation(){if(finalTimer!==null)clearTimeout(finalTimer);finalTimer=null;finalPlaying=false;busy=false;armed=false;selected=-1;angle=0;sleigh.classList.remove("travel")}
function runFinal(){finalPlaying=true;busy=true;render();sleigh.classList.remove("travel");void sleigh.offsetWidth;sleigh.classList.add("travel");finalTimer=setTimeout(()=>{finalTimer=null;finalPlaying=false;busy=false;render()},window.matchMedia("(prefers-reduced-motion: reduce)").matches?100:6800)}
function fault(){soundNote(310)}
function link(){return "index.html?exam="+exam+(preview?"&preview=1":"")}
function render(){const s=stage(),done=finished(),ready=demo||!!tasks();const frame=Math.min(3,s+(armed&&s<3?1:0));frames.forEach((f,i)=>f.classList.toggle("visible",i===frame));root.dataset.finished=String(done);root.dataset.frame=String(frame);target.hidden=done||armed||!ready||s===3;target.dataset.step=s;foreground.hidden=!done;sleigh.hidden=!done;lamps.forEach(a=>a.classList.toggle("lit",done));parts.forEach((b,i)=>{b.disabled=!ready||done||armed||busy||i<s;b.classList.toggle("chosen",selected===i);b.classList.toggle("installed",i<s||armed&&i===s);b.firstChild.style.transform="rotate("+(selected===i?angle:0)+"deg)"});$("rotatePart").disabled=!ready||selected<0||armed||done||busy;$("placePart").disabled=!ready||armed||done||busy||(s<3&&selected<0);$("placePart").textContent=s===3?"Подготовить фонари":"Установить деталь";$("buildFeedback").textContent=feedback;$("oge").className="btn "+(exam==="oge"?"selected":"secondary");$("ege").className="btn "+(exam==="ege"?"selected":"secondary");$("examPill").textContent=exam==="oge"?"ОГЭ":"ЕГЭ профиль";$("stagePill").textContent=done?"Мост восстановлен!":stages[s];$("stageCount").textContent=count()+" из "+steps()+" заданий";$("litCount").textContent=Math.min(count(),3)+" из 3 деталей";$("errorCount").textContent="Ошибки: "+errors();$("meterText").textContent="Готовность "+Math.round(count()/steps()*100)+"%";$("meterFill").style.width=count()/steps()*100+"%";$("sceneLabel").textContent=done?"Мост восстановлен!":stages[s];$("finishPanel").classList.toggle("hidden",!done||busy);$("finishText").textContent=demo?"Демонстрация завершена. Награда не сохранена.":"Девятая Искра времени спасена!";$("reviewTask").disabled=!tasks()||demo;$("openTask").classList.toggle("hidden",done);$("openTask").disabled=!tasks()||demo||done||!armed||busy;$("openTask").textContent=armed?"Открыть задание "+(count()+1):"Сначала установи деталь";$("status").textContent=done?"Мост восстановлен.":!ready?"Задания ожидают публикации.":armed?"Деталь на месте. Реши задачу.":"Выбери и установи: "+stages[s];$("tikText").textContent=done?"Тик: «Ёлочка пересекла реку! Девятая Искра спасена!»":"Тик: «Вернём городу переправу!»";$("teacherPanel").classList.toggle("hidden",!preview);$("demoToggle").textContent=demo?"Выключить демонстрацию":"Включить демонстрацию";$("demoStatus").textContent=demo?"Демонстрация без сохранения. Установи деталь, затем имитируй ответ.":"Демонстрация выключена.";$("demoWrong").disabled=!demo||done||!armed||busy;$("demoCorrect").disabled=!demo||done||!armed||busy;$("mapLink").href=link();$("finishMap").href=link();$("routeList").replaceChildren();stages.slice(0,steps()).forEach((name,i)=>{const d=document.createElement("div");d.className="light-route "+(i<count()?"done":i===count()?"current":"");d.textContent=(i+1)+". "+name+(i<count()?" ✓":"");$("routeList").append(d)});collection.refresh(exam)}
$("rotatePart").onclick=()=>{if(selected>=0&&!armed){angle=(angle+90)%360;render()}};
$("placePart").onclick=place;
function numeric(raw){
 const s=String(raw??"").replace(/\s/g,"").replace(",",".").replace("−","-");
 if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\/-?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(s))return NaN;
 const v=s.split("/");if(v.length===2&&Number(v[1])===0)return NaN;
 return v.length===2?Number(v[0])/Number(v[1]):Number(v[0]);
}
function validateBank(x){
 if(x?.kind!=="chronburg-private-day9"||x.day!==9||!x.exams)throw Error("Это не комплект дня 9");
 for(const e of ["oge","ege"]){
  if(!Array.isArray(x.exams[e])||x.exams[e].length!==(e==="ege"?4:3))throw Error(e+": неверное число заданий");
  for(const [i,t] of x.exams[e].entries()){
   if(!t?.text||!t.reserve?.text||t.answer===undefined||t.reserve.answer===undefined)throw Error(e+" №"+(i+1)+": нет основного задания или резерва");
   if(!Number.isFinite(numeric(t.answer))||!Number.isFinite(numeric(t.reserve.answer)))throw Error(e+" №"+(i+1)+": неверный числовой ключ");
  }
 }
 return x;
}
function currentTask(){const t=tasks()?.[activeTask];return t?(reserve?t.reserve:t):null}
function reply(s){$("taskReply").textContent=s}
function showTask(){
 const t=currentTask();if(!t)return;
 $("taskTitle").textContent=(reserve?"Резервный аналог":"Ключ моста")+" "+(activeTask+1)+" из "+steps();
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
 $("answer").value="";
 const attempted=progress.errors.some(x=>x.task===activeTask+1);
 $("reserve").classList.toggle("hidden",review||reserve||!attempted);
 reply(review?"Повторение не изменяет прогресс.":"Реши задачу и закрепи деталь.");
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
 const got=numeric($("answer").value),want=numeric(t.answer);
 if(!Number.isFinite(got)){reply("Введи числовой ответ (для дроби можно использовать /).");return}
 if(!Number.isFinite(want)){reply("Не удалось проверить ключ задания. Сообщи преподавателю.");return}
 if(Math.abs(got-want)>1e-8){
  if(review){reply("Проверь вычисления и попробуй снова.");return}
  progress.errors.push({task:activeTask+1,reserve,time:new Date().toISOString()});save();fault();
  $("errorCount").textContent="Ошибки: "+errors();
  reply("Проверь решение и повтори ответ. Уже закреплённые детали сохраняются.");
  if(!reserve)$("reserve").classList.remove("hidden");
  return;
 }
 if(review){reply("Верно! Это задание уже было решено.");soundNote(720);return}
 const old=count();
 progress.solved.push(activeTask);
 progress.solved=[...new Set(progress.solved)].sort((a,b)=>a-b);
 progress.complete=progress.solved.length===steps();
 save();closeTask();armed=false;selected=-1;angle=0;feedback="Деталь закреплена!";soundNote(720);if(finished())runFinal();else render();
}
function toggleDemo(){if(!preview)return;stopAnimation();closeTask();demo=!demo;demoData={solved:0,errors:0};feedback="";render()}
function demoWrong(){if(!demo||finished()||!armed||busy)return;demoData.errors++;feedback="Проверь решение и повтори ответ.";fault();render()}
function demoCorrect(){if(!demo||finished()||!armed||busy)return;demoData.solved++;armed=false;selected=-1;angle=0;feedback="Деталь закреплена!";if(finished())runFinal();else render()}
function changeExam(e){if(e===exam)return;stopAnimation();closeTask();demo=false;exam=e;progress=load();feedback="";history.replaceState({},"","day09.html?exam="+exam+(preview?"&preview=1":""));render()}
function exportProgress(){
 const content=JSON.stringify({app:"chronburg",day:9,exam,progress},null,2);
 const url=URL.createObjectURL(new Blob([content],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download="chronburg-day09-"+exam+"-progress.json";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1200);
}
$("oge").onclick=()=>changeExam("oge");$("ege").onclick=()=>changeExam("ege");
$("openTask").onclick=()=>openTask(count());$("reviewTask").onclick=()=>openTask(0,true);
$("closeTask").onclick=closeTask;$("check").onclick=check;
$("answer").addEventListener("keydown",e=>{if(e.key==="Enter")check()});
$("dialog").addEventListener("click",e=>{if(e.target===$("dialog"))closeTask()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeTask()});
$("reserve").onclick=()=>{reserve=true;showTask();reply("Это резервный аналог: при верном решении восстановление продолжится.")};
$("hint").onclick=()=>{const t=currentTask();if(!t)return;reply(t.hint||"Выпиши известные данные и внимательно проверь последовательность вычислений.");if(!review){progress.hints++;save()}};
$("sound").onclick=()=>{sound=!sound;$("sound").textContent=sound?"♫ Звук: вкл.":"♪ Звук: выкл.";if(sound)soundNote(550)};
$("exportProgress").onclick=exportProgress;
$("demoToggle").onclick=toggleDemo;$("demoWrong").onclick=demoWrong;$("demoCorrect").onclick=demoCorrect;
$("resetProgress").onclick=()=>{
 if(!preview||!confirm("Сбросить результаты 9 декабря для "+exam.toUpperCase()+"?"))return;
 stopAnimation();closeTask();demo=false;progress=initial();save();render();
};
$("importTasks").onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{bank=validateBank(JSON.parse(await file.text()));$("importStatus").textContent="✓ Локально загружен комплект с резервами.";demo=false;stopAnimation();render()}
 catch(err){$("importStatus").textContent="Ошибка: "+err.message}
 e.target.value="";
};
for(const value of ["1","2","3","4","5","6","7","8","9","0","/","−",",","⌫"]){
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
window.ChronburgRelease.attach({day:9,onReady:x=>{try{bank=validateBank(x);render();return true}catch(e){return false}},onStatus:(msg,kind)=>{const s=$("releaseStatus");s.textContent=msg;s.dataset.status=kind}});
window.addEventListener("pageshow",()=>{if(!demo){stopAnimation();progress=load();render()}});
})();