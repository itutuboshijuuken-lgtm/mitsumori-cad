
/* ================= CAD-219：③室内図の土台 =================
   本人の決定（2026-11-12/13）に基づく3点。新しい物の追加は次版 CAD-220 で行うため、
   ここでは「器」だけを作り、既存の項目・見積・保存キー・データ構造は一切変えない。
   1. 室内図に小さい平面図を常に出す：平面図の壁の辺をタップすると、その壁の面が選ばれ、
      面のカード（従来の壁の一覧＝#elevBox）にも印が付き、自動でスクロールして出る。
      選ばれている辺は、その辺だけが点滅する（画面全体は光らせない）。
      平面図の部屋の部分をタップすると、その部屋に切り替わる。
   2. 立体図と室内図の混ざりの整理：室内図（room表示）の間は表示タブ #pvSeg を出さない
      （上の CSS）。立体図・完成の平面図は⑤完成図の画面（手順バーの「完成図」）だけに寄せる。
   3. パレットの派生を場所ベースに組み替える器：#fxMenu の上に枝バーを置く。
      枝は「この部屋でよく使う（部屋の場所から決まる）／電気／設備／全部」。
      枝を選ぶと、その枝の物だけが #fxMenu に出る（全部の項目は「全部」で従来通り全部出る）。
      電気と設備は別々の枝。分電盤は電気の枝に「準備中」の場所を用意した（本体は CAD-220）。
      新しい物は、この下の PLACE219／BR219 の表に足すだけで枝に入る。 */
(function(){
  "use strict";
  var $219 = function(id){ return document.getElementById(id); };
  /* ---------- 枝の定義（場所ベース。CAD-220 で物を足す時はここへ） ---------- */
  var PLACE219 = [
    {kind: "water", label: "水まわり", test: /トイレ|便所|洗面|脱衣|浴室|風呂|サニタリー/, members: ["paper", "towel", "mirror", "rail", "under", "tile", "sconce", "hanger"]},
    {kind: "storage", label: "収納", test: /収納|クローゼット|納戸|押入|物入|ウォークイン/, members: ["shelf", "pipe", "cshelf", "counter", "under", "rail"]},
    {kind: "hall", label: "玄関・廊下", test: /玄関|廊下|ホール|土間/, members: ["coat", "hanger", "rail", "niche", "kuri", "tile", "sconce", "outlet", "accent"]},
    {kind: "kitchen", label: "キッチン・ダイニング", test: /キッチン|台所|ダイニング/, members: ["counter", "cshelf", "tile", "under", "outlet", "switch", "niche", "kuri", "board"]},
    {kind: "living", label: "居室", test: /./, members: ["tvwall", "picrail", "roll", "blind", "duct", "tv", "lan", "sensor", "dimmer", "eco", "rod", "curtbox", "accent", "board", "tile", "shikkui", "waist", "sconce", "indirect", "outlet", "switch", "niche", "kuri", "counter", "cshelf", "under"]}
  ];
  var BR219 = {
    elec: {label: "電気", members: ["outlet", "switch", "alarm", "sconce", "indirect", "tv", "lan", "usb", "sensor", "dimmer", "doorphone", "panel", "duct", "spot", "pendant"], slots: ["分電盤"]},
    setsubi: {label: "設備", members: ["hanger", "paper", "towel", "mirror"], slots: []}
  };
  var state = {selFi: -1, selCid: null, brMode: "place", brCid: null};
  window.__mini219 = state;   /* 検証用に状態を出す（HB 内部専用の口と同じ扱い） */

  function faces219(){
    try { if (typeof elevFaces !== "undefined" && elevFaces && elevFaces.length) return elevFaces; } catch(e){}
    try { return roomFaces(); } catch(e){ return []; }
  }
  function curRoom219(){ try { return selRoom(); } catch(e){ return null; } }
  function isRoomView219(){
    var st6 = $219("st6"); if (!st6) return false;
    if (st6.classList.contains("pvOn")) return false;
    try { if (HB.__v162 && HB.__v162.view) return HB.__v162.view() === "room"; } catch(e){}
    return st6.getAttribute("data-v162") === "room";
  }

  /* ---------- 1. 小さい平面図 ---------- */
  function renderMini219(){
    var svg = $219("miniSvg219"); if (!svg) return;
    var sr = curRoom219();
    var R = null; try { R = roomsCalc(); } catch(e){}
    if (!sr || !R || !R.rooms || !R.rooms.length){ svg.innerHTML = ""; return; }
    if (state.selCid !== sr.cid){ state.selFi = -1; state.selCid = sr.cid; }
    var b = bbox(), pad = 420, W = b.w + pad * 2, H = b.h + pad * 2;
    var X = function(x){ return x - b.x0 + pad; }, Y = function(y){ return y - b.y0 + pad; };
    var h = "";
    /* CAD-502：間仕切りの端の判定用に空けたマス（線の無い所）が白く欠けて見えていたので、隣の部屋の色で埋める（表示だけ） */
    try {
      var pp502 = pts(), gap502 = {};
      for (var j502 = 0; j502 < R.NY; j502++) for (var i502 = 0; i502 < R.NX; i502++){
        var k502 = j502 * R.NX + i502; if (R.comp[k502] >= 0) continue;
        var cx502 = R.b.x0 + (i502 + 0.5) * R.st, cy502 = R.b.y0 + (j502 + 0.5) * R.st;
        if (!inside([cx502, cy502], pp502)) continue;
        var nb502 = [];
        for (var rr502 = 1; rr502 <= 4 && !nb502.length; rr502++) [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var a = i502 + d[0] * rr502, c = j502 + d[1] * rr502; var v = (a < 0 || c < 0 || a >= R.NX || c >= R.NY) ? -1 : R.comp[c * R.NX + a]; if (v >= 0) nb502.push(v); });
        if (!nb502.length) continue;
        var c502 = nb502.indexOf(sr.cid) >= 0 && nb502.every(function(v){ return v === sr.cid; }) ? sr.cid : nb502[0];
        h += "<rect x=\"" + (X(R.b.x0 + i502 * R.st) - 1) + "\" y=\"" + (Y(R.b.y0 + j502 * R.st) - 1) + "\" width=\"" + (R.st + 2) + "\" height=\"" + (R.st + 2) + "\" fill=\"" + (c502 === sr.cid ? "#FFE7C7" : "#EDF2F8") + "\"/>";
      }
    } catch(e502){}
    R.rooms.forEach(function(r){
      var on = r.cid === sr.cid;
      h += "<g class=\"mfRoom\" data-mroom=\"" + r.cid + "\">";
      r.cells.forEach(function(k){
        var ix = k % R.NX, iy = Math.floor(k / R.NX);
        h += "<rect x=\"" + X(R.b.x0 + ix * R.st) + "\" y=\"" + Y(R.b.y0 + iy * R.st) + "\" width=\"" + R.st + "\" height=\"" + R.st + "\" fill=\"" + (on ? "#FFE7C7" : "#EDF2F8") + "\"/>";
      });
      h += "</g>";
    });
    (S.parts2D || []).forEach(function(q){
      try { if (pState(q) === "remove") return; } catch(e){}
      h += "<line x1=\"" + X(q.x1) + "\" y1=\"" + Y(q.y1) + "\" x2=\"" + X(q.x2) + "\" y2=\"" + Y(q.y2) + "\" stroke=\"#5B6673\" stroke-width=\"42\"/>";
    });
    var pp = pts();
    h += "<polygon points=\"" + pp.map(function(q){ return X(q[0]) + "," + Y(q[1]); }).join(" ") + "\" fill=\"none\" stroke=\"#1F2833\" stroke-width=\"60\"/>";
    R.rooms.forEach(function(r){
      var on = r.cid === sr.cid, lb = roomLbl(r) || "";
      /* CAD-502：名前は部屋の真ん中（真ん中が部屋の外の時は今まで通りの点）。部屋の幅に収まる大きさにして、壁にかからない */
      var lx = r.p[0], ly = r.p[1];
      try {
        var xs = r.cells.map(function(k){ return k % R.NX; }), ys = r.cells.map(function(k){ return Math.floor(k / R.NX); });
        var mi = Math.round((Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2), mj = Math.round((Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2);
        if (R.comp[mj * R.NX + mi] === r.cid){ lx = R.b.x0 + (mi + 0.5) * R.st; ly = R.b.y0 + (mj + 0.5) * R.st; }
      } catch(e){}
      var ci = Math.floor((lx - R.b.x0) / R.st), cj = Math.floor((ly - R.b.y0) / R.st), a0 = ci, a1 = ci, b0 = cj, b1 = cj;
      while (a0 > 0 && R.comp[cj * R.NX + a0 - 1] === r.cid) a0--;
      while (a1 < R.NX - 1 && R.comp[cj * R.NX + a1 + 1] === r.cid) a1++;
      while (b0 > 0 && R.comp[(b0 - 1) * R.NX + ci] === r.cid) b0--;
      while (b1 < R.NY - 1 && R.comp[(b1 + 1) * R.NX + ci] === r.cid) b1++;
      var wmm = (a1 - a0 + 1) * R.st, hmm = (b1 - b0 + 1) * R.st, n = Math.max(1, [...lb].length);
      var fs = Math.max(120, Math.min(300, wmm * 0.85 / n, hmm * 0.6));
      lx = R.b.x0 + (a0 + a1 + 1) / 2 * R.st;
      /* CAD-503：狭くて横に入らない部屋（トイレなど）は縦書き（本人の決定） */
      var fsV = Math.min(300, wmm * 0.8, hmm * 0.85 / n);
      if (wmm * 0.85 / n < 220 && fsV > fs * 1.2){
        ly = R.b.y0 + (b0 + b1 + 1) / 2 * R.st;
        h += "<text x=\"" + X(lx) + "\" y=\"" + Y(ly) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" writing-mode=\"tb\" pointer-events=\"none\" style=\"writing-mode:vertical-rl;text-orientation:upright;font-size:" + Math.round(fsV) + "px;font-weight:900;fill:" + (on ? "#C2571A" : "#5B7BA6") + "\">" + esc(lb) + "</text>";
      } else
      h += "<text x=\"" + X(lx) + "\" y=\"" + (Y(ly) + fs * 0.35) + "\" text-anchor=\"middle\" pointer-events=\"none\" style=\"font-size:" + Math.round(fs) + "px;font-weight:900;fill:" + (on ? "#C2571A" : "#5B7BA6") + "\">" + esc(lb) + "</text>";
    });
    var F = faces219();
    /* CAD-502：L字などの部屋では、面（上下左右の4面）が部屋の外接の四角で出るため、青い線が隣の部屋や家の外にはみ出していた。
       線は、その面が本当にこの部屋に接している区間だけに描く（タップできる所も同じ区間）。面のカードと見積は変えない */
    var onRoom502 = function(x, y){ var i = Math.floor((x - R.b.x0) / R.st), j = Math.floor((y - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === sr.cid; };
    F.forEach(function(f, fi){
      var selF = fi === state.selFi, step = R.st / 2, n0 = -f.n[0], n1 = -f.n[1], runs = [], cur = null;
      for (var t = 0; t <= f.len + 0.1; t += step){
        var px = f.o[0] + f.r[0] * Math.min(t, f.len), py = f.o[1] + f.r[1] * Math.min(t, f.len), hit = false;
        for (var d = 40; d <= 320 && !hit; d += 40) hit = onRoom502(px + n0 * d, py + n1 * d);
        if (hit){ if (!cur) cur = [t, t]; cur[1] = Math.min(t, f.len); } else if (cur){ runs.push(cur); cur = null; }
      }
      if (cur) runs.push(cur);
      runs.forEach(function(rn){
        if (rn[1] - rn[0] < R.st) return;
        var t0 = Math.max(0, rn[0] - step), t1 = Math.min(f.len, rn[1] + step);
        var ax = X(f.o[0] + f.r[0] * t0), ay = Y(f.o[1] + f.r[1] * t0), bx = X(f.o[0] + f.r[0] * t1), by = Y(f.o[1] + f.r[1] * t1);
        h += "<line" + (state.selFi < 0 ? " class=\"mfLn503\"" : "") + " x1=\"" + ax + "\" y1=\"" + ay + "\" x2=\"" + bx + "\" y2=\"" + by + "\" stroke=\"" + (selF ? "#FF00C8" : "#2563B0") + "\" stroke-width=\"" + (selF ? 130 : 95) + "\" stroke-linecap=\"round\" opacity=\"" + (selF || state.selFi < 0 ? ".9" : ".35") + "\" pointer-events=\"none\"/>";
        if(selF){
          const mx=(ax+bx)/2,my=(ay+by)/2,sz=Math.min(270,Math.hypot(bx-ax,by-ay)*0.26);
          const vx=f.n[0]*sz,vy=f.n[1]*sz;
          h+=`<path pointer-events="none" d="M ${mx-vx*2} ${my-vy*2} L ${mx} ${my} m ${-vx*.5+vy*.35} ${-vy*.5-vx*.35} L ${mx} ${my} l ${-vx*.5-vy*.35} ${-vy*.5+vx*.35}" stroke="#2563B0" stroke-width="42" fill="none"/>`;
        }
        h += "<line class=\"mfHit\" data-mfi=\"" + fi + "\" x1=\"" + ax + "\" y1=\"" + ay + "\" x2=\"" + bx + "\" y2=\"" + by + "\" stroke=\"rgba(0,0,0,0)\" stroke-width=\"520\" stroke-linecap=\"round\"/>";
      });
    });
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = h;
  }
  function markCard219(scroll){
    var box = $219("elevBox"); if (!box) return;
    var cards = box.querySelectorAll(".card");
    for (var i = 0; i < cards.length; i++) cards[i].classList.toggle("mfCard219", i === state.selFi);
    /* CAD-503：選んだ面のカードだけを平面図のすぐ下に出す（ほかの面のカードは隠す。同じ線をもう一度押すと全部に戻る） */
    box.classList.toggle("mf503sel", state.selFi >= 0 && !!cards[state.selFi]);
    try { var cap = document.querySelector("#miniPlan219 .mpCap"); if (cap) cap.textContent = state.selFi >= 0 ? "選択中の壁を正面から表示中。別の壁をタップして切り替え" : "壁をタップすると、その壁を編集できます。部屋をタップすると部屋が切り替わります"; } catch(e){}
    try { var mpl = $219("miniPlan219"); if (mpl) mpl.classList.toggle("mf503sm", state.selFi >= 0); } catch(e){}
    if (scroll && state.selFi >= 0 && cards[state.selFi]){ try { var mp503 = $219("miniPlan219"); (mp503 || cards[state.selFi]).scrollIntoView({block: "start", behavior: "smooth"}); } catch(e){} }   /* CAD-503：図面を小さくして、図面と選んだ壁のカードが一緒に見えるようにする */
  }
  function selectFace219(fi){
    if (fxPending){fxPending=null;fxPendSz=null;fxUI();}
    state.selFi = (fi === state.selFi) ? -1 : fi;   /* CAD-503：同じ線をもう一度押すと選ぶのをやめる */
    renderMini219();
    markCard219(true);
  }
  document.addEventListener("click", function(e){
    var t = e.target; if (!t || !t.closest) return;
    var svg = $219("miniSvg219"); if (!svg || !svg.contains(t)) return;
    var hit = t.closest("[data-mfi]");
    if (hit){ selectFace219(+hit.getAttribute("data-mfi")); return; }
    var rm = t.closest("[data-mroom]");
    if (rm){
      try {
        var R = roomsCalc(), room = R && R.byCid ? R.byCid[+rm.getAttribute("data-mroom")] : null, sr = curRoom219();
        if (room && (!sr || sr.cid !== room.cid)){ S.roomPt = room.p; save(); drawRoom(); }
      } catch(err){}
    }
  }, true);

  /* ---------- 3. 場所ベースの枝（器） ---------- */
  function roomKind219(){
    var sr = curRoom219(); if (!sr) return null;
    var nm = ""; try { nm = roomLbl(sr) || ""; } catch(e){}
    for (var i = 0; i < PLACE219.length; i++){ if (PLACE219[i].test.test(nm)) return PLACE219[i]; }
    return PLACE219[PLACE219.length - 1];
  }
  function effBranch219(){
    if (state.brMode === "elec") return {key: "elec", label: "電気", members: BR219.elec.members};
    if (state.brMode === "setsubi") return {key: "setsubi", label: "設備", members: BR219.setsubi.members};
    if (state.brMode === "all") return {key: "all", label: "全部", members: null};
    var k = roomKind219();
    if (!k) return {key: "all", label: "全部", members: null};
    return {key: "place:" + k.kind, label: k.label, members: k.members};
  }
  function renderBranch219(){
    var bar = $219("fxBranch219"); if (!bar) return;
    var eff = effBranch219();
    var btn = function(mode, label){ return "<button type=\"button\" data-br219=\"" + mode + "\" aria-pressed=\"" + String(state.brMode === mode) + "\">" + label + "</button>"; };
    var h = "<div class=\"fbRow\">" + btn("place", "よく使う") + btn("elec", "電気") + btn("setsubi", "設備") + btn("all", "全部");
    if (eff.key === "elec") BR219.elec.slots.forEach(function(s){ h += "<button type=\"button\" data-slot220=\"panel\">" + s + "</button>"; });   /* CAD-220：分電盤の場所を本物にした（押すと分電盤を構える） */
    h += "</div>";
    h += "<p class=\"fbCap\">" + (eff.key === "all" ? "全部の項目を出しています。"
      : eff.key === "elec" ? "電気器具を選んでください。"
      : eff.key === "setsubi" ? "設備器具を選んでください。"
      : "「" + eff.label + "」でよく使う器具を表示しています。") + "</p>";
    bar.innerHTML = h;
    bar.querySelectorAll("[data-br219]").forEach(function(bd){
      bd.onclick = function(){ state.brMode = bd.getAttribute("data-br219"); renderBranch219(); applyBranch219(); };
    });
    bar.querySelectorAll("[data-slot220]").forEach(function(bd){
      bd.onclick = function(){ var mb = document.querySelector("#fxMenu [data-fk=\"" + bd.getAttribute("data-slot220") + "\"]"); if (mb) mb.click(); };
    });
  }
  function applyBranch219(){
    var menu = $219("fxMenu"); if (!menu) return;
    var roomView = isRoomView219(), eff = effBranch219();
    var pend = null; try { pend = fxPending; } catch(e){}
    menu.querySelectorAll("[data-fk]").forEach(function(bd){
      if (!roomView || !eff.members){ bd.style.display = ""; return; }
      var k = bd.getAttribute("data-fk");
      bd.style.display = (eff.members.indexOf(k) >= 0 || pend === k) ? "" : "none";
    });
  }

  /* ---------- 同期（既存の sync162 と同じ作法：定期チェックで描き直しに追随） ---------- */
  var lastSig219 = "";
  function sync219(){
    var sr = curRoom219();
    if (sr && state.brCid !== sr.cid){ state.brCid = sr.cid; state.brMode = "place"; state.selFi = -1; state.selCid = sr.cid; }
    var F = []; try { F = faces219(); } catch(e){}
    var sig = [typeof step !== "undefined" ? String(step) : "", isRoomView219() ? "room" : "other",
      sr ? sr.cid : "-", F.length, state.selFi, state.brMode, sr ? roomLbl(sr) : ""].join("|");
    if (sig === lastSig219) return;
    lastSig219 = sig;
    if (isRoomView219()){ renderMini219(); renderBranch219(); }
    applyBranch219();
    markCard219(false);
  }
  function init219(){
    var rb = $219("roomBar");
    if (rb && !$219("miniPlan219")){
      var mp = document.createElement("div"); mp.id = "miniPlan219";
      mp.innerHTML = "<p class=\"mpCap\">平面図：壁の辺をタップすると、その面のカードが出ます</p><svg id=\"miniSvg219\" viewBox=\"0 0 360 300\" aria-label=\"小さい平面図\"></svg>";
      rb.parentNode.insertBefore(mp, rb.nextSibling);
    }
    var menu = $219("fxMenu");
    if (menu && !$219("fxBranch219")){
      var bb = document.createElement("div"); bb.id = "fxBranch219";
      menu.parentNode.insertBefore(bb, menu);
    }
    try {
      var mo = new MutationObserver(function(){ applyBranch219(); });
      if (menu) mo.observe(menu, {childList: true});
    } catch(e){}
    setInterval(sync219, 400);
    sync219();
  }
  init219();
  HB.__cad219 = {state: state, selectFace: selectFace219, branch: effBranch219, sync: sync219};
})();
