
(function(){
  function mk(){
    var el=document.getElementById("floorKoho264");
    if(!el){ var j=document.getElementById("joistUke")||document.getElementById("joistSec"); if(!j)return;
      var t=document.createElement("div"); t.className="sub2"; t.id="floorKoho264T"; t.textContent="床の工法（新築・増築）";
      el=document.createElement("div"); el.className="chips"; el.id="floorKoho264";
      j.parentNode.insertBefore(t,j.nextSibling); j.parentNode.insertBefore(el,t.nextSibling); }
    var zo = typeof S!=="undefined" && S.mode==="zo";
    var t=document.getElementById("floorKoho264T");
    if(t) t.hidden=!zo; el.hidden=!zo;
    var uk=document.getElementById("joistUke"), ukt=document.getElementById("joistUkeT");
    if(uk) uk.hidden=zo; if(ukt) ukt.hidden=zo;
    if(!zo) return;
    var cur=S.floorKoho==="neda"?"neda":"goushou", pg=String(S.plyG)==="28"?"28":"24", ks=String(S.koSec||"105"), st=cur+"|"+pg+"|"+ks;
    if(el.getAttribute("data-s")===st)return; el.setAttribute("data-s",st);
    var bt=function(k,v,t,on){return '<button data-k="'+k+'" data-v="'+v+'" aria-pressed="'+on+'" type="button">'+t+'</button>';};
    el.innerHTML=[["goushou","剛床（標準）"],["neda","根太工法"]].map(function(p){return bt("floorKoho",p[0],p[1],cur===p[0]);}).join("")
      +(cur==="goushou"?'<div style="flex-basis:100%;font-size:12px;font-weight:700;margin-top:6px">合板</div>'+[["24","24（標準）"],["28","28"]].map(function(p){return bt("plyG",p[0],p[1],pg===p[0]);}).join("")
      +'<div style="flex-basis:100%;font-size:12px;font-weight:700;margin-top:6px">小つなぎ（天は大引とそろえる）</div>'+[["105","105角（標準）"],["90","90角"],["45x60","45×60（60を上）"]].map(function(p){return bt("koSec",p[0],p[1],ks===p[0]);}).join(""):"");   /* CAD-985 */
    el.querySelectorAll("button").forEach(function(b){ b.onclick=function(){ S[b.dataset.k]=b.dataset.v; save(); drawSpec(); }; });
  }
  setInterval(mk,600); mk();
})();
