
/* ===== CAD-259：「シンプル」と「本職こだわり」の切り替え（仕様の画面）。シンプルでは、細かい項目を隠して標準で計算する ===== */
(function(){ "use strict";
  var HIDE=["床の見切り","回り縁","左官の下地調整","塗り壁の下地は","耐力壁","モジュール","足場","構造材の積算","部材ごとの樹種","建具枠"];
  var PLASTER={"#rfWallMat":["diato","shikkui","juraku"],"#zoWM258":["diato","shikkui","juraku"]};
  function get(){ try{ return localStorage.getItem("exp259")==="1"; }catch(e){ return false; } }
  function set(v){ try{ localStorage.setItem("exp259",v?"1":"0"); try{ if(window.__ceilX837) window.__ceilX837(); }catch(e){} }catch(e){} }
  var expert=get();
  function key(h){ return (h.getAttribute("data-uxk")||(h.firstChild?h.firstChild.textContent:h.textContent)).trim(); }
  function ensure(st){
    var bar=document.getElementById("exp259");
    if(!bar){
      var tabs=st.querySelector(":scope > .tabs254"); if(!tabs) return null;
      bar=document.createElement("div"); bar.className="seg"; bar.id="exp259";
      bar.innerHTML='<button type="button" data-e="0">かんたん</button><button type="button" data-e="1">くわしく</button>';
      bar.addEventListener("click",function(e){ var b=e.target.closest("button"); if(!b) return; expert=b.dataset.e==="1"; set(expert); apply(); });
      st.insertBefore(bar,tabs);
    }
    /* CAD-571（レビュー10件目）：切替の違いを一言で足す。通常時も読める常時表示（.hint ではない。既存CSSの .exp259note を使う） */
    if(!document.getElementById("expNote571")){
      var note=document.createElement("div"); note.className="exp259note"; note.id="expNote571";
      note.textContent="「かんたん」は、細かい所を標準で計算します。「くわしく」にすると、見切り・建具の枠・塗り壁の材料なども選べます。";
      if(bar.parentNode) bar.parentNode.insertBefore(note,bar.nextSibling);
    }
    return bar;
  }
  function apply(){
    try{
      var st=document.getElementById("st4"); if(!st||!st.getClientRects().length) return;
      var bar=ensure(st); if(!bar) return;
      [].forEach.call(bar.querySelectorAll("button"),function(b){ b.setAttribute("aria-pressed",String((b.dataset.e==="1")===expert)); });
      var simple=!expert;
      [].forEach.call(st.querySelectorAll("h2"),function(h){
        if(h.closest("details")) return; var k=key(h), hit=HIDE.some(function(p){return k.indexOf(p)===0;});
        var els=[h], el=h.nextElementSibling;
        while(el&&el.tagName!=="H2"&&el.tagName!=="DETAILS"&&!el.classList.contains("ux-n")&&!el.classList.contains("tabs254")){ els.push(el); el=el.nextElementSibling; }
        els.forEach(function(e){ e.classList.toggle("hid259",simple&&hit); });
      });
      [].forEach.call(st.querySelectorAll("details"),function(d){
        if(d.parentElement&&d.parentElement.closest("details")) return;
        var s=d.querySelector("summary"); d.classList.toggle("hid259",simple&&!!s&&/こだわる人向け/.test(s.textContent));
      });
      Object.keys(PLASTER).forEach(function(sel){ var seg=st.querySelector(sel)||document.querySelector(sel); if(!seg) return;
        [].forEach.call(seg.querySelectorAll("button"),function(b){ var v=b.getAttribute("data-v")||b.getAttribute("data-rfwm");
          b.classList.toggle("hid259",simple&&PLASTER[sel].indexOf(v)>=0&&b.getAttribute("aria-pressed")!=="true"); }); });
    }catch(e){}
  }
  setInterval(apply,400);
  try{ new MutationObserver(function(){ apply(); }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]}); }catch(e){}
})();
