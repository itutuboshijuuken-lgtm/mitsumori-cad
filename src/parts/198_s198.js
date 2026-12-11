
/* CAD-266: 描く画面の窓の見た目MAX（ガラス色・枠・ガラス2本線・引違いの中央召し合わせ）。位置・寸法は今のまま */
(function(){
"use strict";
var NS="http://www.w3.org/2000/svg";
function mk(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e}
function lerp(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function ln(g,a,b,c,w,o){g.appendChild(mk("line",{x1:a[0].toFixed(2),y1:a[1].toFixed(2),x2:b[0].toFixed(2),y2:b[1].toFixed(2),stroke:c,"stroke-width":w,"stroke-linecap":"butt",opacity:o||1}))}
function apply(){
  try{
    var svg=document.getElementById("plan"); if(!svg)return;
    if(typeof dragging!=="undefined"&&dragging&&dragging.moved)return;
    if(document.body.classList.contains("pz262"))return;
    svg.querySelectorAll('polygon[fill="#5EEAD4"][stroke="#0F766E"]').forEach(function(pg){
      if(pg.getAttribute("data-w266"))return;
      var q=pg.getAttribute("points").trim().split(/\s+/).map(function(s){var a=s.split(",");return [+a[0],+a[1]]}); if(q.length!==4)return;
      var c=pg.nextElementSibling; if(c&&c.tagName==="line"&&c.getAttribute("stroke")==="#0F766E")c.style.display="none";
      pg.setAttribute("data-w266","1"); pg.setAttribute("fill","#DDF1F6"); pg.setAttribute("stroke","#1F5560"); pg.setAttribute("stroke-width","1.3");
      var g=mk("g",{"pointer-events":"none","data-w266":"1"});
      var len=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);
      /* ガラス2本線 */
      ln(g,lerp(q[0],q[3],.36),lerp(q[1],q[2],.36),"#3A8FA3",1);
      ln(g,lerp(q[0],q[3],.64),lerp(q[1],q[2],.64),"#3A8FA3",1);
      /* ガラスの反射 */
      ln(g,lerp(lerp(q[0],q[3],.5),lerp(q[1],q[2],.5),.12),lerp(lerp(q[0],q[3],.5),lerp(q[1],q[2],.5),.3),"#fff",1.4,.9);
      /* 両端の枠 */
      ln(g,q[0],q[3],"#1F5560",2.4); ln(g,q[1],q[2],"#1F5560",2.4);
      /* 引違い（幅があれば中央で2枚が重なる） */
      if(len>14){ var m0=lerp(q[0],q[1],.5), m1=lerp(q[3],q[2],.5); ln(g,lerp(m0,m1,.08),lerp(m0,m1,.92),"#1F5560",1.6) }
      pg.parentNode.insertBefore(g,pg.nextSibling);
    });
  }catch(e){ try{console.warn("CAD-266",e)}catch(_){} }
}
var prev=window.tidyPlanLabels;
if(typeof prev==="function"){ window.tidyPlanLabels=function(){ var r=prev.apply(this,arguments); apply(); return r } }
})();
