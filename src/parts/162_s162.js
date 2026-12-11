
/* ===== CAD-254（255で house3d v4＋室内ビュー）：完成図（立体図）の「きれい（3D）／軽い（従来の立体図）」切替 =====
   きれい＝House3D（three.js は上の text/plain #threeSrc254 に base64 で埋め込み、
   「きれい」を初めて使う時だけ復号して実行する。普段の起動では読み込まない）。
   対象外の家・読み込み失敗・WebGL不可では、何も言わず従来の軽い表示のまま。
   画面を離れる／文脈が立体図でなくなる／軽いに戻す時は、必ず dispose する。 */
(function(){ "use strict";
  var KEY = "gosei-3d-v1";
  var ROT_SIGN = -1;
  var h3 = null;              /* House3D のハンドル（3D表示中だけ生きる） */
  var view254 = "out";        /* 'out'=外観 / 'doll'=断面 / 'in'=室内 */
  var room254 = 0;            /* 室内で見ている部屋の番号（h.room(i) の i） */
  try { var sv541 = JSON.parse(localStorage.getItem("h3dpos541") || "null"); if (sv541 && sv541.view === "in"){ view254 = "in"; room254 = sv541.room || 0; } } catch(e){}   /* CAD-541：最後に室内を見ていたら室内から */
  var threeSt = 0;            /* 0=未読込 1=読込中 2=準備OK 3=失敗（この回は諦める） */
  var threeP = null;
  var asked254 = false;       /* 「軽くしますか？」は1回だけ */
  var sig254 = null, size254 = "";
  window.__h3d254 = null;     /* 検証用：現在のハンドル */
  function $(id){ return document.getElementById(id); }
  function pref(){ try { return localStorage.getItem(KEY) === "fine" ? "fine" : "light"; } catch(e){ return "light"; } }
  function setPref(v){ try { localStorage.setItem(KEY, v); } catch(e){} }
  function isoCtx(){
    try {
      var st6 = $("st6"); if (!st6 || st6.hidden) return false;
      if (st6.classList.contains("pvOn")) return false;                    /* 平面図の間は出さない */
      if (document.body.classList.contains("nbtutRun")) return false;      /* チュートリアル中は出さない */
      var iso = $("iso"); if (iso && iso.parentNode && iso.parentNode.hidden) return false;  /* 展開図の間はカードごと隠れている */
      if (window.__ctx188cur && window.__ctx188cur() !== "iso") return false;               /* 室内図の文脈では出さない */
      return true;
    } catch(e){ return false; }
  }
  function dataSig(){
    try {
      return JSON.stringify([
        S.mode, S.floors, S.ch,
        S.roof, S.k, S.noki, S.keraba, S.ridge, S.muneStep, S.riku412 ? 1 : 0, S.iri446 ? 1 : 0, S.iriR,   /* CAD-558：屋根まわりの設定が変わったら作り直す */

        (S.edges || []).map(function(e){ return e.v; }),
        (S.parts2D || []).length,
        (S.sashes || []).map(function(s){ return [s.cat, s.pos, s.w, s.h, s.name, s.flip, s.frame, s.glass]; }),
        (S.zones || []).length, (S.tenken || []).length, (S.tatami || []).length,
        (S.roomRecs || []).length, (S.roomNames || []).length,
        (S.fx || []).map(function(f){ return [f.k, f.w, f.u, f.z, f.len, f.hgt, f.sd, f.v]; })   /* CAD-529 */
      ]);
    } catch(e){ return ""; }
  }
  function loadThree(){
    if (window.THREE){ threeSt = 2; return Promise.resolve(true); }
    if (threeP) return threeP;
    threeSt = 1;
    threeP = new Promise(function(res){
      try {
        var b64 = $("threeSrc254").textContent.replace(/\s+/g, "");
        var bin = atob(b64), bytes = new Uint8Array(bin.length), i;
        for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var code = new TextDecoder("utf-8").decode(bytes);
        var sc = document.createElement("script");
        sc.textContent = code;
        document.head.appendChild(sc);
        threeSt = window.THREE ? 2 : 3;
        res(threeSt === 2);
      } catch(e){ threeSt = 3; res(false); }
    });
    return threeP;
  }
  function teardown(){
    if (h3){ try { h3.dispose(); } catch(e){} h3 = null; window.__h3d254 = null; }
    var cnv = $("h3d"), iso = $("iso");
    if (cnv) cnv.style.display = "none";
    if (iso) iso.style.display = "";
    sig254 = null; size254 = "";
  }
  function maybeAsk(){
    try {
      if (!h3 || asked254) return;
      if (!(h3.ms > 1500)) return;
      asked254 = true;
      if (typeof askOK !== "function") return;
      var ov = document.getElementById("askOv");
      if (ov && ov.style.display === "flex") return;   /* 他の確認が出ている時は重ねない */
      askOK("軽くしますか？", "OK", function(){ setPref("light"); teardown(); sync254(); }, null);
    } catch(e){}
  }
  var roomSig254 = null;      /* 部屋チップを組み直した時の控え（部屋名＋選択中） */
  function syncRooms(){
    try {
      var row = $("h3dRooms255"); if (!row) return;
      if (!h3 || view254 !== "in" || typeof h3.rooms !== "function"){ row.style.display = "none"; roomSig254 = null; return; }
      var names = [];
      try { names = h3.rooms() || []; } catch(e){ names = []; }
      if (!names.length){ row.style.display = "none"; roomSig254 = null; return; }
      var sg = JSON.stringify(names) + "|" + room254 + "|" + (h3.floorIdx || 0);
      if (sg !== roomSig254){
        roomSig254 = sg;
        row.innerHTML = "";
        try {
          var fls = (typeof h3.floors === "function") ? h3.floors() : [];
          if (fls.length > 1){
            fls.forEach(function(fn, k){
              var fb = document.createElement("button"); fb.type = "button";
              fb.setAttribute("data-h3df", String(k));
              fb.setAttribute("aria-pressed", String(k === h3.floorIdx));
              fb.textContent = fn; fb.style.fontWeight = "900"; fb.style.borderColor = "#B7791F";
              row.appendChild(fb);
            });
          }
        } catch(e){}
        names.forEach(function(nm, i){
          var b = document.createElement("button");
          b.type = "button";
          b.setAttribute("data-h3dr", String(i));
          b.setAttribute("aria-pressed", String(i === room254));
          b.textContent = nm || ("部屋" + (i + 1));
          row.appendChild(b);
        });
      }
      row.style.display = "flex";
    } catch(e){}
  }
  function syncBar(){
    try {
      var bar = $("h3dBar254"); if (!bar) return;
      var ctx = isoCtx();
      bar.style.display = ctx ? "flex" : "none";
      if (!ctx) return;
      var f = pref() === "fine";
      bar.querySelector('[data-h3d="fine"]').setAttribute("aria-pressed", String(f));
      bar.querySelector('[data-h3d="light"]').setAttribute("aria-pressed", String(!f));
      var vs = $("h3dView254");
      if (vs){
        vs.style.display = h3 ? "flex" : "none";
        vs.querySelector('[data-h3dv="out"]').setAttribute("aria-pressed", String(view254 === "out"));
        vs.querySelector('[data-h3dv="doll"]').setAttribute("aria-pressed", String(view254 === "doll"));
        var ib = vs.querySelector('[data-h3dv="in"]');
        if (ib) ib.setAttribute("aria-pressed", String(view254 === "in"));
      }
      syncRooms();
    } catch(e){}
  }
  function sync254(){
    try {
      if (!isoCtx()){ teardown(); syncBar(); return; }
      if (pref() !== "fine"){ teardown(); syncBar(); return; }
      if (!window.House3D || !House3D.supported(S)){ teardown(); syncBar(); return; }  /* 対象外は自動で軽いのまま・three も読み込まない */
      if (threeSt === 3){ syncBar(); return; }
      if (threeSt !== 2){ loadThree().then(function(){ sync254(); }); syncBar(); return; }
      var cnv = $("h3d"), iso = $("iso");
      if (!cnv || !iso) return;
      var sig = dataSig();
      if (h3 && (sig !== sig254 || (size254 && (Math.abs((cnv.clientWidth || 0) - (+size254)) > 8 || Math.abs((cnv.clientHeight || 0) - (+(window.__sizeH534 || 0))) > 8)))){
        try { window.__fpKeep529 = (view254 === "in" && h3.fp) ? Object.assign({}, h3.fp) : null; } catch(e){}
        try { window.__flKeep535 = (view254 === "in" && h3.floorIdx != null) ? h3.floorIdx : null; } catch(e){}
        try { h3.dispose(); } catch(e){} h3 = null; window.__h3d254 = null;   /* 家のデータか大きさが変わったら描き直す */
      }
      if (!h3){
        cnv.style.display = "block";
        var wNow = cnv.clientWidth || 0;
        if (!wNow){ cnv.style.display = "none"; return; }
        var rot0 = ((ROT_SIGN * ((S.rot || 0) % 4)) % 4 + 4) % 4;
        var nh = null;
        try { nh = House3D.render(cnv, S, { view: view254, rot: rot0, room: room254, fp: window.__fpKeep529 || null, fl: window.__flKeep535 }); } catch(e){ nh = null; } window.__fpKeep529 = null;
        if (!nh){   /* WebGL不可など：何も言わず軽いのまま */
          cnv.style.display = "none"; iso.style.display = "";
          threeSt = 3;
          syncBar(); return;
        }
        h3 = nh; window.__h3d254 = h3;
        iso.style.display = "none";
        sig254 = sig; size254 = String(wNow); window.__sizeH534 = cnv.clientHeight || 0;
        maybeAsk();
      }
      syncBar();
    } catch(e){}
  }
  /* 回すボタン（#rotL/#rotR の行）：3D表示中だけ捕捉段で3D側へ振る。
     S.rot の増やし方（rotL=+3／rotR=+1）と save() は従来のハンドラと全く同じ。
     文脈が立体図でない時は触らない（CAD-179 の部屋の立体への振り分けを邪魔しない）。 */
  (function hookRot(){
    var b = $("rotL"); if (!b || !b.parentNode) return;
    var row = b.parentNode;
    if (row.__h3d254Hook) return; row.__h3d254Hook = true;
    row.addEventListener("click", function(e){
      if (!h3 || !isoCtx()) return;
      var t = e.target, bL = $("rotL"), bR = $("rotR"), d = 0;
      if (bL && (t === bL || (bL.contains && bL.contains(t)))) d = 3;
      else if (bR && (t === bR || (bR.contains && bR.contains(t)))) d = 1;
      else return;
      e.stopPropagation(); e.preventDefault();
      try { S.rot = (S.rot || 0) + d; save(); } catch(err){}
      try { h3.rotate(ROT_SIGN * (d === 3 ? -1 : 1)); } catch(err){}
      maybeAsk();
    }, true);
  })();
  document.addEventListener("click", function(e){
    var t = e.target;
    if (t && t.closest){
      var mb = t.closest("[data-h3d]");
      if (mb){
        setPref(mb.getAttribute("data-h3d") === "fine" ? "fine" : "light");
        if (pref() === "light") teardown();
        sync254();
        return;
      }
      var vb = t.closest("[data-h3dv]");
      if (vb && h3){
        var nv = vb.getAttribute("data-h3dv");
        view254 = (nv === "doll" || nv === "in") ? nv : "out";
        if (view254 === "in" && typeof h3.room === "function"){ try { h3.room(room254); } catch(err){ try { h3.view("in"); } catch(e2){} } roomSig254 = null; }
        else { try { h3.view(view254); } catch(err){} }
        maybeAsk(); syncBar();
        return;
      }
      var fb2 = t.closest("[data-h3df]");
      if (fb2 && h3 && typeof h3.floor === "function"){ var k2 = +fb2.getAttribute("data-h3df"); room254 = 0; try { h3.floor(k2); } catch(err){} roomSig254 = null; syncBar(); return; }
      var rb = t.closest("[data-h3dr]");
      if (rb && h3){
        var ri = +rb.getAttribute("data-h3dr");
        if (isFinite(ri) && typeof h3.room === "function"){ room254 = ri; try { h3.room(ri); } catch(err){} roomSig254 = null; maybeAsk(); syncBar(); }
        return;
      }
    }
    setTimeout(sync254, 80);
  }, true);
  window.addEventListener("pagehide", function(){ if (h3){ try { h3.dispose(); } catch(e){} } });
  setInterval(sync254, 400);
  sync254();
})();
