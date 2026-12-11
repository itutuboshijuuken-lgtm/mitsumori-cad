
(function(){ "use strict";
  var bar=null;
  function label(){ try{ return HB.__put ? HB.__put.label : ((typeof ltTool!=="undefined"&&ltTool&&typeof LTN!=="undefined")?LTN[ltTool]:""); }catch(e){ return ""; } }
  function vis(e){ return e&&e.getClientRects().length>0; }
  function ensure(){
    if(bar) return;
    bar=document.createElement("div"); bar.id="putBar261";
    bar.innerHTML='<span class="pb261l"></span><button type="button" class="pb261c">変える</button><button type="button" class="pb261e">終了</button>';
    bar.querySelector(".pb261c").onclick=function(){ document.body.classList.remove("ux-sheet-off"); };
    bar.querySelector(".pb261e").onclick=function(){ var b=document.querySelector("#putBand253 button"); if(b) b.click(); else { try{ HB.__put=null; HB.__sashAct=null; HB.__ltAct=null; ltTool=null; drawToolsUI(); drawPlan(); }catch(e){} } };
    document.body.appendChild(bar);
  }
  setInterval(function(){ try{
    ensure();
    var lbl=label(), off=document.body.classList.contains("ux-sheet-off"), tabs=vis(document.getElementById("toolTabs")), fs=document.body.classList.contains("fsDraw");
    var show=!!lbl&&((off&&tabs)||fs)&&!document.body.classList.contains("stB395open"); /* CAD-401：階段の組み立て画面の間は帯を出さない */
    bar.classList.toggle("on261",show); document.body.classList.toggle("b261",show);
    if(!show) return;
    bar.querySelector(".pb261l").textContent="置く：「"+lbl+"」";
    /* 位置：操作の行（戻す・進める…）のすぐ下。無ければ画面の上 */
    var pb=document.getElementById("planBar"), top=8;
    if(vis(pb)){ var r=pb.getBoundingClientRect(); top=Math.max(8,Math.round(r.bottom+6)); }
    bar.style.top=top+"px"; document.body.style.setProperty("--t261",(top+56)+"px");
  }catch(e){} },200);
})();
