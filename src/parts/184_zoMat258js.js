
/* ===== CAD-258：新築・増築でも、壁・天井の仕上げ材（クロス/塗装/左官）を内装と同じ並びで選べる。タブは「床｜壁｜天井｜構造・外まわり｜その他」 ===== */
(function(){ "use strict";
  var WM=[["cloth","クロス"],["paint","塗装"],["diato","珪藻土"],["shikkui","漆喰"],["juraku","聚楽"],["seni","繊維壁"],["ita","板張り"],["kesho","化粧合板"]], CM=[["cloth","クロス"],["paint","塗装"],["lami","ラミテン"],["ita","板張り"],["kesho","目透し天井"],["gyp","ジプトーン"]];   /* CAD-959 */   /* CAD-837：新築でもラミテン（化粧石膏ボード）を選べる */
  var T_KOZO="構造・外まわり", KOZO=["基礎","屋根の重さ","モジュール","耐力壁","外壁","足場","構造材の積算","部材ごとの樹種"];
  function SS(){ return (typeof S!=="undefined") ? S : null; }
  function isZo(){ var s=SS(); return !!s && s.mode==="zo"; }
  function mk(id,title,list){ var h='<div class="sub2">'+title+'</div><div class="seg" id="'+id+'">'; list.forEach(function(a){h+='<button type="button" data-v="'+a[0]+'">'+a[1]+'</button>';}); return h+'</div>'; }
  function build(){
    var cl=document.getElementById("clSeg"); if(!cl||document.getElementById("zoWall258")) return;
    var w=document.createElement("div"); w.id="zoWall258"; w.innerHTML=mk("zoWM258","壁の仕上げ材",WM);
    var c=document.createElement("div"); c.id="zoCeil258"; c.innerHTML=mk("zoCM258","天井の仕上げ材",CM)+'<div id="zoNote258" style="margin:10px 2px;font-size:14px;opacity:.75">「仕上げなし」にしているので、天井の仕上げ材はありません。</div>';
    cl.parentNode.insertBefore(c,cl.nextSibling); cl.parentNode.insertBefore(w,cl.nextSibling);
    [w,c].forEach(function(d){ d.addEventListener("click",function(e){
      var b=e.target.closest("button[data-v]"); if(!b) return; var wall=d===w, v=b.getAttribute("data-v"),
          o=document.querySelector(wall?'#rfWallMat [data-rfwm="'+v+'"]':'#rfCeilMat [data-rfcm="'+v+'"]'); if(o) o.click(); sync(); }); });
  }
  /* CAD-837：翔伍「天井少なすぎる」→ 新築の天井タブに、天井の高さ・ボード・断熱・回り縁（本職こだわりでは天井下地も）を1画面に。
     どれも今まで別の画面にあった同じ設定（S.ch・S.gbC・S.danC・S.rfMawari・S.ceilFrame…）を、ここからも変えられるようにしただけ */
  function exp837(){ try{ return localStorage.getItem("exp259")==="1"; }catch(e){ return false; } }
  function row837(title,key,opts,cur,sub){ return '<div class="sub2">'+title+(sub?'<small style="display:block;font-weight:600;opacity:.7">'+sub+'</small>':'')+'</div><div class="seg" data-k837="'+key+'">'+opts.map(function(o){ return '<button type="button" data-v="'+o[0]+'" aria-pressed="'+(String(o[0])===String(cur))+'">'+o[1]+'</button>'; }).join("")+'</div>'; }
  function renderX837(){
    var s=SS(), c=document.getElementById("zoCeil258"); if(!s||!c) return;
    var box=document.getElementById("zoCeilX837"); if(!box){ box=document.createElement("div"); box.id="zoCeilX837"; c.appendChild(box); }
    var CHs=[2200,2300,2400,2500,2600], chO=function(v){ var L=CHs.map(function(x){ return [x, x.toLocaleString("ja-JP")]; }); if(CHs.indexOf(+v)<0) L.push([v, (+v).toLocaleString("ja-JP")]); return L; };
    var h=row837(s.floors===2?"天井の高さ（1階）":"天井の高さ","ch",chO(s.ch||2400),s.ch||2400,"床から天井まで（mm）");
    if(s.floors===2) h+=row837("天井の高さ（2階）","ch2",chO(s.ch2||2400),s.ch2||2400);
    var lami=(s.rfCeilMat||"cloth")==="lami";
    if(!lami) h+=row837(s.mode==="zo"&&!((s.fi||0)>0)?"1階の天井のボード（基本は強化）":"天井のボード",s.mode==="zo"&&!((s.fi||0)>0)?"gbC1":"gbC",(typeof GBC!=="undefined"?GBC:["石膏ボード 9.5","石膏ボード 12.5"]).map(function(v){ return [v, v.replace("石膏ボード ","石膏 ").replace("強化石膏 ","強化 ")]; }),s.mode==="zo"&&!((s.fi||0)>0)?(s.gbC1||"強化石膏ボード 12.5"):(s.gbC||"石膏ボード 9.5"));   /* CAD-1186 */
    else h+=row837("ラミテンの厚み","lamiT",[[2,"2mm"],[3.2,"3.2mm"],[5.5,"5.5mm"]],s.lamiT||5.5,"ラミテンは化粧してある石膏ボード。クロスは貼らない");
    h+=row837("天井の断熱","danC",[[1,"入れる"],[0,"入れない"]],s.danC?1:0,"屋根のすぐ下の天井（グラスウール）");
    h+=row837("回り縁","rfMawari",[[1,"回す"],[0,"回さない（突きつけ）"]],s.rfMawari?1:0,"天井と壁の取り合いに回す見切り");
    if(exp837()){
      h+=row837("天井下地の種類","ceilFrame",[["wood","木下地（野縁）"],["lgs","LGS（軽鉄）"]],s.ceilFrame==="lgs"?"lgs":"wood");
      if(s.ceilFrame!=="lgs"){ h+=row837("野縁の材","tenjoSec",[[36,"36×45（標準）"],[30,"30×45"]],s.tenjoSec===30?30:36);
        h+=row837("野縁の流し方","ceilKata",[["tante","短手に流す"],["chote","長手に流す"]],s.ceilKata==="chote"?"chote":"tante"); }
      h+=row837("天井ボードの割り付け","bdLay952",[["shin","芯割り"],["mamono","真物スタート"]],s.bdLay952==="mamono"?"mamono":"shin","芯割り＝通り芯で割って両端が同じ。真物スタート＝い・1の通り芯から真物");
    }
    h+='<p class="hint" style="margin:10px 2px 0">部屋ごとに天井の商品（カタログの天井材・羽目板など）を選ぶ時は、図面で部屋を押して［仕上げ］から。</p>';
    if(box.__h912===h && box.firstChild) return;   /* CAD-912（Fable）：中身が同じなら作り直さない（理由は CAD-257 の所と同じ） */
    box.__h912=h; box.innerHTML=h;
    [].forEach.call(box.querySelectorAll("[data-k837] button"),function(b){ b.onclick=function(){
      var k=b.parentNode.getAttribute("data-k837"), v=b.getAttribute("data-v");
      if(k==="danC"||k==="rfMawari") v=(v==="1"); else if(k==="ch"||k==="ch2"||k==="lamiT"||k==="tenjoSec") v=+v;
      try{ if(typeof pushUndo==="function") pushUndo(); }catch(e){}
      s[k]=v; if(k==="ceilKata"){ try{ localStorage.setItem("gosei-ceilkata-v1",v); }catch(e){} }
      try{ save(); }catch(e){} try{ if((k==="ch"||k==="ch2")&&typeof drawSec==="function") drawSec(); }catch(e){} try{ if(typeof drawSpec==="function") drawSpec(); }catch(e){}
      renderX837(); sync();
    }; });
  }
  window.__ceilX837 = function(){ try{ renderX837(); }catch(e){} };
  function sync(){ var s=SS(); if(!s) return; try{ renderX837(); }catch(e){}
    [["zoWM258",s.rfWallMat||"cloth"],["zoCM258",s.rfCeilMat||"cloth"]].forEach(function(a){ var el=document.getElementById(a[0]); if(!el) return;
      [].forEach.call(el.querySelectorAll("button"),function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-v")===a[1]?"true":"false"); }); }); }
  function curTab(bar){ var b=bar&&bar.querySelector('button[aria-pressed="true"]'); return b?b.dataset.t254:""; }
  var busy=false;
  function apply(){
    if(busy) return; busy=true;
    try{
      var st=document.getElementById("st4"), bar=st&&st.querySelector(":scope > .tabs254"); if(!st||!bar||!st.getClientRects().length) return;
      if(st.classList.contains("v840")) return;   /* CAD-840 */
      var zo=isZo(), kb=bar.querySelector('button[data-t254="'+T_KOZO+'"]');
      if(zo&&!kb){ kb=document.createElement("button"); kb.type="button"; kb.textContent="構造・外装"; kb.dataset.t254=T_KOZO; var last=bar.lastElementChild; bar.insertBefore(kb,last); }
      if(!zo&&kb){ var was=kb.getAttribute("aria-pressed")==="true"; kb.remove(); if(was){ var f=bar.querySelector("button"); if(f) f.click(); } }
      if(!zo){ [].forEach.call(st.querySelectorAll(".hid258"),function(e){e.classList.remove("hid258");}); return; }
      var cur=curTab(bar), cloth=SS().cloth!==false;
      var put=function(e,tab){ if(!e) return; e.classList.toggle("hid254",cur!==tab); };
      /* 仕上げ（クロス仕上げ／なし）と壁の仕上げ材 → 壁タブ、天井の仕上げ材 → 天井タブ */
      var cl=document.getElementById("clSeg"), sub=cl&&cl.previousElementSibling;
      put(cl,"壁"); if(sub&&sub.classList.contains("sub2")) put(sub,"壁");
      put(document.getElementById("zoWall258"),"壁"); var wl=document.getElementById("zoWall258"); if(wl) wl.classList.toggle("hid258",!cloth);
      put(document.getElementById("zoCeil258"),"天井");
      var cm=document.getElementById("zoCM258"), nt=document.getElementById("zoNote258");
      if(cm){ cm.previousElementSibling.classList.toggle("hid258",!cloth); cm.classList.toggle("hid258",!cloth); } if(nt) nt.classList.toggle("hid258",cloth);
      /* 構造・外まわりの項目 → 専用タブ（見出しごと） */
      [].forEach.call(st.querySelectorAll("h2.ux-h"),function(h){
        if(h.closest("details")) return; var k=(h.getAttribute("data-uxk")||(h.firstChild?h.firstChild.textContent:h.textContent)).trim();
        if(!KOZO.some(function(p){return k.indexOf(p)===0;})) return;
        put(h,T_KOZO); var el=h.nextElementSibling;
        while(el&&(el.tagName!=="H2"||el.classList.contains("ux-sub"))&&el.tagName!=="DETAILS"&&!el.classList.contains("ux-n")){ put(el,T_KOZO); el=el.nextElementSibling; }
      });
    }catch(e){} finally{ busy=false; }
  }
  function boot(){ try{ build(); sync(); apply(); }catch(e){} }
  setInterval(boot,400);
  /* 既存のタブ（CAD-254）が付け外しした直後に、すぐ直す（ちらつき防止） */
  try{ new MutationObserver(function(){ apply(); }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]}); }catch(e){}
})();
