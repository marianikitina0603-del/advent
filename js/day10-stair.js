"use strict";
(()=>{
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const preview=query.get("preview")==="1";
let exam=query.get("exam")==="ege"?"ege":"oge";
const collection=window.ChronburgCollection.mount($("chronburgCollection"),exam);
const stages=["Нижнее созвездие","Среднее созвездие","Верхнее созвездие","Созвездие вершины"];
let bank=null,progress=null,demo=false,demoData={solved:0,errors:0},activeTask=-1,reserve=false,review=false,busy=false,prevFocus=null,sound=false,audio=null,armed=false,selected=-1,feedback="",finalTimer=null,finalPlaying=false;
const steps=()=>exam==="ege"?4:3;
const key=()=> "chronburg:2026:day10:"+exam+":v1";
const initial=()=>({solved:[],errors:[],hints:0,complete:false});
function load(){try{const x=JSON.parse(localStorage.getItem(key()));if(x&&Array.isArray(x.solved)){const solved=[];while(solved.length<steps()&&x.solved.includes(solved.length))solved.push(solved.length);return {solved,errors:Array.isArray(x.errors)?x.errors:[],hints:0,complete:solved.length===steps()}}}catch(e){}return initial()}
function save(){try{localStorage.setItem(key(),JSON.stringify(progress))}catch(e){feedback="Не удалось сохранить прогресс."}}
const count=()=>demo?demoData.solved:progress.solved.length;
const errors=()=>demo?demoData.errors:progress.errors.length;
const finished=()=>count()===steps();
const tasks=()=>bank?.exams?.[exam];
function soundNote(freq=590){if(!sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch(e){}}
const path="assets/locations/day10_",root=$("garlandSVG");
const layers=["stair_seg1","summit","star_glow","star_crystal"].map(name=>{const a=document.createElement("img");a.src=path+name+".webp";a.alt="";a.className="star-art "+name;a.draggable=false;root.append(a);return a});
const points=[[[21.5,78.5],[29.5,68.5],[36.5,72.5],[41.5,62.5]],[[43.5,61.5],[50.5,51.5],[56.5,56.5],[61.5,46.5]],[[62.5,45.5],[68.5,35.5],[74.5,40.5],[79.5,30.5]],[[77,22],[82,12],[90,17],[87,27]]];
const NS="http://www.w3.org/2000/svg",svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 1600 900");svg.setAttribute("class","star-lines");root.append(svg);
let connected=0,drag=false,dragId=null;
const buttons=points.map((group,s)=>group.map(([x,y],i)=>{const b=document.createElement("button");b.type="button";b.className="star-node";b.style.left=x+"%";b.style.top=y+"%";b.setAttribute("aria-label","Звезда "+(i+1)+" созвездия "+(s+1));b.innerHTML='<span aria-hidden="true"></span>';root.append(b);b.addEventListener("pointerdown",e=>{if(b.disabled)return;drag=true;dragId=e.pointerId;b.setPointerCapture(e.pointerId);hit(s,i);e.preventDefault()});b.addEventListener("pointermove",e=>{if(!drag||dragId!==e.pointerId)return;const el=document.elementFromPoint(e.clientX,e.clientY)?.closest(".star-node");if(el){const v=buttons[count()]?.indexOf(el);if(v>=0)hit(count(),v)}});b.addEventListener("pointerup",()=>{drag=false;dragId=null});b.addEventListener("pointercancel",()=>{drag=false;dragId=null});b.addEventListener("click",e=>{if(e.detail===0)hit(s,i)});return b}));
function hit(s,i){if(s!==count()||armed||finished()||busy||(!demo&&!tasks()))return;if(i<connected)return;if(i!==connected){feedback="Продолжи от следующей светящейся звезды.";render();return}connected++;soundNote(440+i*90);if(connected===points[s].length){armed=true;feedback="Созвездие восстановлено! Открой математический ключ."}else feedback="Соедини следующую звезду.";render()}
function draw(){svg.replaceChildren();for(let s=0;s<steps();s++){let n=s<count()?4:s===count()?connected:0;if(n>1){let l=document.createElementNS(NS,"polyline");l.setAttribute("points",points[s].slice(0,n).map(([x,y])=>x*16+","+y*9).join(" "));l.setAttribute("class","star-line");svg.append(l)}buttons[s].forEach((b,i)=>{b.hidden=s>count();b.disabled=s!==count()||armed||busy||finished()||(!demo&&!tasks());b.classList.toggle("lit",i<n);b.classList.toggle("next",s===count()&&i===connected&&!armed&&!finished())})}for(let s=steps();s<4;s++)buttons[s].forEach(b=>b.hidden=true)}
function stopAnimation(){if(finalTimer!==null)clearTimeout(finalTimer);finalTimer=null;finalPlaying=false;busy=false;armed=false;connected=0;selected=-1;drag=false;dragId=null}
function runFinal(){finalPlaying=true;busy=true;render();finalTimer=setTimeout(()=>{finalTimer=null;busy=false;finalPlaying=false;render()},1500)}
function fault(){soundNote(310)}
function link(){return "index.html?exam="+exam+(preview?"&preview=1":"")}
function render(){const done=finished(),ready=demo||!!tasks();root.dataset.flight=String(Math.min(count(),3));layers.forEach((a,i)=>a.classList.toggle("visible",i===0?count()>0:done));draw();$("clearStars").disabled=done||busy||!ready||!connected;$("buildFeedback").textContent=feedback;$("oge").className="btn "+(exam==="oge"?"selected":"secondary");$("ege").className="btn "+(exam==="ege"?"selected":"secondary");$("examPill").textContent=exam==="oge"?"ОГЭ":"ЕГЭ профиль";$("stagePill").textContent=done?"Лестница восстановлена!":stages[count()];$("stageCount").textContent=count()+" из "+steps()+" заданий";$("litCount").textContent=count()+" из "+steps()+" созвездий";$("errorCount").textContent="Ошибки: "+errors();$("meterText").textContent="Готовность "+Math.round(count()/steps()*100)+"%";$("meterFill").style.width=count()/steps()*100+"%";$("sceneLabel").textContent=done?"Небесная звезда сияет!":stages[count()];$("finishPanel").classList.toggle("hidden",!done||busy);$("finishText").textContent=demo?"Демонстрация завершена. Награда не сохранена.":"Десятая Искра времени спасена!";$("reviewTask").disabled=!tasks()||demo;$("openTask").classList.toggle("hidden",done);$("openTask").disabled=!tasks()||demo||done||!armed||busy;$("openTask").textContent=armed?"Открыть задание "+(count()+1):"Сначала соедини звёзды";$("status").textContent=done?"Лестница восстановлена.":!ready?"Задания ожидают публикации.":armed?"Созвездие готово. Реши задачу.":"Соедини звёзды по порядку."; $("tikText").textContent=done?"Тик: «Небесная звезда вернулась! Десятая Искра спасена!»":"Тик: «Соедини звёзды, и лестница появится вновь!»";$("teacherPanel").classList.toggle("hidden",!preview);$("demoToggle").textContent=demo?"Выключить демонстрацию":"Включить демонстрацию";$("demoStatus").textContent=demo?"Соедини звёзды, затем имитируй ответ. Результат не сохраняется.":"Демонстрация выключена.";$("demoWrong").disabled=!demo||done||!armed||busy;$("demoCorrect").disabled=!demo||done||!armed||busy;$("mapLink").href=link();$("finishMap").href=link();$("routeList").replaceChildren();stages.slice(0,steps()).forEach((name,i)=>{const d=document.createElement("div");d.className="light-route "+(i<count()?"done":i===count()?"current":"");d.textContent=(i+1)+". "+name+(i<count()?" ✓":"");$("routeList").append(d)});collection.refresh(exam)}
$("clearStars").onclick=()=>{closeTask();connected=0;armed=false;feedback="Соедини звёзды заново.";render()};
function validateBank(x){
 if(x?.kind!=="chronburg-private-day10"||x.day!==10||!x.exams)throw Error("Это не комплект дня 10");
 for(const e of ["oge","ege"]){
  if(!Array.isArray(x.exams[e])||x.exams[e].length!==(e==="ege"?4:3))throw Error(e+": неверное число заданий");
  for(const [i,t] of x.exams[e].entries()){
   if(!t?.text||!t.reserve?.text||t.answer===undefined||t.reserve.answer===undefined)throw Error(e+" №"+(i+1)+": нет основного задания или резерва");
   if(!window.ChronburgAnswers.valid(t)||!window.ChronburgAnswers.valid(t.reserve))throw Error(e+" №"+(i+1)+": неверный ключ ответа");
  }
 }
 return x;
}
function currentTask(){const t=tasks()?.[activeTask];return t?(reserve?t.reserve:t):null}
function reply(s){$("taskReply").textContent=s}
function showTask(){
 const t=currentTask();if(!t)return;
 $("taskTitle").textContent=(reserve?"Резервный аналог":"Звёздный ключ")+" "+(activeTask+1)+" из "+steps();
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
 $("answer").value="";$("answer").inputMode=(t.answer_type||"number")==="number"?"decimal":"text";$("answer").placeholder=({number_set:"Корни через ;",pi_set:"Корни с π через ;",trig_general:"Общее решение, серии через ;"})[t.answer_type]||"Ответ";
 const attempted=progress.errors.some(x=>x.task===activeTask+1);
 $("reserve").classList.toggle("hidden",review||reserve||!attempted);
 reply(review?"Повторение не изменяет прогресс.":"Реши задачу, чтобы материализовать лестницу.");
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
 if(!String($("answer").value).trim()){reply("Введи ответ.");return}
 if(!window.ChronburgAnswers.match($("answer").value,t)){
  if(review){reply("Проверь вычисления и попробуй снова.");return}
  progress.errors.push({task:activeTask+1,reserve,time:new Date().toISOString()});save();fault();
  $("errorCount").textContent="Ошибки: "+errors();
  reply("Проверь решение и повтори ответ. Созвездие и восстановленные пролёты сохраняются.");
  if(!reserve)$("reserve").classList.remove("hidden");
  return;
 }
 if(review){reply("Верно! Это задание уже было решено.");soundNote(720);return}
 const old=count();
 progress.solved.push(activeTask);
 progress.solved=[...new Set(progress.solved)].sort((a,b)=>a-b);
 progress.complete=progress.solved.length===steps();
 save();closeTask();armed=false;connected=0;feedback="Пролёт материализован!";soundNote(720);if(finished())runFinal();else render();
}
function toggleDemo(){if(!preview)return;stopAnimation();closeTask();demo=!demo;demoData={solved:0,errors:0};feedback="";render()}
function demoWrong(){if(!demo||finished()||!armed||busy)return;demoData.errors++;feedback="Проверь решение и повтори ответ.";fault();render()}
function demoCorrect(){if(!demo||finished()||!armed||busy)return;demoData.solved++;armed=false;connected=0;feedback="Пролёт материализован!";if(finished())runFinal();else render()}
function changeExam(e){if(e===exam)return;stopAnimation();closeTask();demo=false;exam=e;progress=load();feedback="";history.replaceState({},"","day10.html?exam="+exam+(preview?"&preview=1":""));render()}
function exportProgress(){
 const content=JSON.stringify({app:"chronburg",day:10,exam,progress},null,2);
 const url=URL.createObjectURL(new Blob([content],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download="chronburg-day10-"+exam+"-progress.json";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1200);
}
$("oge").onclick=()=>changeExam("oge");$("ege").onclick=()=>changeExam("ege");
$("openTask").onclick=()=>openTask(count());$("reviewTask").onclick=()=>openTask(0,true);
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
 if(!preview||!confirm("Сбросить результаты 10 декабря для "+exam.toUpperCase()+"?"))return;
 stopAnimation();closeTask();demo=false;progress=initial();save();render();
};
$("importTasks").onchange=async e=>{
 const file=e.target.files?.[0];if(!preview||!file)return;
 try{bank=validateBank(JSON.parse(await file.text()));$("importStatus").textContent="✓ Локально загружен комплект с резервами.";demo=false;stopAnimation();render()}
 catch(err){$("importStatus").textContent="Ошибка: "+err.message}
 e.target.value="";
};
for(const value of ["1","2","3","4","5","6","7","8","9","0","/","−",",",";","π","n","+","*","⌫"]){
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
window.ChronburgRelease.attach({day:10,onReady:x=>{try{bank=validateBank(x);render();return true}catch(e){return false}},onStatus:(msg,kind)=>{const s=$("releaseStatus");s.textContent=msg;s.dataset.status=kind}});
window.addEventListener("pageshow",()=>{if(!demo){stopAnimation();progress=load();render()}});
})();