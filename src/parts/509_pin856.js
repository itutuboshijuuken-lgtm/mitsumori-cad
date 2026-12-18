
/* CAD-856（翔伍 12/1）：図面の上の列に出す物。基本は見積・カタログ・仕様。メニューの［図面の上に出す物を選ぶ］で、自分が使う物に変えられる（4つまで） */
(function(){
  var KEY = "gosei-pin856", DEF = ["est", "cat849", "spec", "tanka"], MAX = 5;   /* CAD-1190（翔伍 12/16「上の詰めたらもうひとつ出せそう」）：5つまで */
  var IT = { est: ["genka", "見積"], cat849: ["catalog", "カタログ"], spec: ["shiage", "仕様"], dz: ["plan", "図面集"], kansei: ["iso", "完成図"], roof: ["kiri", "屋根"],
    save: ["hozon", "保存"], list: ["genba", "開く"], share: ["send", "送る"], walk: ["iso", "一緒に歩く"], print: ["pdf", "印刷"], photo: ["photo", "写真"], doc: ["shorui", "書類"],
    shitae: ["kaku", "下絵"], redraw: ["redraw", "描き直す"], tanka: ["tanka", "単価"], daiku: ["pillar", "大工用"] };   /* CAD-1200：現場で使うなら上の列に出せる */   /* CAD-1190：見積と同じ電卓の絵だったので単価の絵に */   /* CAD-873：単価（大事な所なので上の列に） */
  try { if (!localStorage.getItem("pin873")){ var a873 = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(a873) && a873.indexOf("tanka") < 0 && a873.length < MAX){ a873.push("tanka"); localStorage.setItem(KEY, JSON.stringify(a873)); } localStorage.setItem("pin873", "1"); } } catch(e){}
  var CUSTOK = { kansei: 1, save: 1, list: 1, share: 1, print: 1, photo: 1 };
  function get(){ try { var a = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(a)) return a.filter(function(k){ return IT[k]; }).slice(0, MAX); } catch(e){} return DEF.slice(); }
  function set(a){ try { localStorage.setItem(KEY, JSON.stringify(a)); } catch(e){} try { window.dispatchEvent(new Event("pin855")); } catch(e){} }
  function toggle(k){ var a = get(), i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else { if (a.length >= MAX) return false; a.push(k); } set(a); return true; }
  function ok(k, cust, zo){
    if (!IT[k] || (cust && !CUSTOK[k])) return false;
    if (k === "roof") return !!zo; if (k === "cat849") return !!window.CATV849; if (k === "walk") return !!window.WALK843; if (k === "daiku") return !!window.DAIKU1200; if (k === "share") return !!window.SHARE722;
    if (k === "dz") return typeof dzOpen411 === "function" || !!(window.FAB763 && FAB763.openDz); return true;
  }
  function act(k){
    try { document.getElementById("modal").hidden = true; } catch(e){}
    try {
      if (k === "est"){ if (window.EST721) EST721.open(); else if (window.RUN798) RUN798("est"); }
      else if (k === "spec"){ if (window.SPEC730) SPEC730.open(); else if (window.RUN798) RUN798("spec"); }
      else if (k === "dz"){ if (window.FAB763 && FAB763.openDz) FAB763.openDz(); else if (typeof dzOpen411 === "function") dzOpen411(); }
      else if (k === "roof"){ if (window.roof805) roof805(); }
      else if (k === "redraw"){ var r = document.getElementById("kakuRedraw"); if (r) r.click(); }
      else if (k === "shitae"){ var sb = document.getElementById("sh786Btn"); if (sb) sb.click(); }
      else if (k === "tanka"){ if (window.price807) price807(); }
      else if (window.RUN798) RUN798(k);
    } catch(e){ try { console.warn("[CAD-856] 上の列", e); } catch(x){} }
  }
  window.PIN855 = { IT: IT, MAX: MAX, get: get, set: set, toggle: toggle, can: function(k){ return !!IT[k]; }, ok: ok, act: act, editing: false };
  var st = document.createElement("style");
  st.textContent = "#menu798 .pin855bar{display:flex;align-items:center;gap:8px;margin:4px 0 6px}#menu798 .pin855bar button{min-height:42px;padding:0 14px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#18202A}"
    + "#menu798 .pin855bar.on{background:#E6EFFA;border-radius:12px;padding:6px 8px}#menu798 .pin855bar.on span{flex:1;font-size:13px;font-weight:800;color:#1E4E8C;line-height:1.4}#menu798 .pin855bar.on button{background:#2563EB;border-color:#2563EB;color:#fff}"
    + "#menu798 button[data-a]{position:relative}#menu798 .pin855b{position:absolute;top:5px;right:5px;width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid #2563EB;color:#2563EB;font-size:16px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;z-index:2;pointer-events:none}#menu798 .pin855b.on{background:#2563EB;color:#fff}"
    + "#menu798 .m798t.hero.top856.s2{flex-direction:column;gap:2px;padding-left:4px;padding-right:4px}#menu798 .m798t.hero.top856.s2 img{height:64px;max-width:92%}#menu798 .m798t.hero.top856.s2 .tx{align-items:center}"
    + "#menu798 .m798t.hero.top856.s2{height:auto!important;min-height:124px!important;padding-top:8px!important;padding-bottom:8px!important}#menu798 .m798t.hero.top856.s2 img{height:58px!important}#menu798 .m798t.hero.top856.s2 .tx b{font-size:20px!important;line-height:1.2!important}#menu798 .m798t.hero.top856.s2 .tx small{font-size:11.5px!important;line-height:1.3!important;white-space:nowrap}"
    + "#menu798 .pin855b.on,#menu798 button[data-a] .pin855b.on{color:#fff!important}";
  document.head.appendChild(st);
})();
