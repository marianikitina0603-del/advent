"use strict";
window.ChronburgCollection=(function(){
const known=[
 {day:1,name:"Золотой фонарик",file:"assets/ornaments/ornament_day01_lantern.png"},
 {day:2,name:"Пряник Марты",file:"assets/ornaments/ornament_day02_gingerbread.png"},
 {day:3,name:"Почтовый ящик",file:"assets/ornaments/ornament_day03_mailbox.png"},
 {day:4,name:"Золотая заводная шестерёнка",file:"assets/ornaments/ornament_day04_clockwork_gear.png"},
 {day:5,name:"Компас зимнего пути",file:"assets/ornaments/ornament_day05_winter_compass.png"},
 {day:6,name:"Ярмарочный колокольчик",file:"assets/ornaments/ornament_day06_fair_bell.webp"},
 {day:7,name:"Волшебная гирлянда",file:"assets/ornaments/ornament_day07_garland.webp"},
 {day:8,name:"Волшебная ёлочка",file:"assets/ornaments/ornament_day08_fir.webp"},
 {day:9,name:"Золотой мостик",file:"assets/ornaments/ornament_day09_bridge.webp"},
 {day:10,name:"Небесная звезда",file:"assets/ornaments/ornament_day10_star.webp"},
 {day:11,name:"Зелёный самописец",file:"assets/ornaments/ornament_day11_chart_recorder.webp"},
 {day:12,name:"Кольцо обсерватории",file:"assets/ornaments/ornament_day12_armillary.webp"},
 {day:13,name:"Праздничная арка",file:"assets/ornaments/ornament_day13_arch.webp"},
 {day:14,name:"Витражная звезда",file:"assets/ornaments/ornament_day14_stained_star.webp"},
 {day:15,name:"Книга теорем",file:"assets/ornaments/ornament_day15_theorem_book.webp"},
 {day:16,name:"Сундучок архива",file:"assets/ornaments/ornament_day16_archive_chest.webp"},
 {day:17,name:"Щелкунчик",file:"assets/ornaments/ornament_day17_nutcracker.webp"},
 {day:18,name:"Снежный лабиринт",file:"assets/ornaments/ornament_day18_maze.webp"},
 {day:19,name:"Зеркальный медальон",file:"assets/ornaments/ornament_day19_mirror.webp"},
 {day:20,name:"Ключ часовщика",file:"assets/ornaments/ornament_day20_clockmaker_key.webp"},
 {day:21,name:"Печать хранителя",file:"assets/ornaments/ornament_day21_guardian_seal.webp"},
 {day:22,name:"Музыкальная шкатулка",file:"assets/ornaments/ornament_day22_music_box.webp"},
 {day:23,name:"Чертёж мастера",file:"assets/ornaments/ornament_day23_blueprint.webp"},
 {day:24,name:"Сердце Хронбурга",file:"assets/ornaments/ornament_day24_chronburg_heart.webp"}
];
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}}
function earned(exam){
 const p=read("chronburg:2026:"+exam+":v1");
 return new Set(known.filter(({day}) => {
   if (day === 1) return Array.isArray(p?.completed) && p.completed.includes(1);
   const dayKey = "chronburg:2026:day" + String(day).padStart(2, "0") + ":" + exam + ":v1";
   return read(dayKey)?.complete === true;
 }).map(({day}) => day));
}
function ornaments(days){
 return known.filter(item=>days.has(item.day)).map(item=>({...item}));
}
function layoutKey(exam){return "chronburg:2026:tree:"+(exam==="ege"?"ege":"oge")+":v1"}
function treeLayout(exam){
 const saved=read(layoutKey(exam));
 const valid=Array.isArray(saved)&&saved.length===known.length&&new Set(saved).size===known.length
  &&saved.every(day=>Number.isInteger(day)&&day>=1&&day<=known.length);
 return valid?saved:known.map(({day})=>day);
}
function saveTreeLayout(exam,layout){
 try{localStorage.setItem(layoutKey(exam),JSON.stringify(layout));return true}
 catch{return false}
}
function elt(type,classes,text){const el=document.createElement(type);if(classes)el.className=classes;if(text!==undefined)el.textContent=text;return el}
function image(src,alt,classes){const img=document.createElement("img");img.src=src;img.alt=alt;if(classes)img.className=classes;return img}
function mount(root,initialExam){
 if(!root)return {refresh:()=>{}};
 root.classList.add("chronburg-collect");
 const heading=elt("h2","collect-heading","Ёлка Хронбурга");
 const tree=elt("div","collect-tree");
 const artwork=image("assets/trees/christmas_tree_empty.png","Общая новогодняя ёлка Хронбурга","tree-art");
 artwork.fetchPriority="low";
 tree.append(artwork);
 const toys=new Map();
 for(const {day,name} of known){
  const img=elt("img","tree-toy");img.alt=name+" на ёлке";img.dataset.day=String(day);
  img.hidden=true;tree.append(img);toys.set(day,img);
 }
 const meta=elt("p","collect-meta","0 из 24 украшений");
 const open=elt("button","btn secondary collect-open","🎁 Коллекция игрушек");open.type="button";open.setAttribute("aria-haspopup","dialog");
 const overlay=elt("div","collect-overlay");overlay.hidden=true;
 overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Коллекция игрушек Хронбурга");
 const windowBox=elt("div","collect-window");
 const head=elt("div","collect-head");
 const titleWrap=elt("div");
 const title=elt("h2","collect-title","Коллекция игрушек");
 const subtitle=elt("p","collect-subtitle","Полученные игрушки цветные. Остальные — чёрно-белые; будущие сюрпризы пока скрыты.");
 titleWrap.append(title,subtitle);
 const close=elt("button","collect-close","×");close.type="button";close.setAttribute("aria-label","Закрыть коллекцию");
 head.append(titleWrap,close);
 const grid=elt("div","collect-grid");
 windowBox.append(head,grid);overlay.append(windowBox);
 root.replaceChildren(heading,tree,meta,open,overlay);
 let exam=initialExam==="ege"?"ege":"oge";
 let treeModel=null;
 let priorFocus=null;
 const dismiss=()=>{overlay.hidden=true;document.body.classList.remove("chronburg-collection-open");(priorFocus||open).focus()};
 const show=()=>{priorFocus=document.activeElement;build();overlay.hidden=false;document.body.classList.add("chronburg-collection-open");close.focus()};
 function build(){
  const have=earned(exam);grid.replaceChildren();
  for(let n=1;n<=24;n++){
   const item=known.find(o=>o.day===n),isEarned=have.has(n);
   const card=elt("div","collect-item "+(isEarned?"earned":"locked"));
   card.setAttribute("aria-label","День "+n+": "+(item?item.name:"Секретная игрушка")+(isEarned?", получена":", пока не получена"));
   card.append(elt("small",null,"День "+n));
   if(item)card.append(image(item.file,item.name));
   else card.append(elt("div","mystery","?"));
   card.append(elt("strong",null,item?item.name:"Секретная игрушка"));
   card.append(elt("span","collect-state",isEarned?"✓ Получена":"Не получена"));
   grid.append(card);
  }
 }
 function refresh(nextExam){
  exam=nextExam==="ege"?"ege":"oge";
  const have=earned(exam);
  const layout=treeLayout(exam);
  const decorations=ornaments(have).map(item=>({...item,slot:layout.indexOf(item.day)+1}));
  if(treeModel)treeModel.setOrnaments(decorations);
  else for(const {day,file} of known){
   const img=toys.get(day);
   img.hidden=!have.has(day);
   if(!img.hidden&&!img.hasAttribute("src"))img.src=file;
  }
  meta.textContent=have.size+" из 24 украшений";
  if(!overlay.hidden)build();
 }
 open.addEventListener("click",show);
 close.addEventListener("click",dismiss);
 overlay.addEventListener("click",e=>{if(e.target===overlay)dismiss()});
 overlay.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();dismiss()}else if(e.key==="Tab"){const nodes=[...overlay.querySelectorAll("button:not([disabled])")];if(nodes.length===1){e.preventDefault();close.focus()}}});
 refresh(exam);
 window.addEventListener("pageshow",()=>refresh(exam));
 window.addEventListener("storage",event=>{if(event.key===layoutKey(exam))refresh(exam)});
 Promise.all([import("./chronburg-tree.js?v=2"),artwork.decode()]).then(([{mountTree}])=>{
  if(!tree.isConnected)return;
  treeModel=mountTree(tree,artwork);
  if(treeModel){
   toys.clear();
   refresh(exam);
  }
 }).catch(()=>{ /* The original picture and earned ornaments remain visible. */ });
 return {refresh};
}
return {mount,earned,ornaments,treeLayout,saveTreeLayout};
})();
