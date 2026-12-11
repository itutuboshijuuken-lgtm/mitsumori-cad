
(function(){
  function vis(e){ return e && e.getClientRects().length > 0; }
  function tick(){ try{
    var tt=document.getElementById("toolTabs"), gs=document.getElementById("grpSub"); if(!tt||!vis(tt)) return;
    var bh=tt.offsetHeight, h=0;
    ["toolCh","toolCh2","toolCh3"].forEach(function(id){ var c=document.getElementById(id);
      if(c&&vis(c)){ c.style.setProperty("bottom",bh+"px","important"); h=Math.max(h,c.offsetHeight); } });
    if(gs&&vis(gs)) gs.style.setProperty("bottom",(bh+h)+"px","important");
  }catch(e){} }
  document.addEventListener("click",function(e){ var b=e.target.closest&&e.target.closest("button"); if(!b) return;
    if(b.closest("#toolCh2")||b.closest("#toolCh3")) setTimeout(function(){ document.body.classList.add("ux-sheet-off"); },60); },true);
  setInterval(tick,150);
})();
