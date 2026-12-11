
(function(){ "use strict";
  /* ===== CAD-266：仕様の断熱の所に「地域区分」と「厚さ・材料」のチップを足す =====
     ・地域区分は端末に覚える（gosei-region-v1）。選んでも、保存済み現場の見積は勝手に変わらない
       （効くのは 266で作った新築・増築 と、厚さを自分で選んだ現場だけ。本体の danActive266 が判定）。
     ・チップを押すと dan266 が立ち、今の効いている厚さを3部位とも取り込んでから押した所だけ変える。
     ・単価表（WORK）の断熱の品目名と仮単価も、今の厚さに同期させる（自分の単価があればそちらが勝つ）。 */
  var XPS_F = [30, 40, 45, 50, 65, 80, 90, 95, 100];
  var XPS_RF = [20, 25, 30, 35, 40, 45];
  var GW_W = [85, 100, 105, 110, 140, 155];
  var GW_C = [30, 105, 155, 180, 220];
  var LEGSM = {danF: "押出法ポリスチレン 45mm", danW: "グラスウール 105mm（壊した面にだけ入ります）", danC: "グラスウール 155mm"};
  var LEGWK = {danF: ["断熱 床（押出法PS 45mm）", 2000], danW: ["断熱 壁（GW 105mm）", 1000], danC: ["断熱 天井（GW 155mm）", 1300]};
  var BASENM = {danF: "断熱 床", danW: "断熱 壁", danC: "断熱 天井"};
  var sig266 = "";
  function rows266(){
    return [].slice.call(document.querySelectorAll("#st4 .sprow")).filter(function(r){ return !!r.querySelector("[data-dan]"); });
  }
  function keyOf(r){ var b = r.querySelector("[data-dan]"); return b ? b.dataset.dan : null; }
  function activate266(){
    if (S.dan266) return;
    S.danFT = danT266("danF"); S.danWT = danT266("danW"); S.danCT = danT266("danC");
    if (S.danFMat !== "fuku") S.danFMat = "xps";
    S.dan266 = true;
  }
  function after266(){ try { save(); } catch(e){} try { drawSpec(); } catch(e){} sig266 = ""; sync266(); }
  function setT266(key, v){ activate266(); if (key === "danF") S.danFT = v; else if (key === "danW") S.danWT = v; else S.danCT = v; after266(); }
  function setMat266(m){ activate266(); S.danFMat = m; if (m === "fuku") S.danFT = 45; else if (S.mode !== "zo" && S.danFT > 45) S.danFT = 45; after266(); }
  function setRegion266(v){ try { localStorage.setItem("gosei-region-v1", String(v)); } catch(e){} sig266 = ""; sync266(); }
  function syncWork266(){
    try {
      ["danF", "danW", "danC"].forEach(function(k){
        var wk = null;
        for (var i = 0; i < WORK.length; i++) if (WORK[i][0] === k){ wk = WORK[i]; break; }
        if (!wk) return;
        if (danActive266()){ wk[1] = danName266(k, BASENM[k]); var pr = danPrice266(k); if (pr.avg) wk[4] = pr.p; }
        else { wk[1] = LEGWK[k][0]; wk[4] = LEGWK[k][1]; }
      });
    } catch(e){}
  }
  function regionBox266(){
    var det = document.querySelector("#st4 details.rfAdv"); if (!det) return null;
    var box = document.getElementById("danRegion266");
    if (!box){
      box = document.createElement("div"); box.id = "danRegion266";
      var h2 = null;
      det.querySelectorAll("h2").forEach(function(h){ if (!h2 && /断熱材/.test(h.textContent)) h2 = h; });
      if (h2 && h2.nextSibling) det.insertBefore(box, h2.nextSibling); else if (h2) det.appendChild(box); else det.insertBefore(box, det.firstChild);
    }
    return box;
  }
  function renderRegion266(box){
    var rg = region266(), zo = S.mode === "zo", std = DANSTD266[rg];
    var html = '<div class="sub2">地域区分（断熱の標準の厚さを決めます）</div><div class="chips">' +
      [1, 2, 3, 4, 5, 6, 7, 8].map(function(v){ return '<button type="button" data-rg="' + v + '" aria-pressed="' + (v === rg) + '">' + v + '地域</button>'; }).join("") + '</div>';
    if (zo) html += '<p class="hint" style="margin-top:4px">' + rg + '地域の標準：床' + std[0] + 'mm・壁' + std[1] + 'mm・天井' + std[2] + 'mm' + (rg <= 2 ? '。壁は柱の中だけでは入らない厚さなので目安です（外張りの併用が前提）' : '') + (rg === 8 ? '。壁と床は基準が無いため、従来の厚さを残しています' : '') + '</p>';
    else html += '<p class="hint" style="margin-top:4px">リフォームでは地域の標準は使いません（お客さんの予算に合わせて、床の材料と厚さを下で選べます）。</p>';
    box.innerHTML = html;
    box.querySelectorAll("[data-rg]").forEach(function(b){ b.onclick = function(){ setRegion266(+b.dataset.rg); }; });
  }
  function chipsHtml266(list, cur, stdV){
    return list.map(function(v){ return '<button type="button" data-t="' + v + '" aria-pressed="' + (v === cur) + '">' + v + 'mm' + (v === stdV ? '（標準）' : '') + '</button>'; }).join("");
  }
  function renderRow266(r){
    var key = keyOf(r); if (!key) return;
    var act = danActive266(), t = danT266(key), mat = danMat266(), zo = S.mode === "zo";
    var small = r.querySelector("div small");
    var sm;
    if (!act) sm = LEGSM[key];
    else if (key === "danF") sm = mat === "fuku" ? "フクフォーム（ビーズ法ポリスチレン） " + t + "mm" : "押出法ポリスチレン " + t + "mm";
    else if (key === "danW") sm = "グラスウール " + t + "mm（壊した面にだけ入ります）";
    else sm = "グラスウール " + t + "mm";
    if (small && small.textContent !== sm) small.textContent = sm;
    var box = r.querySelector(":scope > .danCh266");
    var need = (key === "danF") || zo;
    if (!need){ if (box) box.remove(); var n0 = r.querySelector(":scope > .danNote266"); if (n0) n0.remove(); return; }
    if (!box){ box = document.createElement("div"); box.className = "chips danCh266"; r.appendChild(box); }
    var html = "";
    if (key === "danF"){
      if (!zo) html += '<button type="button" data-m="xps" aria-pressed="' + (mat === "xps") + '">押出法ポリスチレン</button><button type="button" data-m="fuku" aria-pressed="' + (mat === "fuku") + '">フクフォーム</button>';
      var list = zo ? XPS_F : (mat === "fuku" ? [45] : XPS_RF);
      html += chipsHtml266(list, t, zo ? danStd266("danF") : 0);
    } else if (key === "danW") html = chipsHtml266(GW_W, t, danStd266("danW"));
    else html = chipsHtml266(GW_C, t, danStd266("danC"));
    if (box.getAttribute("data-h") !== html){
      box.setAttribute("data-h", html); box.innerHTML = html;
      box.querySelectorAll("[data-t]").forEach(function(b){ b.onclick = function(){ setT266(key, +b.dataset.t); }; });
      box.querySelectorAll("[data-m]").forEach(function(b){ b.onclick = function(){ setMat266(b.dataset.m); }; });
    }
    var note = r.querySelector(":scope > .danNote266"), nt = "";
    if (key === "danF" && !zo && mat === "fuku") nt = "フクフォームは根太の間に入れる床断熱材です。厚さは45mm（根太45用）です。";
    if (key === "danW" && zo && region266() <= 2 && t === danStd266("danW")) nt = "1・2地域の壁は、柱の中だけでは入らない厚さです。外張りの併用が前提の目安として置いています。";
    if (nt){ if (!note){ note = document.createElement("div"); note.className = "danNote266"; r.appendChild(note); } if (note.textContent !== nt) note.textContent = nt; }
    else if (note) note.remove();
  }
  function sync266(){
    try {
      if (typeof S === "undefined" || !S || typeof danActive266 !== "function") return;
      syncWork266();
      var rows = rows266(); if (!rows.length) return;
      var box = regionBox266(); if (!box) sig266 = "";
      rows.forEach(function(r){ var k = keyOf(r); if ((k === "danF" || S.mode === "zo") && !r.querySelector(":scope > .danCh266")) sig266 = ""; });
      var sig = [region266(), S.mode, danActive266() ? 1 : 0, danT266("danF"), danT266("danW"), danT266("danC"), danMat266()].join("|");
      if (sig === sig266) return;
      sig266 = sig;
      if (box) renderRegion266(box);
      rows.forEach(renderRow266);
    } catch(e){}
  }
  setInterval(sync266, 500); sync266();
})();
