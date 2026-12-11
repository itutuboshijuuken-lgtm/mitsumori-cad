
/* CAD-267: 描く画面の文字の重なり直し。①部屋名が他の部屋に飛び出す時は自分の部屋の中へ戻し、幅に合わせて小さく ②窓・ドアの番号丸が寸法文字に重なる時は外側へずらす。数字・寸法・見積は一切変えない */
(function(){
"use strict";
function sv(e,a){return parseFloat(e.getAttribute(a))||0}
function rooms(svg){
  var R=roomsCalc(), K=toMM([0,0]), K2=toMM([100,100]), sx=(K2[0]-K[0])/100, sy=(K2[1]-K[1])/100; /* svg→mm の倍率 */
  var toPx=function(mx,my){return [(mx-K[0])/sx,(my-K[1])/sy]};
  var kids=[].slice.call(svg.children).filter(function(e){return e.tagName==="text"});
  kids.forEach(function(t,i){
    var nx=kids[i+1]; if(!nx||!/㎡\s*$/.test(nx.textContent||""))return;
    var name=(t.textContent||"").trim(); if(!name)return;
    var cx=sv(t,"x"), cy=sv(t,"y"), m=toMM([cx,cy]);
    var ii=Math.floor((m[0]-R.b.x0)/R.st), jj=Math.floor((m[1]-R.b.y0)/R.st);
    var cid=(ii>=0&&jj>=0&&ii<R.NX&&jj<R.NY)?R.comp[jj*R.NX+ii]:-1;
    var own=null; R.rooms.forEach(function(r){ var nm=""; try{nm=roomNm(r)||""}catch(e){} if(!nm)nm=r.label||""; if(nm===name&&(!own||Math.hypot(r.cxm-m[0],r.cym-m[1])<Math.hypot(own.cxm-m[0],own.cym-m[1])))own=r });
    if(!own)return;
    var inside=(cid===own.cid);
    /* 自分の部屋の、文字の行の幅 */
    var pi=Math.floor((own.p[0]-R.b.x0)/R.st), pj=Math.floor((own.p[1]-R.b.y0)/R.st), s0=pi,s1=pi;
    while(R.comp[pj*R.NX+s0-1]===own.cid&&s0>0)s0--; while(R.comp[pj*R.NX+s1+1]===own.cid&&s1<R.NX-1)s1++;
    var wpx=Math.abs(toPx(R.b.x0+(s1+1)*R.st,0)[0]-toPx(R.b.x0+s0*R.st,0)[0])-3;
    var tw=(function(){try{return t.getComputedTextLength()}catch(e){return 0}})(), fs=parseFloat(t.style.fontSize)||12;
    var f=fs; if(tw>wpx&&wpx>8)f=Math.max(5.5,fs*wpx/tw);
    if(!inside){
      var p=toPx(own.p[0],own.p[1]), dy=sv(nx,"y")-cy;
      t.setAttribute("x",p[0].toFixed(2)); t.setAttribute("y",p[1].toFixed(2)); nx.setAttribute("x",p[0].toFixed(2)); nx.setAttribute("y",(p[1]+dy*f/fs).toFixed(2));
    } else if(f!==fs){ nx.setAttribute("y",(cy+(sv(nx,"y")-cy)*f/fs).toFixed(2)) }
    if(f!==fs){ t.style.fontSize=f+"px"; nx.style.fontSize=Math.max(5,(parseFloat(nx.style.fontSize)||6.6)*f/fs)+"px" }
  });
}
function badges(svg){
  var obs=[];
  [].slice.call(svg.querySelectorAll("text.halo")).forEach(function(t){ if(t.closest("g[data-sno]"))return; if(!(t.textContent||"").trim())return; var bb=t.getBBox(); if(bb.width&&bb.height)obs.push({x:bb.x,y:bb.y,w:bb.width,h:bb.height,t:t}) });
  var hit=function(cx,cy,r,o){return cx+r>o.x&&cx-r<o.x+o.w&&cy+r>o.y&&cy-r<o.y+o.h};
  svg.querySelectorAll("g[data-sno]").forEach(function(g){
    if(g.getAttribute("data-b267"))return; g.setAttribute("data-b267","1");
    var c=g.querySelector("circle"); if(!c)return;
    var cx=sv(c,"cx"), cy=sv(c,"cy"), r=sv(c,"r")+1.2, first=null;
    for(var i=0;i<obs.length;i++){ if(/^[\d,]+$/.test((obs[i].t.textContent||"").trim())&&hit(cx,cy,r,obs[i])){first=obs[i];break} }
    var bad=function(x,y){ for(var i=0;i<obs.length;i++){ if(hit(x,y,r,obs[i]))return true } return false };
    if(!bad(cx,cy)){ obs.push({x:cx-r,y:cy-r,w:2*r,h:2*r,t:c}); return }
    var dx=0,dy=1; if(first){ dx=cx-(first.x+first.w/2); dy=cy-(first.y+first.h/2); var d=Math.hypot(dx,dy)||1; dx/=d; dy/=d }
    var dirs=[[dx,dy],[-dx,-dy],[-dy,dx],[dy,-dx],[dx-dy,dy+dx],[dx+dy,dy-dx],[-dx-dy,-dy+dx],[-dx+dy,-dy-dx]].map(function(v){var l=Math.hypot(v[0],v[1])||1;return [v[0]/l,v[1]/l]});
    var best=null;
    for(var k=0.5;k<=44&&!best;k+=0.5){ for(var j=0;j<dirs.length;j++){ var x=cx+dirs[j][0]*k, y=cy+dirs[j][1]*k; if(!bad(x,y)){ best=[dirs[j][0]*k,dirs[j][1]*k]; break } } }
    if(best){ g.setAttribute("transform","translate("+best[0].toFixed(2)+" "+best[1].toFixed(2)+")"); obs.push({x:cx+best[0]-r,y:cy+best[1]-r,w:2*r,h:2*r,t:c}) }
  });
}
function apply(){
  try{
    var svg=document.getElementById("plan"); if(!svg||svg.getAttribute("data-r267"))return;
    if((typeof dragging!=="undefined"&&dragging&&dragging.moved)||window.__lite498)return;
    if(document.body.classList.contains("pz262"))return;
    rooms(svg); badges(svg);
  }catch(e){ try{console.warn("CAD-267",e)}catch(_){} }
}
var prev=window.tidyPlanLabels;
if(typeof prev==="function"){ window.tidyPlanLabels=function(){ var r=prev.apply(this,arguments); apply(); return r } }
})();
