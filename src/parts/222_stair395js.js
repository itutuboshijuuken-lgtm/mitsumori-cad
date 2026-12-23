
/* ===== CAD-395：階段の決め方を作り替え（本人の決定 2026-11-19） =====
   階段は1段目から順に聞く：「最初はまっすぐ何段？ それとも最初から回る？
   回るなら何段で、左回りか右回りか」。決めた部分からその場で絵を描いて
   形を見せ、合っているか確かめながら進める（組み立て画面は全画面）。
   真ん中の直の段数は聞かない：階高から決まる目標段数（階高÷190・切り上げ）
   へ、残りを自動の直で埋める。階高は通常は今の設定（自動）を使い、
   変更の入口だけ置く。
   部屋に収まらなくても取り消さない：警告を出して、はみ出した形のまま
   図面に表示する（本人が見て「この作りじゃダメだ」と気づけるため）。
   並びのデータは既存の o.parts（{t:"s",n}／{t:"m",kind,dir} の列）そのまま。
   ・新しく置いた階段：置いたら組み立て画面が開く（最初から聞く）
   ・既存の階段：選択バーの「階段の形」ボタンが組み立て画面を開く
     （5形プリセットのシートは廃止。既存の階段もその並びとして開ける） */
(function(){ "use strict";
var A306 = window.__st306;
if (!A306) return;
var B = null;   /* {o, bar, draft, q, pk:{kind, dir}} */

function esc395(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
function fd319(v){ try { if (typeof fmtD319 === "function") return fmtD319(v); } catch(e){} return fmt(v); }
function H395(){ var o = B && B.o; return (o && o.kh) || ((typeof S !== "undefined" && S) ? kaidaka1208() : 2640); }   /* CAD-1208 */
function T395(){ return Math.max(1, (typeof best200750 === "function" ? best200750(H395()) : Math.ceil(H395() / 190)) - 1); }   /* CAD-751：新しく置く階段の図面の段（踏み板）＝段数−1（段数は蹴上げ200に一番近い数） */
function tot395(){ return (B ? B.draft : []).reduce(function(a, q){ return a + (q.t === "m" ? (q.kind || 0) : (q.n || 0)); }, 0); }
function partLbl395(q){ return q.t === "s" ? "直" + q.n + "段" : (q.kind === 1 ? "踊り場" : (q.dir === "R" ? "右廻り" : "左廻り") + q.kind + "段"); }
function cloneParts395(p){ return (p || []).map(function(q){ return q.t === "m" ? {t: "m", kind: q.kind, dir: q.dir} : {t: "s", n: q.n}; }); }
function complete395(){ return !!B && B.draft.length > 0 && tot395() === T395(); }

/* ---- 組み立て途中の絵（__st306.layout の幾何をそのまま使う） ---- */
function svgOf395(parts){
  if (!parts.length) return "<div style='height:100%;display:flex;align-items:center;justify-content:center;color:#8A97A5;font-size:14px'>ここに形が出ます</div>";
  var lay = A306.layout(parts), fw = lay.fw, fd = lay.fd, M = Math.max(fw, fd);
  var sw = M / 300, C = "#5B6B7A", g = "";
  g += "<rect x='0' y='0' width='" + fw + "' height='" + fd + "' fill='#fff' stroke='" + C + "' stroke-width='" + (sw * 1.7) + "'/>";
  lay.lines.forEach(function(q){ g += "<line x1='" + q[0] + "' y1='" + q[1] + "' x2='" + q[2] + "' y2='" + q[3] + "' stroke='" + C + "' stroke-width='" + (q[4] >= 1.3 ? sw * 1.3 : sw * .9) + "'/>"; });
  if (lay.walk.length > 1){
    g += "<path d='M" + lay.walk.map(function(p){ return p[0] + " " + p[1]; }).join(" L") + "' fill='none' stroke='" + C + "' stroke-width='" + (sw * 1.5) + "'/>";
    if (lay.head){
      var hx = lay.head[0], hy = lay.head[1], dx = lay.head[2], dy = lay.head[3], L = M * .05, Wd = M * .022, px = -dy, py = dx;
      g += "<polygon points='" + (hx + dx * L) + "," + (hy + dy * L) + " " + (hx + px * Wd) + "," + (hy + py * Wd) + " " + (hx - px * Wd) + "," + (hy - py * Wd) + "' fill='" + C + "'/>";
    }
    var fs = Math.max(34, M / 17), halo = "paint-order:stroke;stroke:#fff;stroke-width:" + (fs * .18) + "px;font-size:" + fs + "px;font-weight:700;fill:#3E4A57";
    var w0 = lay.walk[0];
    g += "<text x='" + w0[0] + "' y='" + (w0[1] + fs * 1.15) + "' text-anchor='middle' style='" + halo + "'>登り口</text>";
    if (lay.head) g += "<text x='" + lay.head[0] + "' y='" + (lay.head[1] - fs * .35) + "' text-anchor='middle' style='" + halo + "'>上がり切り</text>";
  }
  return "<svg viewBox='" + (-M * .06) + " " + (-M * .06) + " " + (fw + M * .12) + " " + (fd + M * .12) + "' style='width:100%;height:100%;display:block' role='img' aria-label='階段の形'>" + g + "</svg>";
}

/* ---- 画面の組み立て ---- */
function ensureDom395(){
  if (document.getElementById("stBuild395")) return;
  /* 組み立て中は、浮動シート用の「閉じる」（z-index 9000）が画面の上に残らない様にする */
  var sty = document.createElement("style");
  sty.textContent = "body.stB395open #closeAllFloat{display:none!important}body.stB395open #stBuild395{z-index:2147483050!important}body.stB395open #pad{z-index:2147483150!important}body.stB395open #modal{z-index:2147483100!important}";   /* CAD-749：新しい平面図・立体の上でも見える */
  document.head.appendChild(sty);
  var ov = document.createElement("div");
  ov.id = "stBuild395";
  ov.hidden = true;
  ov.style.cssText = "position:fixed;inset:0;z-index:30;background:#F7F9FC;display:none;flex-direction:column";
  ov.innerHTML =
    "<div style='background:var(--ai);color:#fff;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px'>" +
      "<div style='font-weight:800;font-size:16px;flex:1'>階段を組み立てる</div>" +
      "<button id='stB395KH' type='button' style='min-height:40px;padding:0 12px;font-size:13.5px;font-weight:700;border-radius:9px;border:1px solid rgba(255,255,255,.55);background:transparent;color:#fff'></button>" +
      "<button id='stB395X' type='button' style='min-height:40px;padding:0 12px;font-size:13.5px;font-weight:700;border-radius:9px;border:1px solid rgba(255,255,255,.55);background:transparent;color:#fff'>やめる</button>" +
    "</div>" +
    "<div id='stB395Stat' style='padding:8px 12px 2px;font-size:13.5px;line-height:1.55;color:#1B2430'></div>" +
    "<div id='stB395Warn' style='padding:2px 12px;font-size:13.5px;font-weight:700;color:#C22'></div>" +
    "<div id='stB395Svg' style='flex:1;min-height:110px;padding:2px 10px'></div>" +
    "<div id='stB395List' style='padding:2px 12px 6px;font-size:13px;line-height:1.5;color:#3E4A57'></div>" +
    "<div id='stB395Q' style='padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #D5DBE2'></div>";
  document.body.appendChild(ov);
  document.getElementById("stB395X").onclick = function(){ closeBuilder395(); };
  document.getElementById("stB395KH").onclick = function(){
    if (!B) return;
    var o = B.o, aH = kaidaka1208();   /* CAD-1208 */
    openPad({ title: "階段の階高", sub: "段数の計算に使います（自動は天井高＋ふところ＋胴差＋床40 ＝ " + fmt(aH) + "。矩計図と同じ）", value: Math.round(o.kh || aH),
      extra: [{ label: "自動に戻す", fn: function(){ try { if (typeof closePad === "function") closePad(); } catch(e){} if (o.kh){ pushUndo(); delete o.kh; save(); drawPlan(); } if (B) render395(); } }],
      done: function(v){ if (v){ pushUndo(); if (Math.round(v) === aH) delete o.kh; else o.kh = Math.round(v); save(); drawPlan(); } if (B) render395(); } });
  };
}
function openBuilder395(o, bar, isNew){
  if (!o || o.k !== "stair") return;
  ensureDom395();
  B = { o: o, bar: bar || null, draft: isNew ? [] : cloneParts395(A306.partsOf(o)), q: "menu", pk: { kind: 3, dir: "L" } };
  render395();
  document.body.classList.add("stB395open");
  var el395 = document.getElementById("stBuild395");
  el395.hidden = false;
  el395.style.display = "flex";
}
function closeBuilder395(){
  document.body.classList.remove("stB395open");
  var el = document.getElementById("stBuild395");
  if (el){ el.hidden = true; el.style.display = "none"; }
  B = null;
}
window.__st395 = { open: openBuilder395 };

/* ---- 描き直し ---- */
function btn395(attr, val, label, on, dis){
  return "<button type='button' data-" + attr + "='" + val + "'" + (dis ? " disabled" : "") +
    " style='min-height:48px;font-size:15px;font-weight:700;border-radius:10px;border:2px solid " + (on ? "#2563B0" : "#C9D2DC") +
    ";background:" + (dis ? "#EDF1F5" : on ? "#E8F1FB" : "#fff") + ";color:" + (dis ? "#8A97A5" : "#1B2430") + "'>" + label + "</button>";
}
/* CAD-527：階段の質問の選択肢に、形が一目で分かる簡単な線画（SVG模式図）を付ける。文字はそのまま残す */
function ico395(n){
  var P = {
    st: "<path d='M6 34h9v-7h9v-7h9v-7h9'/><path d='M9 27L39 9'/><path d='M32 8l7 1-1 7'/>",
    turn: "<path d='M12 37V15q0-4 4-4h20v8H21v18z'/><path d='M12 29h9'/><path d='M12 22h9'/>",
    mt: "<rect x='15' y='4' width='18' height='14'/><path d='M15 18L33 10'/><path d='M15 25h18'/><path d='M15 31h18'/><path d='M15 37h18'/>",
    odo: "<rect x='12' y='8' width='24' height='24'/><path d='M19 27V17q0-4 4-4h7'/><path d='M26 9l4 4-4 4'/>",
    fan2: "<rect x='10' y='6' width='28' height='28'/><path d='M10 34L38 20'/>",
    fan3: "<rect x='10' y='6' width='28' height='28'/><path d='M10 34L38 13'/><path d='M10 34L38 24'/>",
    tl: "<path d='M17 30h14'/><path d='M17 24h14'/><path d='M24 36V17q0-7-7-7H7'/><path d='M11 6l-4 4 4 4'/>",
    tr: "<path d='M17 30h14'/><path d='M17 24h14'/><path d='M24 36V17q0-7 7-7h10'/><path d='M37 6l4 4-4 4'/>"
  };
  return "<svg width='40' height='30' viewBox='0 0 48 40' style='display:block;margin:0 auto 3px' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (P[n] || "") + "</svg>";
}
function render395(){
  if (!B) return;
  var o = B.o, T = T395(), tot = tot395(), R = T - tot, H = H395();
  document.getElementById("stB395KH").textContent = "階高 " + fd319(H) + (o.kh ? "" : "（自動）") + " ▸";
  /* 状態 */
  var stat = "";
  if (B.draft.length){
    stat = "下から：" + B.draft.map(function(q){ return partLbl395(q) + (q.auto395 ? "（自動）" : ""); }).join(" → ");
    stat += "<br>今 " + tot + " 段／目標 " + T + " 段（階高 " + fmt(H) + (o.kh ? "" : "・自動") + "）";
    if (complete395()) stat += "・蹴上 " + (Math.round(H / tot * 10) / 10) + "mm";
    else if (R > 0) stat += "・あと " + R + " 段で上に届きます";
  } else stat = "まだ何も決まっていません。下の質問に答えてください。";
  document.getElementById("stB395Stat").innerHTML = stat;
  /* 警告（収まらない・段数の超過。どちらも止めずに知らせるだけ） */
  var warn = "";
  if (B.draft.length){
    try {
      var dm = A306.dimsOf(B.draft), ow = o.w, od = o.d, ox4 = o.x, oy4 = o.y;
      var pk = 0, fit4 = true;
      try {
        o.w = dm[0]; o.d = dm[1];
        pk = (window.__guard298 && (window.__guard298.pokeFit || window.__guard298.poke)) ? (window.__guard298.pokeFit || window.__guard298.poke)(o) : 0;
        fit4 = pk <= 0;
        if (pk > 0 && window.__guard298 && window.__guard298.slide){ /* CAD-526：決定の時に寄せて収まる形は「収まらない」と言わない */
          try { fit4 = !!window.__guard298.slide(o); } catch(e){}
        }
      } finally { o.w = ow; o.d = od; o.x = ox4; o.y = oy4; }
      if (pk > 0 && !fit4) warn = "この形は壁に当たって収まりません（決定すると、はみ出したまま図面に表示されます）";
      else if (pk > 0) warn = "今の位置では壁に当たります（決定すると、収まる位置へずらして置きます）";
    } catch(e){}
    if (tot > T) warn = (warn ? warn + "／" : "") + "段数が目標（" + T + "段）を超えています";
  }
  document.getElementById("stB395Warn").textContent = warn;
  /* 絵と並びの一覧 */
  document.getElementById("stB395Svg").innerHTML = svgOf395(B.draft);
  document.getElementById("stB395List").innerHTML = B.draft.length
    ? B.draft.map(function(q, i){ return (i + 1) + ". " + partLbl395(q) + (q.auto395 ? "（自動）" : ""); }).join("　")
    : "";
  renderQ395(T, tot, R);
}
function renderQ395(T, tot, R){
  var q = document.getElementById("stB395Q"), h = "";
  var grid2 = "display:grid;grid-template-columns:1fr 1fr;gap:8px";
  var lbl = "font-size:14.5px;font-weight:700;margin:0 2px 8px;color:#1B2430";
  if (complete395()){
    h += "<div style='" + lbl + "'>形ができました。合っていますか。「決定」で図面に反映します。</div>";
  } else if (tot > T){
    h += "<div style='" + lbl + "'>段数が目標を超えました。「1つ戻す」で減らしてください。</div>";
  } else if (B.q === "s"){
    h += "<div style='" + lbl + "'>まっすぐ何段上がりますか</div><div style='display:flex;flex-wrap:wrap;gap:6px'>";
    var mx = Math.min(R, 12);
    for (var n = 1; n <= mx; n++) h += "<button type='button' data-n395='" + n + "' style='min-width:52px;min-height:46px;font-size:15px;font-weight:700;border-radius:9px;border:2px solid #C9D2DC;background:#fff;color:#1B2430'>" + n + "段</button>";
    if (R > 12) h += "<button type='button' data-n395='" + R + "' style='min-height:46px;padding:0 12px;font-size:14.5px;font-weight:700;border-radius:9px;border:2px solid #C9D2DC;background:#fff;color:#1B2430'>残り全部（" + R + "段）</button>";
    h += "</div><div style='margin-top:8px'>" + btn395("q395", "menu", "もどる", false) + "</div>";
  } else if (B.q === "m" || B.q === "mt"){
    var top = B.q === "mt", mid = R - B.pk.kind;
    h += "<div style='" + lbl + "'>" + (top ? "上で回ります。何段で回りますか" : "何段で回りますか") + "</div>";
    h += "<div style='display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px'>" + [1, 2, 3].map(function(k){ return btn395("k395", k, k === 1 ? ico395("odo") + "踊り場" : ico395("fan" + k) + k + "段", B.pk.kind === k); }).join("") + "</div>";
    h += "<div style='font-size:12px;color:#5B6B7A;margin:10px 2px 4px'>向き（上がる人から見た向き）</div>";
    h += "<div style='" + grid2 + "'>" + btn395("d395", "L", ico395("tl") + "左廻り", B.pk.dir === "L") + btn395("d395", "R", ico395("tr") + "右廻り", B.pk.dir === "R") + "</div>";
    if (top) h += "<div style='font-size:13px;color:#3E4A57;margin:10px 2px 0'>" + (mid > 0 ? "間は自動でまっすぐ（" + mid + "段）になります" : mid === 0 ? "間はありません（今の段数のまま上で回ります）" : "残りの段数が足りません（「1つ戻す」で減らしてください）") + "</div>";
    h += "<div style='" + grid2 + ";margin-top:10px'>" + btn395("q395", "menu", "もどる", false) + btn395("q395", top ? "mtok" : "mok", top ? "上で回って終わる" : "この内容で回る", true, top && mid < 0) + "</div>";
  } else {
    h += "<div style='" + lbl + "'>" + (B.draft.length ? "次はどう上がりますか（あと " + R + " 段で上に届きます）" : "最初はどう上がりますか") + "</div>";
    h += "<div style='" + grid2 + "'>" + btn395("q395", "s", ico395("st") + "まっすぐ上がる", false) + btn395("q395", "m", ico395("turn") + (B.draft.length ? "回る" : "最初から回る"), false);
    if (B.draft.length) h += btn395("q395", "mt", ico395("mt") + "上で回って終わる", false) + btn395("q395", "fin", ico395("st") + "まっすぐで終わる（残りは自動）", false);
    h += "</div>";
  }
  /* 下段：戻す・最初から・決定 */
  h += "<div style='display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:8px;margin-top:12px'>" +
    btn395("f395", "back1", "1つ戻す", false, !B.draft.length) +
    btn395("f395", "clear", "最初から", false, !B.draft.length) +
    "<button type='button' data-f395='done'" + (complete395() ? "" : " disabled") + " style='min-height:48px;font-size:15.5px;font-weight:800;border-radius:10px;border:2px solid " + (complete395() ? "#2563B0" : "#C9D2DC") + ";background:" + (complete395() ? "#2563B0" : "#EDF1F5") + ";color:" + (complete395() ? "#fff" : "#8A97A5") + "'>決定</button></div>";
  q.innerHTML = h;
  q.querySelectorAll("[data-q395]").forEach(function(b){ b.onclick = function(){ actQ395(b.dataset.q395); }; });
  q.querySelectorAll("[data-n395]").forEach(function(b){ b.onclick = function(){ if (!B) return; B.draft.push({t: "s", n: +b.dataset.n395}); B.q = "menu"; render395(); }; });
  q.querySelectorAll("[data-k395]").forEach(function(b){ b.onclick = function(){ if (!B) return; B.pk.kind = +b.dataset.k395; render395(); }; });
  q.querySelectorAll("[data-d395]").forEach(function(b){ b.onclick = function(){ if (!B) return; B.pk.dir = b.dataset.d395; render395(); }; });
  q.querySelectorAll("[data-f395]").forEach(function(b){ b.onclick = function(){ actF395(b.dataset.f395); }; });
}
function actQ395(v){
  if (!B) return;
  if (v === "s" || v === "m" || v === "mt"){ B.q = v; if (v !== "s"){ B.pk = { kind: 3, dir: "L" }; } render395(); return; }
  if (v === "menu"){ B.q = "menu"; render395(); return; }
  if (v === "mok"){ B.draft.push({t: "m", kind: B.pk.kind, dir: B.pk.dir}); B.q = "menu"; render395(); return; }
  if (v === "mtok"){
    var R = T395() - tot395(), mid = R - B.pk.kind;
    if (mid < 0) return;
    if (mid > 0) B.draft.push({t: "s", n: mid, auto395: true});
    B.draft.push({t: "m", kind: B.pk.kind, dir: B.pk.dir});
    B.q = "menu"; render395(); return;
  }
  if (v === "fin"){
    var R2 = T395() - tot395();
    if (R2 > 0) B.draft.push({t: "s", n: R2, auto395: true});
    B.q = "menu"; render395(); return;
  }
}
function actF395(v){
  if (!B) return;
  if (v === "back1"){
    if (!B.draft.length) return;
    var last = B.draft.pop();
    if (last.t === "m" && B.draft.length && B.draft[B.draft.length - 1].auto395) B.draft.pop();
    B.q = "menu"; render395(); return;
  }
  if (v === "clear"){ B.draft = []; B.q = "menu"; render395(); return; }
  if (v === "done"){ if (complete395()) applyBuild395(); return; }
}

/* ---- 決定：並びを階段へ反映する。CAD-526：大きさが変わったら配置・移動と同じ
   物差し（slideIn298）で収まる位置へ寄せる。本当に収まらない時だけ、取り消さず警告を出す ---- */
function applyBuild395(){
  var o = B.o;
  var parts = B.draft.map(function(q){ return q.t === "m" ? {t: "m", kind: q.kind, dir: q.dir} : {t: "s", n: q.n}; });
  var ms = parts.filter(function(q){ return q.t === "m"; });
  var sf = A306.sfOfParts(parts);
  pushUndo();
  o.parts = parts;
  o.sf = sf;
  o.tn = ms.length ? ms[0].kind : 3;
  o.t2 = ms[1] ? ms[1].kind : (o.t2 || 3);
  o.st = sf === "s" ? "s" : sf === "k" ? (o.tn === 1 ? "L" : o.tn === 2 ? "N" : "M") : "M";
  var dm = A306.dimsOf(parts); o.w = dm[0]; o.d = dm[1];
  moveTenken(o, 0, 0);
  var pk = 0, moved4 = false;
  try {
    var G4 = window.__guard298;
    if (G4 && G4.poke){
      pk = (G4.pokeFit || G4.poke)(o);
      if (pk > 0 && G4.slide){ /* CAD-526：中心を固定したまま伸びて壁を横切る形は、収まる位置へ寄せて置く */
        var bx4 = o.x, by4 = o.y;
        if (G4.slide(o)){ moved4 = (o.x !== bx4 || o.y !== by4); pk = G4.poke(o); }
      }
    }
  } catch(e){}
  if (B.bar) B.bar.dataset.k = "";
  save(); drawPlan();
  closeBuilder395();
  toast(pk > 0 ? "収まりません：壁に当たっています（形はそのまま表示しています）" : (moved4 ? "階段を作りました（壁に当たらない位置へずらしました）" : "階段を作りました"));
}

/* ---- 入口1：選択バーの「階段の形」ボタンを組み立て画面へ付け替える ---- */
if (typeof drawSelBarK === "function" && !drawSelBarK.__st395){
  var origBar395 = drawSelBarK;
  var wrappedBar395 = function(bar){
    var r = origBar395.apply(this, arguments);
    try {
      if (typeof sel !== "undefined" && sel && sel.t === "k" && typeof S !== "undefined" && S && S.tenken){
        var o = S.tenken[sel.i];
        if (o && o.k === "stair"){
          var ks = document.getElementById("sbKS");
          if (ks){
            ks.onclick = function(){ openBuilder395(o, bar || document.getElementById("selBar"), false); };
            if (!A306.sfOfParts(A306.partsOf(o))) ks.textContent = "組み立て ▸";
          }
        }
      }
    } catch(e){}
    return r;
  };
  wrappedBar395.__st395 = true;
  drawSelBarK = wrappedBar395;
}
/* ---- 入口2：新しく階段を置いたら組み立て画面を開く（チュートリアル中は開かない） ---- */
if (typeof addTenken === "function" && !addTenken.__st395){
  var origAdd395 = addTenken;
  var wrappedAdd395 = function(k){
    var n0 = (typeof S !== "undefined" && S && S.tenken) ? S.tenken.length : 0;
    var r = origAdd395.apply(this, arguments);
    try {
      if (k === "stair" && !(typeof HB !== "undefined" && HB && HB.__nbtut)){
        var arr = (typeof S !== "undefined" && S && S.tenken) || [];
        if (arr.length > n0){
          var o = arr[arr.length - 1];
          if (o && o.k === "stair") setTimeout(function(){ openBuilder395(o, null, true); }, 350);
        }
      }
    } catch(e){}
    return r;
  };
  wrappedAdd395.__st395 = true;
  addTenken = wrappedAdd395;
}
})();
