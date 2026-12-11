
/* CAD-264: 描く画面の平面図の質感MAX（床を部屋ごとの素材に・洗面所はCF）。指で動かしている間は軽い表示、離すと質感が戻る */
(function(){
"use strict";
var K=26.86, off=false;
try{ off=localStorage.getItem("tex264")==="off" }catch(e){}
function apply(){
  try{
    if(off)return; var svg=document.getElementById("plan"); if(!svg||!svg.firstChild)return;
    if(typeof dragging!=="undefined"&&dragging&&dragging.moved)return;
    if(document.body.classList.contains("pz262"))return;
    if(svg.querySelector("#flDefs"))return;
    var NS="http://www.w3.org/2000/svg"; var pl=150/K, L=1820/K;
    const defs=document.createElementNS(NS,'defs'); defs.id='flDefs';


defs.innerHTML=`
<pattern id="pFl" patternUnits="userSpaceOnUse" width="${L}" height="${pl*4}">
 <rect width="${L}" height="${pl*4}" fill="#EBD2A8"/>
 <rect y="0" width="${L}" height="${pl}" fill="#EFD8B2"/><rect y="${pl*2}" width="${L}" height="${pl}" fill="#E7CC9F"/>
 <path d="M0 0H${L}M0 ${pl}H${L}M0 ${pl*2}H${L}M0 ${pl*3}H${L}" stroke="#B99565" stroke-width=".45" opacity=".55"/>
 <path d="M0 0V${pl}M${L*.4} ${pl}V${pl*2}M${L*.75} ${pl*2}V${pl*3}M${L*.15} ${pl*3}V${pl*4}" stroke="#B99565" stroke-width=".45" opacity=".55"/>
 <path d="M4 ${pl*.5}q9 -1 20 0t22 0M${L*.45} ${pl*1.5}q10 1 22 0M8 ${pl*2.5}q12 -1 24 0M${L*.6} ${pl*3.5}q9 1 20 0" stroke="#D6B684" stroke-width=".5" fill="none" opacity=".8"/></pattern>
<pattern id="pPly" patternUnits="userSpaceOnUse" width="${910/K}" height="${1820/K}"><rect width="${910/K}" height="${1820/K}" fill="#F0DBBC"/>
 <path d="M0 0H${910/K}M0 0V${1820/K}" stroke="#C9AB7C" stroke-width=".5" opacity=".7"/><path d="M3 6q4 8 0 18M14 22q-3 8 0 16M22 4q3 9 0 17" stroke="#DDBF92" stroke-width=".5" fill="none"/></pattern>
<pattern id="pTa" patternUnits="userSpaceOnUse" width="${910/K}" height="${1820/K}"><rect width="${910/K}" height="${1820/K}" fill="#DDE3B6"/>
 <path d="${Array.from({length:30},(_,i)=>`M${1+i*1.1} 1.8V${1820/K-1.8}`).join('')}" stroke="#CAD39A" stroke-width=".3" opacity=".9"/>
 <path d="M0 0H${910/K}M0 ${1820/K}H${910/K}" stroke="#5E6A33" stroke-width="1"/><path d="M0 1.6H${910/K}M0 ${1820/K-1.6}H${910/K}" stroke="#8F9A5A" stroke-width=".4"/><path d="M0 0V${1820/K}" stroke="#7F8C47" stroke-width=".35"/></pattern>
<pattern id="pTi" patternUnits="userSpaceOnUse" width="${300/K}" height="${300/K}"><rect width="${300/K}" height="${300/K}" fill="#D3E9E3"/><path d="M0 0H${300/K}M0 0V${300/K}" stroke="#9FC9BE" stroke-width=".6"/><path d="M2 2L7 2" stroke="#EEF8F5" stroke-width=".8" opacity=".9"/></pattern>
<pattern id="pBt" patternUnits="userSpaceOnUse" width="${200/K}" height="${200/K}"><rect width="${200/K}" height="${200/K}" fill="#C4DEEE"/><path d="M0 0H${200/K}M0 0V${200/K}" stroke="#93BCD6" stroke-width=".35"/><path d="M1 1.2L3 1.2" stroke="#E6F3FA" stroke-width=".6"/></pattern>
<pattern id="pDo" patternUnits="userSpaceOnUse" width="${450/K}" height="${450/K}"><rect width="${450/K}" height="${450/K}" fill="#D2C3A5"/><path d="M0 0H${450/K}M0 0V${450/K}" stroke="#A8977A" stroke-width=".8"/>
 <g fill="#B7A685"><circle cx="3" cy="5" r=".5"/><circle cx="11" cy="12" r=".6"/><circle cx="7" cy="15" r=".4"/><circle cx="14" cy="3" r=".4"/></g><g fill="#E2D6BC"><circle cx="5" cy="9" r=".5"/><circle cx="13" cy="8" r=".4"/></g></pattern>
<pattern id="pCf" patternUnits="userSpaceOnUse" width="${600/K}" height="${600/K}"><rect width="${600/K}" height="${600/K}" fill="#E3DED6"/><path d="M0 0H${600/K}M0 0V${600/K}" stroke="#C4BCAE" stroke-width=".6"/>
 <g fill="#CFC7B9"><circle cx="5" cy="7" r=".5"/><circle cx="14" cy="16" r=".6"/><circle cx="18" cy="5" r=".4"/><circle cx="9" cy="19" r=".5"/></g><g fill="#F2EEE8"><circle cx="8" cy="11" r=".5"/><circle cx="17" cy="12" r=".5"/></g></pattern>`;

    svg.insertBefore(defs,svg.firstChild);
    const MAP={'#EEF4FB':'pFl','#F2D9B8':'pPly','#E6DDF2':'pFl','#E4E9C4':'pTa','#DCE3B5':'pTa','#CFE8E0':'pTi','#D9BF98':'pDo','#BFDCEF':'pBt','#ABA29A':'pDo','#C9CED4':'pCf'};
let n=0; svg.querySelectorAll('polygon,rect,path').forEach(e=>{const f=(e.getAttribute('fill')||'').toUpperCase();const k=Object.keys(MAP).find(c=>c===f); if(k){e.setAttribute('fill','url(#'+MAP[k]+')');e.setAttribute('fill-opacity','1');n++}});

    const RC=roomsCalc(), NX=RC.NX, st=RC.st, g=document.createElementNS(NS,'g'); g.id='flOver'; g.setAttribute('pointer-events','none');
const toPx=(mx,my)=>{const a=toMM([0,0]),b=toMM([100,100]);return [(mx-a[0])/((b[0]-a[0])/100),(my-a[1])/((b[1]-a[1])/100)]};
(S.roomNames||[]).forEach(rn=>{ if(rn.name!=='洗面所')return; const i=Math.floor(rn.p[0]/st), j=Math.floor(rn.p[1]/st); const r=RC.rooms.find(r=>r.cells.includes(j*NX+i)); if(!r)return;
  const rows={}; r.cells.forEach(c=>{const y=Math.floor(c/NX),x=c%NX;(rows[y]=rows[y]||[]).push(x)});
  Object.keys(rows).forEach(y=>{const xs=rows[y].sort((a,b)=>a-b);let s=xs[0],p=s;const flush=()=>{const A=toPx(s*st,y*st),B=toPx((p+1)*st,(+y+1)*st);const e=document.createElementNS(NS,'rect');e.setAttribute('x',A[0]);e.setAttribute('y',A[1]);e.setAttribute('width',B[0]-A[0]+.3);e.setAttribute('height',B[1]-A[1]+.3);e.setAttribute('fill','url(#pCf)');g.appendChild(e)};
   for(let k=1;k<xs.length;k++){if(xs[k]!==p+1){flush();s=xs[k]}p=xs[k]}flush()}); });
const poly=svg.querySelector('polygon'); poly.parentNode.insertBefore(g,poly.nextSibling);

  }catch(e){ try{console.warn("CAD-264",e)}catch(_){} }
}
var prev=window.tidyPlanLabels;
if(typeof prev==="function"){ window.tidyPlanLabels=function(){ var r=prev.apply(this,arguments); apply(); return r } }
})();
