
(function(){ "use strict";
  /* 1) 置いた物を指で動かしている間は、文字の重なり直し（毎回ぜんぶの文字を測り直す重い処理）を止める。指を離したら1回だけ直す。 */
  var skipped=false, orig=null, K=(typeof PLAN_FONT_K!=="undefined")?PLAN_FONT_K:0.6;
  function fontsOnly(){   /* 文字の大きさだけは、いつもと同じに小さくする（重なり直しだけを止める） */
    var svg=document.getElementById("plan"); if(!svg) return;
    var texts=[].filter.call(svg.querySelectorAll("text"),function(t){ return !t.closest("#planInk")&&!t.closest("[data-sno]"); }), cs=[];
    texts.forEach(function(t){ cs.push(getComputedStyle(t)); });
    var fs=cs.map(function(c){ return parseFloat(c.fontSize); }), sw=cs.map(function(c){ return parseFloat(c.strokeWidth); });
    texts.forEach(function(t,i){ if(fs[i] && !t.__tidy342 && !((cs[i].fill === "rgb(37, 99, 176)" || cs[i].fill === "rgb(29, 42, 58)") && fs[i] >= 10 && /^(\u5168\u9577\s*)?[\d,]+$/.test((t.textContent || "").trim()))) t.style.fontSize=(fs[i]*K)+"px"; if(t.classList.contains("halo")&&sw[i]) t.style.strokeWidth=(sw[i]*K)+"px"; });   /* CAD-642：寸法の数字は縮めない（tidyPlanLabels と同じ決め） */
  }
  try{
    orig=tidyPlanLabels;
    tidyPlanLabels=function(){
      try{ if((typeof dragging!=="undefined"&&dragging&&dragging.moved)||window.__lite498){ skipped=true; fontsOnly(); return; } }catch(e){}
      skipped=false; return orig.apply(this,arguments);
    };
  }catch(e){}
  setInterval(function(){ try{
    if(skipped&&!(typeof dragging!=="undefined"&&dragging&&dragging.moved)){ skipped=false; drawPlan(); }
  }catch(e){} },200);
  /* 2) 2本指の間だけ軽くする */
  function upd(e){ try{ document.body.classList.toggle("pz262",(e.touches&&e.touches.length>=2)); }catch(x){} }
  ["touchstart","touchmove","touchend","touchcancel"].forEach(function(t){ document.addEventListener(t,upd,{capture:true,passive:true}); });   /* CAD-467：指を離した時も外す（付いたままだと、描き直しの後の写真の貼り直しが止まっていた） */
  ["touchend","touchcancel"].forEach(function(t){ document.addEventListener(t,upd,{capture:true,passive:true}); });
})();
