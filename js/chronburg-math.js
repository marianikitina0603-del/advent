"use strict";
window.ChronburgMath=(function(){
 function clean(text){return String(text??"").split(/\r?\n/).filter(line=>!/^\s*\[МЕСТО ДЛЯ РИСУНКА/i.test(line)).join("\n").trim()}
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
 function katexNode(latex,display){
  const node=el(display?"div":"span",display?"math-display":"math-inline");
  if(window.katex)try{window.katex.render(latex,node,{throwOnError:false,displayMode:display,strict:"ignore"});return node}catch(e){}
  node.textContent=latex;return node
 }
 const expression=/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\d+\/\d+|√\s*(?:\([^)]*\)|\d+)|[A-Za-zА-Яа-я]\s*[²³⁴⁵⁶⁷⁸⁹])/g;
 function inline(target,text){
  let previous=0,m;expression.lastIndex=0;
  while((m=expression.exec(text))!==null){
    if(m.index>previous)target.append(document.createTextNode(text.slice(previous,m.index)));
    const token=m[0];
    if(token.startsWith("$$")&&token.endsWith("$$"))target.append(katexNode(token.slice(2,-2),true));
    else if(token.startsWith("\\[")&&token.endsWith("\\]"))target.append(katexNode(token.slice(2,-2),true));
    else if(token.startsWith("$")&&token.endsWith("$"))target.append(katexNode(token.slice(1,-1),false));
    else if(token.startsWith("\\(")&&token.endsWith("\\)"))target.append(katexNode(token.slice(2,-2),false));
    else if(/^\d+\/\d+$/.test(token)){const [a,b]=token.split("/");target.append(katexNode("\\frac{"+a+"}{"+b+"}",false))}
    else if(token.startsWith("√")){const contents=token.slice(1).trim().replace(/^\(|\)$/g,"");target.append(katexNode("\\sqrt{"+contents+"}",false))}
    else {const pow=token.match(/^([A-Za-zА-Яа-я])\s*([²³⁴⁵⁶⁷⁸⁹])$/);const supers="²³⁴⁵⁶⁷⁸⁹";target.append(pow?katexNode(pow[1]+"^{"+(supers.indexOf(pow[2])+2)+"}",false):document.createTextNode(token))}
    previous=m.index+token.length;
  }
  if(previous<text.length)target.append(document.createTextNode(text.slice(previous)));
 }
 function options(text){
  const matches=[...text.matchAll(/(?:^|;\s*|\s{2,})([1-4])\)\s*([^;\n]+?)(?=(?:;\s*|\s{2,})[1-4]\)|;?\s*$)/g)];
  if(matches.length!==4||matches.map(m=>Number(m[1])).join("")!=="1234")return null;
  return matches.map(m=>m[2].trim().replace(/;$/,""))
 }
 function render(target,raw,onChoice){
  target.replaceChildren();const text=clean(raw);if(!text)return;
  const rows=text.split(/\n+/);
  for(const row of rows){
   const line=row.trim();if(!line)continue;
   const opts=options(line);
   if(opts){
    const grid=el("div","math-options");grid.setAttribute("aria-label","Варианты ответа");
    opts.forEach((value,i)=>{
      const selectable=typeof onChoice==="function";
      const item=el(selectable?"button":"div","math-option"),number=el("span","math-option-number",String(i+1)),body=el("span","math-option-value");
      if(selectable){
        item.type="button";
        item.setAttribute("aria-label","Вариант "+(i+1)+": "+value);
        item.setAttribute("aria-pressed","false");
        item.addEventListener("click",()=>{
          for(const sibling of grid.children){sibling.classList.remove("selected");sibling.setAttribute("aria-pressed","false")}
          item.classList.add("selected");
          item.setAttribute("aria-pressed","true");
          onChoice(i+1);
        });
      }
      inline(body,value);item.append(number,body);grid.append(item);
    });
    target.append(grid);continue;
   }
   const p=el("div","math-question-line");inline(p,line);target.append(p);
  }
 }
 function figure(target,path){if(typeof path!=="string"||!/^assets\/pic\/[a-z0-9_./-]+$/i.test(path)||path.includes(".."))return;const img=el("img","chronburg-task-image");img.alt="Рисунок к заданию";img.src=path;target.append(img)}
 // Capture failures from dynamically created images on all existing day pages.
 document.addEventListener("error",event=>{const img=event.target;if(!(img instanceof HTMLImageElement))return;let url;try{url=new URL(img.src,location.href)}catch(e){return}if(!url.pathname.includes("/assets/pic/")||img.dataset.failedFigure)return;img.dataset.failedFigure="1";img.hidden=true;const note=el("p","chronburg-figure-error","Рисунок не загрузился. Повтори загрузку или сообщи преподавателю.");note.setAttribute("role","alert");const retry=el("button","math-option","Загрузить рисунок снова");retry.type="button";retry.onclick=()=>{delete img.dataset.failedFigure;img.hidden=false;note.remove();retry.remove();url.searchParams.set("retry",String(Date.now()));img.src=url.href};img.after(note,retry)},true);
 return {render,clean,inline,figure};
})();
