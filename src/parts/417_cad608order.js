
(function(){
  var IDS=["joy525","put529","joyR532","tgl568"];
  function ord(){
    var bar=document.getElementById("ctl530"); if(!bar) return;
    var els=IDS.map(function(i){return document.getElementById(i)}).filter(function(e){return e&&e.parentNode===bar});
    if(els.length<2) return;
    var cur=[].slice.call(bar.children).filter(function(c){return IDS.indexOf(c.id)>=0});
    var ok=cur.length===els.length&&cur.every(function(c,i){return c===els[i]});
    if(ok) return;
    els.forEach(function(e){bar.appendChild(e)});
  }
  function boot(){
    var bar=document.getElementById("ctl530");
    if(bar){ try{ new MutationObserver(ord).observe(bar,{childList:true}); }catch(e){} }
    ord();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
  setInterval(ord,1500);
})();
