// @block ph1038
/* ===== CAD-1037（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-4 写真を図面に貼る／2-5 解体して分かった事のメモ）=====
   部屋の仕上げの画面（roomFinSheet）に［写真・解体メモ］：
   ・［📷 写真を撮る・選ぶ］（iPhone のカメラ／写真から）。［前］［中］［後］を選んでから撮る。縮めて（長い辺1600・JPEG 0.8）今の「現場の写真」と同じ所（IndexedDB gosei-photos）へ。
     写真には部屋の位置 p・部屋の名前 room1038 を付ける → 今の［現場の写真］の一覧にも出る（着工前／施工中／完成）
   ・図面（新しい平面図）の部屋に小さいカメラの印（写真の枚数）。押すと写真が大きく出る（2本指で拡大・横にすべらせて次）。印は図面の絵の外の重ね物なので印刷には出ない
   ・解体メモ：よくある言葉［腐れ］［シロアリ］［雨漏りの跡］［柱が細い］［下地が無い］［配線あり］＋一言。S.memo1038＝[{p, w:[], t, at}]
     「腐れ」「シロアリ」を選んだら［＋ 柱・土台を選ぶ（壁の中へ）］［＋ 白蟻の補修（予備）を見積に］を出す（自動では入れない。押したら入る） */
(function(){
"use strict";
if (window.PH1038) return;
var CAT = [["mae", "前"], ["chu", "中"], ["kan", "後"]], CATN = {mae: "着工前", chu: "施工中", shin: "進捗", kan: "完成"};
var WORDS = ["腐れ", "シロアリ", "雨漏りの跡", "柱が細い", "下地が無い", "配線あり"];
var kind = "mae", cache = {t: 0, list: [], pj: null};
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function pj(){ try { return PJ.cur; } catch(e){ return null; } }
function cidAt(p){ try { var R = roomsCalc(), i = Math.floor((p[0] - R.b.x0) / R.st), j = Math.floor((p[1] - R.b.y0) / R.st); return (i >= 0 && j >= 0 && i < R.NX && j < R.NY) ? R.comp[j * R.NX + i] : null; } catch(e){ return null; } }
function all(force){
  var k = pj(); if (!k || typeof phList !== "function") return Promise.resolve([]);
  if (!force && cache.pj === k && Date.now() - cache.t < 4000) return Promise.resolve(cache.list);
  return phList(k).then(function(L){ cache = {t: Date.now(), pj: k, list: (L || []).filter(function(x){ return Array.isArray(x.p); }).sort(function(a, b){ return a.at - b.at; })}; return cache.list; }, function(){ return []; });
}
function ofRoom(L, r){ return L.filter(function(x){ return cidAt(x.p) === r.cid; }); }
/* ---------- メモ ---------- */
function memoOf(r){ var M = (S.memo1038 || []); for (var i = 0; i < M.length; i++) if (cidAt(M[i].p) === r.cid) return M[i]; return null; }
function memoSet(r, o){ S.memo1038 = (S.memo1038 || []).filter(function(m){ return cidAt(m.p) !== r.cid; }); if ((o.w && o.w.length) || o.t) S.memo1038.push({p: r.p.slice(), w: o.w || [], t: o.t || "", at: Date.now()}); try { save(); } catch(e){} }
/* ---------- 部屋の画面の中 ---------- */
function mount(host, r){
  if (!host) return;
  var lbl = ""; try { lbl = roomLbl(r); } catch(e){}
  host.innerHTML = '<div class="ph1038"><div class="g3"><span class="lb">写真</span>' + CAT.map(function(c){ return '<button type="button" class="o' + (kind === c[0] ? " on" : "") + '" data-k="' + c[0] + '">' + c[1] + "</button>"; }).join("") + '</div>'
    + '<label class="add">📷 写真を撮る・選ぶ<input type="file" accept="image/*" multiple hidden></label><div class="th"></div>'
    + '<div class="lab">解体して分かった事（メモ）</div><div class="ws">' + WORDS.map(function(w){ return '<button type="button" class="o" data-w="' + esc(w) + '">' + esc(w) + "</button>"; }).join("") + '</div>'
    + '<input type="text" class="tx" placeholder="一言（例：北側の土台が柔らかい）" maxlength="80"><div class="sg"></div></div>';
  var q = function(s){ return host.querySelector(s); };
  function paintMemo(){
    var m = memoOf(r) || {w: [], t: ""};
    host.querySelectorAll("[data-w]").forEach(function(b){ b.classList.toggle("on", (m.w || []).indexOf(b.dataset.w) >= 0); });
    if (document.activeElement !== q(".tx")) q(".tx").value = m.t || "";
    var bad = (m.w || []).some(function(w){ return w === "腐れ" || w === "シロアリ"; }), ari = false; try { ari = S.hgAri === "maybe"; } catch(e){}
    q(".sg").innerHTML = bad ? '<div class="hint">追加の候補（押したら入ります）</div><div class="g2"><button type="button" class="o" data-sg="wall">＋ 柱・土台を選ぶ（壁の中へ）</button><button type="button" class="o' + (ari ? " on" : "") + '" data-sg="ari">' + (ari ? "✓ 白蟻の補修（予備）が入っています" : "＋ 白蟻の補修（予備）を見積に") + "</button></div>" : "";
  }
  function paintTh(){
    all(true).then(function(L){ var A = ofRoom(L, r), th = q(".th"); if (!th) return;
      th.innerHTML = A.length ? A.map(function(x, i){ var u = ""; try { u = URL.createObjectURL(x.thumb || x.blob); } catch(e){} return '<button type="button" data-i="' + i + '"><img src="' + u + '" alt=""><span>' + esc(CATN[x.cat] || "") + "</span></button>"; }).join("") : '<div class="hint">まだ写真はありません。撮ると図面のこの部屋にカメラの印が付きます</div>';
      th.querySelectorAll("[data-i]").forEach(function(b){ b.onclick = function(){ view(A, +b.dataset.i, lbl); }; }); });
  }
  host.addEventListener("click", function(e){
    var b = e.target.closest("button"); if (!b || !host.contains(b)) return;
    if (b.dataset.k){ kind = b.dataset.k; host.querySelectorAll("[data-k]").forEach(function(x){ x.classList.toggle("on", x.dataset.k === kind); }); return; }
    if (b.dataset.w){ var m = memoOf(r) || {w: [], t: ""}, w = (m.w || []).slice(), i = w.indexOf(b.dataset.w); if (i >= 0) w.splice(i, 1); else w.push(b.dataset.w); memoSet(r, {w: w, t: m.t}); paintMemo(); return; }
    if (b.dataset.sg === "wall"){ var h = document.getElementById("wc1034h"); if (h){ h.scrollIntoView({behavior: "smooth", block: "start"}); try { toast("壁の絵で、柱の下（根継ぎ）・柱の上（取り替え）・土台を押してください"); } catch(x){} } return; }
    if (b.dataset.sg === "ari"){ try { S.hgAri = S.hgAri === "maybe" ? undefined : "maybe"; if (!S.hgAri) delete S.hgAri; save(); toast(S.hgAri ? "白蟻 防蟻処理・被害部の補修（予備）を見積に入れました" : "白蟻の補修（予備）を外しました"); } catch(x){} paintMemo(); return; }
  });
  q(".tx").addEventListener("change", function(){ var m = memoOf(r) || {w: [], t: ""}; memoSet(r, {w: m.w, t: this.value.trim()}); });
  q("input[type=file]").addEventListener("change", function(){
    var F = Array.prototype.slice.call(this.files || []), inp = this; if (!F.length || typeof phShrink !== "function") return;
    var k = pj(); if (!k){ try { toast("現場を保存してから写真を入れてください"); } catch(x){} return; }
    var n = 0;
    (function next(){
      if (!F.length){ inp.value = ""; try { toast(n + "枚 入れました（現場の写真にも入っています）"); } catch(x){} paintTh(); try { tick(true); } catch(x){} return; }
      var f = F.shift();
      Promise.all([phShrink(f, 1600, 0.8), phShrink(f, 320, 0.7)]).then(function(R){
        var at = Date.now(); try { if (f.lastModified) at = f.lastModified; } catch(x){}
        return phPut({id: "ph" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pj: k, cat: kind, at: at, blob: R[0], thumb: R[1], p: r.p.slice(), room1038: lbl});
      }).then(function(){ n++; next(); }, function(){ next(); });
    })();
  });
  paintMemo(); paintTh();
}
/* ---------- 写真を大きく見る（2本指で拡大・横にすべらせて次）---------- */
function view(A, i, title){
  if (!A || !A.length) return; var ov = document.createElement("div"); ov.id = "ph1038v"; document.body.appendChild(ov);
  var urls = [], sc = 1, tx = 0, ty = 0;
  function show(){ var x = A[i], u = urls[i]; if (!u){ try { u = urls[i] = URL.createObjectURL(x.blob); } catch(e){} } sc = 1; tx = ty = 0;
    var d = new Date(x.at || 0);
    ov.innerHTML = '<div class="hd"><span>' + esc(title || x.room1038 || "") + "・" + esc(CATN[x.cat] || "") + "・" + (d.getMonth() + 1) + "/" + d.getDate() + "　" + (i + 1) + "／" + A.length + '</span><button type="button" data-x>✕</button></div><div class="im"><img src="' + u + '" alt=""></div>' + (A.length > 1 ? '<button type="button" class="pv" data-d="-1">‹</button><button type="button" class="nx" data-d="1">›</button>' : ""); }
  function tf(){ var im = ov.querySelector("img"); if (im) im.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + sc + ")"; }
  function go(d){ i = (i + d + A.length) % A.length; show(); }
  function close(){ ov.remove(); urls.forEach(function(u){ try { URL.revokeObjectURL(u); } catch(e){} }); }
  ov.addEventListener("click", function(e){ var b = e.target.closest("button"); if (!b) return; if (b.hasAttribute("data-x")) close(); else if (b.dataset.d) go(+b.dataset.d); });
  var P = new Map(), d0 = 0, s0 = 1, sx = 0, sy = 0, t0x = 0, t0y = 0, moved = false;
  ov.addEventListener("pointerdown", function(e){ if (e.target.closest("button")) return; P.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (P.size === 1){ sx = e.clientX; sy = e.clientY; t0x = tx; t0y = ty; moved = false; } if (P.size === 2){ var a = Array.from(P.values()); d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); s0 = sc; } });
  ov.addEventListener("pointermove", function(e){ if (!P.has(e.pointerId)) return; P.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (P.size === 2 && d0 > 0){ var a = Array.from(P.values()); sc = Math.max(1, Math.min(6, s0 * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / d0)); tf(); moved = true; }
    else if (P.size === 1 && sc > 1){ tx = t0x + e.clientX - sx; ty = t0y + e.clientY - sy; tf(); moved = true; } });
  var up = function(e){ if (!P.has(e.pointerId)) return; var was = P.size; P.delete(e.pointerId); if (was === 1 && sc <= 1.02 && !moved){ var dx = e.clientX - sx; if (Math.abs(dx) > 50 && A.length > 1) go(dx < 0 ? 1 : -1); } if (sc <= 1.02){ sc = 1; tx = ty = 0; tf(); } };
  ov.addEventListener("pointerup", up); ov.addEventListener("pointercancel", up);
  show();
}
/* ---------- 図面のカメラの印（新しい平面図の上に重ねる。印刷には出ない）---------- */
var lay = null, sigL = "";
function tick(force){
  var root = document.getElementById("zumenRoot"), svg = root && root.offsetWidth > 0 && getComputedStyle(root).display !== "none" ? root.querySelector('svg[aria-label="平面図"]') : null;
  if (!svg){ if (lay) lay.style.display = "none"; return; }
  all(!!force).then(function(L){
    var mid = svg.parentNode; if (!mid) return;
    if (!lay || lay.parentNode !== mid){ if (lay) lay.remove(); lay = document.createElement("div"); lay.className = "ly1038"; mid.appendChild(lay); }
    lay.style.display = "";
    var G = {}, R = null; try { R = roomsCalc(); } catch(e){}
    L.forEach(function(x){ var c = cidAt(x.p); if (c == null) return; (G[c] = G[c] || []).push(x); });
    var m = svg.getScreenCTM(), mb = mid.getBoundingClientRect(), h = "", keys = Object.keys(G);
    if (!m || !R){ lay.innerHTML = ""; return; }
    keys.forEach(function(c){ var r = R.byCid && R.byCid[c]; if (!r || !r.cells) return; var x0 = 1e9, y0 = 1e9; r.cells.forEach(function(k){ var i = k % R.NX, j = (k - i) / R.NX; x0 = Math.min(x0, R.b.x0 + i * R.st); y0 = Math.min(y0, R.b.y0 + j * R.st); });
      var pt = svg.createSVGPoint(); pt.x = x0 + 120; pt.y = y0 + 120; var s = pt.matrixTransform(m);   /* 部屋の左上の隅（部屋の名前・広さの字に重ねない） */
      var X = s.x - mb.left, Y = s.y - mb.top; if (X < 0 || Y < 0 || X > mb.width || Y > mb.height) return;
      h += '<button type="button" data-c="' + c + '" style="left:' + Math.round(X) + "px;top:" + Math.round(Y) + 'px">📷<b>' + G[c].length + "</b></button>"; });
    var sig = h; if (sig !== sigL || !lay.firstChild){ sigL = sig; lay.innerHTML = h;
      lay.querySelectorAll("[data-c]").forEach(function(b){ var stop = function(e){ e.stopPropagation(); }; b.addEventListener("pointerdown", stop); b.addEventListener("pointerup", stop); b.onclick = function(e){ e.stopPropagation(); var r = R.byCid[b.dataset.c], t = ""; try { t = roomLbl(r); } catch(x){} view(G[b.dataset.c], 0, t); }; }); }
  });
}
setInterval(function(){ try { tick(false); } catch(e){} }, 900);
(function(){ if (document.getElementById("ph1038css")) return; var c = document.createElement("style"); c.id = "ph1038css";
  c.textContent = ".ph1038 .g3{display:flex;gap:6px;align-items:center}.ph1038 .lb{font-size:13px;font-weight:800;flex:0 0 auto;margin-right:2px}.ph1038 .o{border:1.5px solid #d5dde8;border-radius:10px;padding:7px 10px;font:inherit;font-weight:800;font-size:13px;background:#fff;color:#18202a;flex:1}.ph1038 .o.on,#mbox .ph1038 .o.on{background:#1f2937!important;color:#fff!important;border-color:#1f2937!important}"
    + ".ph1038 .add{display:flex;align-items:center;justify-content:center;min-height:48px;margin-top:6px;border-radius:11px;background:#1f2937;color:#fff;font-weight:800;font-size:15px}.ph1038 .th{display:flex;gap:6px;overflow-x:auto;margin-top:6px;padding-bottom:2px}.ph1038 .th button{flex:0 0 auto;border:0;padding:0;background:none;position:relative}.ph1038 .th img{width:84px;height:84px;object-fit:cover;border-radius:9px;display:block}.ph1038 .th span{position:absolute;left:4px;bottom:4px;font-size:10px;font-weight:800;color:#fff;background:rgba(0,0,0,.55);border-radius:4px;padding:0 4px}"
    + ".ph1038 .lab{font-size:13px;font-weight:800;margin:10px 0 4px;color:#374151}.ph1038 .ws{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.ph1038 .tx{width:100%;min-height:42px;margin-top:6px;border:1.5px solid #d5dde8;border-radius:10px;padding:0 10px;font:inherit;font-size:16px;box-sizing:border-box}.ph1038 .g2{display:flex;flex-direction:column;gap:5px;margin-top:4px}.ph1038 .hint{font-size:11.5px;color:#6b7280;margin:6px 2px 0;font-weight:600}"
    + "#ph1038v{position:fixed;inset:0;z-index:2147483500;background:#000;display:flex;flex-direction:column;touch-action:none}#ph1038v .hd{display:flex;align-items:center;color:#fff;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;font-size:13px;font-weight:700}#ph1038v .hd span{flex:1}#ph1038v .hd button{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:10px;width:42px;height:42px;font-size:18px}"
    + "#ph1038v .im{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden}#ph1038v img{max-width:100%;max-height:100%;transform-origin:center;user-select:none;-webkit-user-drag:none}#ph1038v .pv,#ph1038v .nx{position:absolute;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.18);color:#fff;font-size:30px;width:44px;height:64px;border-radius:10px}#ph1038v .pv{left:6px}#ph1038v .nx{right:6px}"
    + ".ly1038{position:absolute;inset:0;pointer-events:none;z-index:3}.ly1038 button{position:absolute;pointer-events:auto;border:1.5px solid #1f2937;background:#fff;border-radius:14px;padding:1px 7px;font-size:12px;line-height:20px;box-shadow:0 1px 3px rgba(0,0,0,.2)}.ly1038 b{margin-left:2px;font-size:11px}@media print{.ly1038{display:none!important}}";
  document.head.appendChild(c); })();
window.PH1038 = {mount: mount, view: view, tick: tick, all: all, memoOf: memoOf};
})();
