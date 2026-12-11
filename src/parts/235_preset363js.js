
/* ===== CAD-363：部屋の見本（プリセット） =====
   翔伍の発案（2026-11-18）：「何も無いとイメージが難しい」への対応。
   描く画面で外形が無い時だけ畳数の見本を並べ、タップでその大きさの
   長方形の外形をそのまま置く。置いたら寸法画面でコントローラー
   （#selBar と同じ見た目）が出て、横・縦の長さと回転をその場で直せる。
   辺の付け方は既存の定型「四角」と同じ（R・D は決定、L・U は吸収役）。
   既存の操作（なぞり描き・寸法パッド・点滅）には触らない。 */
(function(){
  var SIZES363 = [
    ["3畳", 1820, 2730], ["4.5畳", 2730, 2730], ["6畳", 2730, 3640], ["8畳", 3640, 3640],
    ["10畳", 3640, 4550], ["12畳", 3640, 5460], ["16畳", 3640, 7280], ["20畳", 4550, 7280]
  ];
  var rot363 = false;        /* true = 横長（縦横を入れ替えて置く） */
  var placed363 = null;      /* 置いた見本 {name}。コントローラーの有効印 */
  function G363(id){ return document.getElementById(id); }
  function hasEdges363(){ try { return !!(typeof S !== "undefined" && S.edges && S.edges.length); } catch(e){ return false; } }
  function tut363(){ try { return document.body.classList.contains("nbtutRun"); } catch(e){ return false; } }
  function modeRf363(){ try { return typeof S !== "undefined" && S.mode === "rf"; } catch(e){ return false; } }

  /* ---------- 描く画面：見本箱 ---------- */
  function drawGrid363(){
    var g = G363("presetGrid363"); if (!g) return;
    g.innerHTML = SIZES363.map(function(sz, i){
      var W = rot363 ? sz[2] : sz[1], D = rot363 ? sz[1] : sz[2];
      var sc = 40 / Math.max(W, D);
      return '<button data-p363="' + i + '" type="button"><svg viewBox="0 0 46 46"><rect x="' + (23 - W * sc / 2).toFixed(1) + '" y="' + (23 - D * sc / 2).toFixed(1) + '" width="' + (W * sc).toFixed(1) + '" height="' + (D * sc).toFixed(1) + '" fill="#EEF4FB" stroke="#2563B0" stroke-width="2"/></svg><span><b>' + sz[0] + '</b><small>' + fmt(W) + ' × ' + fmt(D) + '</small></span></button>';
    }).join("");
    g.querySelectorAll("[data-p363]").forEach(function(b){
      b.addEventListener("click", function(){ place363(SIZES363[+b.dataset.p363]); });
    });
    var rb = G363("presetRot363");
    if (rb) rb.textContent = "回転（今は" + (rot363 ? "横長" : "縦長") + "）";
  }
  function updBox363(){
    var box = G363("presetBox363"); if (!box) return;
    var show = !hasEdges363() && !tut363() && modeRf363();   /* CAD-365：畳の見本はリフォームの時だけ（新築・増築は坪決めを一番上に） */
    if (show && box.hidden) drawGrid363();
    box.hidden = !show;
  }
  function place363(sz){
    var W = rot363 ? sz[2] : sz[1], D = rot363 ? sz[1] : sz[2];
    resetPV();
    if (S.edges) pushUndo();   /* CAD-259 と同じ作法 */
    S.edges = [{d:"R", v:W, set:true}, {d:"D", v:D, set:true}, {d:"L", v:W, set:false}, {d:"U", v:D, set:false}];
    try { HB.__presetSig400 = S.edges.map(function(e){ return e.d + e.v; }).join(","); } catch(e){}
    S.house = -1; solve(); save();
    go(2);
    placed363 = {name: sz[0]};
    drawBar363();
    toast(sz[0] + "の見本を置きました");
  }

  /* ---------- 寸法画面：コントローラー ---------- */
  /* 見本の形のまま（R・D が決定、L・U が吸収役の長方形）かどうか */
  function pat363(){
    if (!hasEdges363() || S.edges.length !== 4) return false;
    var e = S.edges;
    return e[0].d === "R" && e[1].d === "D" && e[2].d === "L" && e[3].d === "U" && e[0].set && e[1].set && !e[2].set && !e[3].set;
  }
  function cur363(){ var b = bbox(); return {w: Math.round(b.w), d: Math.round(b.h)}; }
  function setSize363(W, D){
    var e = S.edges;
    e[0].v = W; e[0].set = true; e[0].usr = true;
    e[1].v = D; e[1].set = true; e[1].usr = true;
    e[2].v = W; e[2].set = false; delete e[2].b0;   /* 吸収役は solve() が合わせ直す */
    e[3].v = D; e[3].set = false; delete e[3].b0;
    solve(); save(); drawPlan(); drawBar363();
  }
  function drawBar363(){
    var bar = G363("presetBar363"); if (!bar) return;
    if (!placed363 || !pat363()){ bar.hidden = true; return; }
    var c = cur363();
    bar.innerHTML = '<div class="r1"><span>' + placed363.name + 'の見本　' + fmtD319(c.w) + ' × ' + fmtD319(c.d) + '</span><button id="pbEnd363" type="button">終了</button></div>' +
      '<div class="r2"><button id="pbW363" type="button">横の長さ</button><button id="pbD363" type="button">縦の長さ</button><button id="pbRot363" type="button">回転</button></div>';
    bar.hidden = false;
    G363("pbEnd363").addEventListener("click", function(){ placed363 = null; bar.hidden = true; });
    G363("pbW363").addEventListener("click", function(){
      openPad({title: "横の長さ", unit: "mm", value: cur363().w, done: function(v){ if (v != null && v > 0){ pushUndo(); setSize363(Math.max(455, Math.round(v)), cur363().d); } }});
    });
    G363("pbD363").addEventListener("click", function(){
      openPad({title: "縦の長さ", unit: "mm", value: cur363().d, done: function(v){ if (v != null && v > 0){ pushUndo(); setSize363(cur363().w, Math.max(455, Math.round(v))); } }});
    });
    G363("pbRot363").addEventListener("click", function(){ var c2 = cur363(); pushUndo(); setSize363(c2.d, c2.w); });
  }
  /* コントローラーは寸法画面にいる間だけ。離れる／形が変わると自動で終わる。
     表示中の寸法が（辺リスト側の編集などで）変わっていたら書き直す。 */
  function syncBar363(){
    var bar = G363("presetBar363"); if (!bar) return;
    if (!placed363){ bar.hidden = true; return; }
    if ((typeof step !== "undefined" && step !== 2) || !pat363()){ placed363 = null; bar.hidden = true; return; }
    var c = cur363(), want = placed363.name + 'の見本　' + fmtD319(c.w) + ' × ' + fmtD319(c.d);
    var sp = bar.querySelector(".r1 span");
    if (bar.hidden || !sp || sp.textContent !== want) drawBar363();
  }

  var rb0 = G363("presetRot363");
  if (rb0) rb0.addEventListener("click", function(){ rot363 = !rot363; drawGrid363(); });
  drawGrid363(); updBox363();
  setInterval(function(){ updBox363(); syncBar363(); }, 700);
})();
