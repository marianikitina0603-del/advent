"use strict";
(function(root){
const EPS=1e-8, eq=(a,b)=>Math.abs(a-b)<EPS;
const norm=s=>String(s??"").toLowerCase().replace(/−/g,"-").replace(/π/g,"pi").replace(/рi/g,"pi").replace(/,/g,".").replace(/\s+/g,"").replace(/[·×]/g,"*");
function number(s){s=norm(s);if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(s))return NaN;let [a,b="1"]=s.split("/");return Number(b)===0?NaN:Number(a)/Number(b)}
function linear(s){s=norm(s).replace(/^x=/,"").replace(/\\pi/g,"pi").replace(/\*/g,"").replace(/[knm]/g,"n");if(!s||!/^[0-9.pin+\-\/]+$/.test(s))return null;let terms=s.match(/[+-]?[^+-]+/g);if(!terms||terms.join("")!==s.replace(/^\+/,"")&&terms.join("")!==s)return null;let a=0,b=0;for(let t of terms){let sign=t[0]==="-"?-1:1;t=t.replace(/^[+-]/,"");let variable=t.includes("n");if(!t.includes("pi")){if(t==="0"&&!variable)continue;return null}if((t.match(/pi/g)||[]).length!==1||(t.match(/n/g)||[]).length>1)return null;let v=t.replace("pi","").replace("n","");if(v==="")v="1";if(v.startsWith("/"))v="1"+v;let z=number(v);if(!Number.isFinite(z))return null;if(variable)b+=sign*z;else a+=sign*z;}return [a,b]}
function split(s){return String(s??"").trim().replace(/^\{|\}$/g,"").split(";").map(x=>x.trim()).filter(Boolean)}
function equalSet(a,b){if(!a.length||!b.length||a.some(x=>!Number.isFinite(x))||b.some(x=>!Number.isFinite(x)))return false;const unique=x=>x.filter((v,i)=>!x.slice(0,i).some(w=>eq(v,w)));a=unique(a);b=unique(b);return a.length===b.length&&a.every(v=>b.some(w=>eq(v,w)))}
function families(s){let text=String(s??"").replace(/[,;]\s*[knm]\s*(?:∈|in)\s*(?:Z|ℤ|\\mathbb\{Z\})\s*$/i,"");return split(text).map(linear)}
function sameFamilies(a,b){if(!a.length||!b.length||a.some(x=>!x||eq(x[1],0))||b.some(x=>!x||eq(x[1],0)))return false; // compare exact periodic residue sets on a common rational period
let den=1;for(const [x,y] of [...a,...b]){for(const z of [x,y]){let d=1;while(d<=96&&!eq(z*d,Math.round(z*d)))d++;if(d>96)return false;const gcd=(p,q)=>q?gcd(q,p%q):p;den=den*d/gcd(den,d);if(den>10000)return false}}
const gcd=(p,q)=>q?gcd(q,p%q):p;let period=1;for(const [,p] of [...a,...b]){let q=Math.abs(Math.round(p*den));if(!q)return false;period=period*q/gcd(period,q);if(period>100000)return false}
const residues=xs=>{let out=new Set();for(const [x,y] of xs){let step=Math.abs(Math.round(y*den)),start=((Math.round(x*den)%step)+step)%step;for(let i=start;i<period;i+=step)out.add(i)}return out};const u=residues(a),v=residues(b);return u.size===v.size&&[...u].every(x=>v.has(x))}
function valid(t){return match(t.answer,t)}
function match(raw,t){let type=t.answer_type||"number";if(type==="number")return eq(number(raw),number(t.answer));if(type==="number_set")return equalSet(split(raw).map(number),split(t.answer).map(number));if(type==="pi_set"){let parse=s=>split(s).map(x=>{let z=linear(x);return z&&eq(z[1],0)?z[0]:NaN});return equalSet(parse(raw),parse(t.answer))}if(type==="trig_general")return sameFamilies(families(raw),families(t.answer));return false}
const api={match,valid};if(typeof module!=="undefined")module.exports=api;else root.ChronburgAnswers=api;
})(typeof window==="undefined"?globalThis:window);
