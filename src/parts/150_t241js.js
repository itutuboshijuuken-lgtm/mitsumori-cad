
(function(){
  var K="gosei-joist-v1";
  try{ var o=JSON.parse(localStorage.getItem(K)||"{}"); if(typeof S!=="undefined"){ if(o.p)S.joistP=o.p; if(o.d)S.obikiDir=o.d; if(o.u===false)S.joistUke=false; } }catch(e){}
  function keep(){ try{ localStorage.setItem(K,JSON.stringify({p:S.joistP,d:S.obikiDir,u:S.joistUke})); }catch(e){} }
  function mk(id,title,opts,cur,set){
    var el=document.getElementById(id);
    if(!el){ var j=document.getElementById("joistSec"); if(!j)return;
      var t=document.createElement("div"); t.className="sub2"; t.id=id+"T"; t.textContent=title;
      el=document.createElement("div"); el.className="chips"; el.id=id;
      j.parentNode.insertBefore(t,j.nextSibling); j.parentNode.insertBefore(el,t.nextSibling); }
    var sig=String(cur); if(el.getAttribute("data-s")===sig)return; el.setAttribute("data-s",sig);
    el.innerHTML=opts.map(function(p){return '<button data-v="'+p[0]+'" aria-pressed="'+(String(cur)===String(p[0]))+'" type="button">'+p[1]+'</button>';}).join("");
    el.querySelectorAll("button").forEach(function(b){ b.onclick=function(){ set(b.dataset.v); keep(); save(); drawSpec(); build(); }; });
  }
  function washitsu(){ try{ return JSON.stringify(S.roomNames||[]).indexOf("和室")>=0; }catch(e){return false;} }
  function build(){
    if(typeof S==="undefined"||!document.getElementById("joistSec"))return;
    // 逆順に差し込むので 受け→向き→間隔 の順で並ぶ
    mk("joistUke","壁際の受け（45×105を土台に打つ）",[["1","あり（標準）"],["0","なし"]],S.joistUke===false?"0":"1",function(v){S.joistUke=v==="1";});
    mk("obikiDir","大引の向き（根太は直角に渡す）",[["long","長手（標準・4mで足りる方）"],["short","短手"]],S.obikiDir==="short"?"short":"long",function(v){S.obikiDir=v;});
    var w=washitsu(), t=document.getElementById("joistPT"), e=document.getElementById("joistP");
    if(w){ mk("joistP","根太の間隔（和室：使う断熱材の幅で決める）",[["303","303（標準）"],["455","455"]],S.joistP===455?"455":"303",function(v){S.joistP=+v;}); if(t)t.hidden=false; if(e)e.hidden=false; }
    else { if(t)t.hidden=true; if(e)e.hidden=true; if(S.joistP===455){S.joistP=303;} }
  }
  setInterval(build,600); build();
})();
