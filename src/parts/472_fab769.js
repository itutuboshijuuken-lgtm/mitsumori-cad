
/* CAD-769（Fable）：構造の見直し ②柱と梁。骨組みの正本 KOZO（壁 → 柱 → 梁）。2階床伏図・見積の胴差と床梁・1階に足す柱・点検はここから。 */
/* KOZO（Fable）：骨組みの正本。壁 → 柱（上下をそろえる）→ 梁（2階の壁・柱の下に必ず）の順に決める。
   入力は framePos（階ごとの壁と柱）と roof()。保存する物は無い。数は全部ここから図面・見積・点検へ出す。 */
(function(){
  if (window.KOZO) return;
  var TOL = 40, DEFL = 300, BW = 105, STD = [105, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450], PIT = 910, JMAX = 3640;
  /* 梁の材料：基準強度は平12建告1452号（無等級材・機械等級区分）と平13国交告1024号（集成材）。ヤング係数は等級の呼び値（無等級は木質構造設計規準の値）。 */
  var MATS = {
    "__u":        {nm: "米松（無等級）",   sp: "米松",   E: 10000, Fb: 28.2, Fs: 2.4},
    "beiE110":    {nm: "米松 E110",        sp: "米松",   E: 11000, Fb: 30.6, Fs: 2.4},
    "glu":        {nm: "集成材 E105-F300", sp: "集成材", E: 10500, Fb: 30.0, Fs: 3.0},
    "hinoki":     {nm: "ヒノキ（無等級）", sp: "ヒノキ", E: 9000,  Fb: 26.7, Fs: 2.1},
    "hinokiE90":  {nm: "ヒノキ E90",       sp: "ヒノキ", E: 9000,  Fb: 30.6, Fs: 2.1},
    "hinokiE110": {nm: "ヒノキ E110",      sp: "ヒノキ", E: 11000, Fb: 38.4, Fs: 2.1},
    "sugi":       {nm: "杉（無等級）",     sp: "スギ",   E: 7000,  Fb: 22.2, Fs: 1.8},
    "sugiE70":    {nm: "杉 E70",           sp: "スギ",   E: 7000,  Fb: 29.4, Fs: 1.8},
    "sugiE90":    {nm: "杉 E90",           sp: "スギ",   E: 9000,  Fb: 34.8, Fs: 1.8}
  };
  MATS.tsuga = {nm: "米ツガ（無等級）", sp: "米ツガ", E: 8000, Fb: 25.2, Fs: 2.1};
  MATS.ww = {nm: "ホワイトウッド（無等級）", sp: "ホワイトウッド", E: 7000, Fb: 22.2, Fs: 1.8};
  MATS.rw = {nm: "レッドウッド（無等級）", sp: "レッドウッド", E: 8000, Fb: 28.2, Fs: 2.4};
  var SPM = {"米松": "__u", "ヒノキ": "hinoki", "スギ": "sugi", "米ツガ": "tsuga", "ホワイトウッド": "ww", "レッドウッド": "rw", "集成材": "glu", "その他": "sugi"};
  /* 機械等級区分（JAS）の曲げの基準強度 Fb（平12建告1452号 第二号）。ヤング係数は等級の呼び値 */
  var GRADE = {"米松": {E90: 21.0, E110: 30.6, E130: 39.6}, "ヒノキ": {E70: 22.2, E90: 30.6, E110: 38.4, E130: 46.8}, "スギ": {E50: 24.0, E70: 29.4, E90: 34.8, E110: 40.8}};
  /* 部材ごとの材料。key＝"keta"（胴差）か "yukabari"（2階の床梁）。樹種は見積の設定（S.sp）と同じ物を使う＝選んだ材料で梁の大きさが変わる */
  function mat(key){
    try { if (S.hariMat === "glu") return MATS.glu; var sp = (S.sp && S.sp[key || "yukabari"]) || "米松", base = MATS[SPM[sp] || "sugi"], g = S.hariGrade, fb = g && GRADE[sp] && GRADE[sp][g];
      return fb ? {nm: sp + " " + g, sp: sp, E: +g.slice(1) * 100, Fb: fb, Fs: base.Fs} : base; } catch(e){ return MATS.__u; }
  }
  /* 荷重（kN/㎡）。床：床0.6＋1階の天井0.2＋間仕切りの見込み0.3＋積載（小梁の曲げ1.8／大梁・たわみ1.3）。アプリの今までの決まり（FLOORQ406＝2.4）と同じ。 */
  function loads(){
    var rq = 1.5; try { rq = roofQ410(); } catch(e){}
    var g = (typeof S !== "undefined" && S.gaiheki) || "siding";
    return {fJ: 2.9, fG: 2.4, roof: rq, wExt: g === "nuri" ? 1.2 : g === "metal" ? 0.7 : 0.9, wPart: 0.4, self: 0.15};
  }
  var r1 = function(v){ return Math.round(v * 10) / 10; };
  /* ---------- 階のデータ（壁・柱・外形） ----------
     アプリは、見積や図面の途中で、別の階を S に読み込んだり（flLoad）、2階の間仕切りを1階に足したり（合算）する。
     その最中に呼ばれても「本当の1階・2階」を取れるように、読み込みの出入りを見張って、元の階の控えを持っておく。 */
  var T = {temp: false, live: null, merged: false, pre: null}, RAWING = 0, LIVE = (typeof WeakSet === "function") ? new WeakSet() : null;
  var PFON = null;   /* 階ごとの見積（部分2階）の途中で、基礎の計算の間だけ入れる「本当の1階・2階」 */
  var SWK = [];      /* CAD-897：KOZO が withSnap で S を別の階に差し替えている間の、元の中身（外側から順）。差し替えの中から呼ばれても「見ている階」を取り違えないため */
  function pure(fl){
    var P = window.__pure765; if (P) return fl === 2 ? P.b : P.a;
    if (PFON) return fl === 2 ? PFON.b : PFON.a;
    var idx = fl === 2 ? 1 : 0, multi = Array.isArray(S.fl) && S.fl.length > 1, W = window.__wf769;
    if (!multi || idx === (S.fi || 0)) return W ? W.keep : (T.temp ? T.live : (T.merged ? T.pre : (SWK.length ? SWK[0] : null)));
    return (S.fl[idx] && S.fl[idx].snap) || null;
  }
  function withSnap(sn, fn){
    if (!sn) return fn();
    var keep = {}; FLOOR_KEYS.forEach(function(k){ keep[k] = S[k]; }); FLOOR_KEYS.forEach(function(k){ if (sn[k] !== undefined) S[k] = sn[k]; else delete S[k]; }); if (!S.sashes) S.sashes = [];
    SWK.push(keep);
    try { solve(); return fn(); } finally { SWK.pop(); FLOOR_KEYS.forEach(function(k){ if (keep[k] !== undefined) S[k] = keep[k]; else delete S[k]; }); try { solve(); } catch(e){} }
  }
  /* CAD-1218（翔伍 12/24「斜めの家の構造計算」「ぜんぶやって」の最後：斜めの間仕切り）：斜めの間仕切りは、構造を持たせない壁として計算する。
     ・重さを受けない：梁・屋根を受けない／下に基礎の立ち上がり・土台を通さない／耐力壁に数えない（wallSegs406core）
     ・柱：斜めの間仕切りだけに乗っている柱（縦横の壁・外壁には乗っていない柱）は dgp の印＝梁の支えに数えない。床（剛床の合板）の上に立つ
     前は、斜めの間仕切りが1本あるだけで、基礎・小屋の新しい計算を止めて「あてになりません」と知らせていた */
  function dgp1218(runs, x, y){ var on = false, other = false; (runs || []).forEach(function(r){ if (r.op) return; var L = Math.hypot(r.bx - r.ax, r.by - r.ay); if (!(L > 1)) return;
      var ux = (r.bx - r.ax) / L, uy = (r.by - r.ay) / L, t = (x - r.ax) * ux + (y - r.ay) * uy; if (t < -1.5 || t > L + 1.5 || Math.abs((x - r.ax) * uy - (y - r.ay) * ux) > 1.5) return;
      if (r.kind === "p" && Math.abs(r.ax - r.bx) >= 1 && Math.abs(r.ay - r.by) >= 1) on = true; else other = true; }); return on && !other; }
  function raw(fl){
    RAWING++;
    try { return withSnap(pure(fl), function(){
      var F = framePos();
      return {runs: (F.runs || []).map(function(r){ return {ax: r.ax, ay: r.ay, bx: r.bx, by: r.by, L: r.L, kind: r.kind, isNew: !!r.isNew, wf: r.wf || "full", hq: +r.hq || 0, ops: (r.ops || []).map(function(o){ return [o[0], o[1]]; })}; }),
        /* CAD-1080：開放の間仕切り（壁なしの線）の途中の点は、柱が立たない（軸組は op の印を付けて、柱に数えない・図面にも描かない）。
           前はこの点も柱として受け取り、「立っていない柱」が2階の梁を受ける計算になっていた（確認の家で約29.5kN。その下に基礎が無いと警告も出ていた） */
        posts: (F.posts || []).filter(function(p){ return !(p.op && !p.k); }).map(function(p){ var o = {x: p.x, y: p.y}; if (dgp1218(F.runs, p.x, p.y)) o.dgp = true; return o; }), studs: (F.studs || []).filter(function(p){ return p && isFinite(p.x) && isFinite(p.y); }).map(function(p){ return {x: p.x, y: p.y}; }), poly: pts().map(function(p){ return [p[0], p[1]]; }), bb: bbox(), hang: (F.hang994 || []).slice(), warn994: (F.warn994 || []).slice()};
    }); } finally { RAWING--; }
  }
  /* 見張り：flSnap・flLoad・mergeUpperFloor・save を包む（元の働きは変えない）。
     temp＝今 S に入っているのは「見ている階」ではない（別の階を一時的に読み込んでいる）。live＝見ている階の控え。
     merged＝2階の間仕切りなどを足した後（合算）。pre＝足す前の中身。save の時は必ず普通の状態なので、そこで全部戻す。 */
  function watch(){
    try {
      if (typeof flSnap === "function" && !flSnap.__k769){ var s0 = flSnap; window.flSnap = function(){ var r = s0.apply(this, arguments); try { if (!T.temp && !T.merged){ T.live = r; if (LIVE) LIVE.add(r); } } catch(e){} return r; }; window.flSnap.__k769 = 1; window.flSnap.__o769 = s0; }
      if (typeof flLoad === "function" && !flLoad.__k769){ var l0 = flLoad; window.flLoad = function(o){ try { T.merged = false; T.pre = null;
            /* CAD-1208：ほかの階の控え（S.fl[k].snap、k≠今の階）を読み込むのは、いつも「一時の差し替え」。
               前は、この画面を開いてから階を切り替えた事があると、その控えが「元の階」の印（LIVE）に入っていて、差し替えを「元に戻した」と取り違えた
               ＝家の骨組みの画面・階ごとの見積・立面図で、梁と柱の大きさを「2つの階が同じ形」として数えていた（開き直すと直る） */
            var oth1208 = false; try { oth1208 = !!o && Array.isArray(S.fl) && S.fl.some(function(f, k){ return k !== (S.fi || 0) && f && f.snap === o; }); } catch(e2){ oth1208 = false; }
            if (oth1208) T.temp = true;
            else if (o && (o === T.live || (LIVE && LIVE.has(o)))){ T.temp = false; T.live = o; } else if (o && Array.isArray(S.fl) && S.fl[S.fi] && o === S.fl[S.fi].snap){ T.temp = false; T.live = null; } else if (o) T.temp = true; } catch(e){} return l0.apply(this, arguments); }; window.flLoad.__k769 = 1; }
      if (typeof mergeUpperFloor === "function" && !mergeUpperFloor.__k769){ var m0 = mergeUpperFloor; window.mergeUpperFloor = function(b){ try { if (b){ T.pre = (flSnap.__o769 || flSnap)(); T.merged = true; } } catch(e){} return m0.apply(this, arguments); }; window.mergeUpperFloor.__k769 = 1; }
      if (typeof save === "function" && !save.__k769){ var v0 = save; window.save = function(){ try { T.temp = false; T.live = null; T.merged = false; T.pre = null; } catch(e){} try { clearTimeout(HS1227.tm); HS1227.tm = setTimeout(hatchSay1227, 350); } catch(e){} return v0.apply(this, arguments); }; window.save.__k769 = 1; }
    } catch(e){}
  }
  /* CAD-1227：床下点検口・床下収納庫が、基礎の立ち上がりの上に掛かった時は、その場で理由を出す（翔伍 11/27「置けない時は、その都度、置けない理由を画面に」）。
     置く・指で動かす・矢印・数字・回す…と道が多いので、保存（どの道も最後に通る）の少し後に1回見る。同じ所に掛かったままの時は、くり返さない。
     平面図からは立ち上がりが見えない（アプリが足した線もある）ので、置くのは止めずに、理由と直し方を出す。チェックの一覧（赤）にも出る */
  var HS1227 = {sig: "", tm: 0, tk: null};
  /* 保存の少し後：点検口・収納庫そのもの（場所・向き・大きさ・数）が変わった時だけ、基礎の計算を呼んで確かめる（保存のたびに基礎を計算し直さない。
     確認の家で1回 約50〜90ms）。壁を動かして立ち上がりの方が点検口の下に来た時は、次に基礎を作り直した時（見積・図面・チェックを開いた時）に、kiso() の中から知らせる */
  function hatchSay1227(){ try { if (typeof S === "undefined" || S.mode !== "zo" || !S.kisoNew){ HS1227.sig = ""; HS1227.tk = null; return; }
      var sn = null; try { sn = pure(1) || S; } catch(e0){ sn = S; }
      var tk = JSON.stringify((sn.tenken || []).filter(function(o){ return o && (o.k === "yukaten" || o.k === "floor" || o.k === "yukashu"); }).map(function(o){ return [o.k, o.x, o.y, o.dir || "", o.w || 0, o.d || 0]; }));
      if (tk === HS1227.tk) return; HS1227.tk = tk;
      if (tk === "[]"){ hatchTell1227(null); return; }
      var Q = kiso(); hatchTell1227(Q); } catch(e){} }
  function hatchTell1227(Q){ try { var L = (Q && Q.ok && Q.hatchOn) || [], sig = L.map(function(h){ return [h.k, Math.round(h.x), Math.round(h.y), h.ax, Math.round(h.c)].join(","); }).join(";");
      if (!sig){ var old = document.getElementById("hatch1227"); if (old) old.remove(); }
      if (sig && sig !== HS1227.sig) note1227("⚠ " + L[0].say, L[0].say2); HS1227.sig = sig; } catch(e){} }
  /* 下の知らせ（トースト）は1行・1.8秒で、長い文は途中で切れる（図面の画面では、丸い1行の箱に写される）。
     理由と直し方を読めるように、「見えていない床を直しました」（CAD-1108）と同じ白い箱で、上に出す。押すと閉じる・8秒で消える・点検口をよけたら消える */
  function note1227(t1, t2){ try { var d = document.getElementById("hatch1227"); if (d) d.remove(); var f = document.getElementById("fix1108"), top = "calc(env(safe-area-inset-top,0px) + 64px)"; try { if (f) top = Math.round(f.getBoundingClientRect().bottom + 8) + "px"; } catch(e0){}
      d = document.createElement("div"); d.id = "hatch1227"; d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:" + top + ";z-index:2147483000;width:min(92vw,440px);box-sizing:border-box;background:#fff;border:1px solid #D5D9DF;border-radius:12px;box-shadow:0 6px 24px rgba(15,23,42,.18);padding:10px 12px;font:13px/1.55 system-ui,-apple-system,sans-serif;color:#1F2937";
      var b1 = document.createElement("div"); b1.style.cssText = "font-weight:700;margin-bottom:4px;color:#C62828"; b1.textContent = t1; d.appendChild(b1);
      if (t2){ var b2 = document.createElement("div"); b2.style.cssText = "margin:3px 0"; b2.textContent = t2; d.appendChild(b2); }
      var b3 = document.createElement("div"); b3.style.cssText = "margin-top:4px;color:#6B7280;font-size:12px"; b3.textContent = "チェックの一覧にも出ています（押すと閉じます）"; d.appendChild(b3);
      d.addEventListener("click", function(){ d.remove(); }); document.body.appendChild(d); setTimeout(function(){ try { d.remove(); } catch(e1){} }, 8000);
    } catch(e){ try { toast(t1); } catch(e2){} } }
  function inPoly(P, x, y){
    for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) continue;
      var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) <= 2) return true; }
    var c = false; for (var k = 0, j = P.length - 1; k < P.length; j = k++){ var p = P[k], q = P[j]; if (((p[1] > y) !== (q[1] > y)) && (x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0])) c = !c; }
    return c;
  }
  /* 壁（縦横だけ）。ax＝壁の走る向き（"x"＝横＝y一定）。c＝その一定の値。a〜b＝走る範囲。ops＝開口（絶対の位置） */
  function walls(R, fl, skew){
    var out = [];
    R.runs.forEach(function(r, i){
      /* CAD-999（翔伍 12/08「階段室。実際は壁はなく腰壁になります」）：開放・ふかし壁は壁に数えない。垂れ壁・腰壁は1階では2階を受けられない（床まで・天井までの柱が無い）。
         2階の腰壁は、下に梁は要るが屋根は受けない・重さは高さの分だけ（w.low） */
      var wf = r.kind === "p" ? (r.wf || "full") : "full"; if (wf === "open" || wf === "fuka") return; if (fl === 1 && (wf === "koshi" || wf === "tare")) return;
      var hx = Math.abs(r.ay - r.by) < 1, vy = Math.abs(r.ax - r.bx) < 1; if (!hx && !vy){ skew.push({fl: fl, r: r}); return; }
      var s = hx ? r.ax : r.ay, e = hx ? r.bx : r.by, dir = e >= s ? 1 : -1, a = Math.min(s, e), b = Math.max(s, e);
      out.push({fl: fl, id: fl + (r.kind === "e" ? "e" : "p") + i, ax: hx ? "x" : "y", c: hx ? r.ay : r.ax, a: a, b: b, ext: r.kind === "e", isNew: r.isNew, low: (wf === "koshi" || wf === "tare") ? 1 : 0, ko: wf === "koshi" ? 1 : 0, hq: +r.hq || 0,
        ops: r.ops.map(function(o){ var p0 = s + dir * o[0], p1 = s + dir * o[1]; return [Math.min(p0, p1), Math.max(p0, p1)]; })});
    });
    return out;
  }
  function wallAt(ws, ax, c, t, tol){ tol = tol == null ? 1 : tol; for (var i = 0; i < ws.length; i++){ var w = ws[i]; if (w.ax !== ax || Math.abs(w.c - c) > tol) continue; if (t < w.a - 1 || t > w.b + 1) continue;
      return {w: w, solid: !w.ops.some(function(o){ return t > o[0] + 1 && t < o[1] - 1; })}; } return null; }
  function anyWallAt(ws, x, y){ return wallAt(ws, "x", y, x, 2) || wallAt(ws, "y", x, y, 2); }

  /* ---------- 梁1スパンの計算（単純梁。点の荷重の重ね合わせ） ---------- */
  /* pl＝[{a:端からmm, P:N（強さ用）, Pd:N（たわみ用）}]。返り値＝曲げ M(Nmm)・せん断 V(N)・たわみ×EI・両端の反力 */
  function beamCalc(L, pl){
    var RA = 0, RB = 0, RAd = 0, RBd = 0, M = 0, i, j;
    pl.forEach(function(q){ var Pd = q.Pd == null ? q.P : q.Pd; RA += q.P * (L - q.a) / L; RB += q.P * q.a / L; RAd += Pd * (L - q.a) / L; RBd += Pd * q.a / L; });
    var xs = pl.map(function(q){ return q.a; }).filter(function(a){ return a > 0 && a < L; }); xs.push(L / 2);
    xs.forEach(function(x){ var m = RA * x; pl.forEach(function(q){ if (q.a < x) m -= q.P * (x - q.a); }); if (m > M) M = m; });
    var dEI = 0; for (i = 3; i <= 7; i++){ var x = L * i / 10, d = 0; for (j = 0; j < pl.length; j++){ var q = pl[j], a = q.a, b = L - a, P = q.Pd == null ? q.P : q.Pd; if (a <= 0 || a >= L) continue;
        d += x <= a ? P * b * x * (L * L - b * b - x * x) / (6 * L) : P * a * (L - x) * (L * L - a * a - (L - x) * (L - x)) / (6 * L); } if (d > dEI) dEI = d; }
    return {M: M, V: Math.max(RA, RB), dEI: dEI, RA: RA, RB: RB, RAd: RAd, RBd: RBd};
  }
  /* 要るせい：曲げ（断面係数×0.8＝仕口の欠き込み）・せん断（端が梁に掛かる時は断面×0.8）・たわみ（変形増大係数2を掛けて スパンの1/300 以下。
     法律（平12建告1459号）は 1/250。1/300 にすると、2間の小梁が 105×240 など、プレカットで普通に使う大きさになる） */
  function needH(L, cal, MT, hung, minH, defl){
    var fb = 1.1 * MT.Fb / 3, fs = 1.1 * MT.Fs / 3, out = null, DEFL = defl || 300;
    for (var i = 0; i < STD.length; i++){ var h = STD[i]; if (minH && h < minH) continue;
      var Z = BW * h * h / 6 * 0.8, I = BW * h * h * h / 12, A = BW * h * (hung ? 0.8 : 1);
      var rb = cal.M / Z / fb, rs = 1.5 * cal.V / A / fs, rd = (2 * cal.dEI / (MT.E * I)) / (L / DEFL);
      if (rb <= 1 && rs <= 1 && rd <= 1){ out = {h: h, rb: rb, rs: rs, rd: rd}; break; } }
    if (!out){ var h2 = STD[STD.length - 1], Z2 = BW * h2 * h2 / 6 * 0.8, I2 = BW * h2 * h2 * h2 / 12; out = {h: h2, over: true, rb: cal.M / Z2 / fb, rs: 1.5 * cal.V / (BW * h2 * (hung ? 0.8 : 1)) / fs, rd: (2 * cal.dEI / (MT.E * I2)) / (L / DEFL)}; }
    return out;
  }

  /* ---------- 骨組みを組む ---------- */
  var FORCE = null, CACHE = null, BM = null, TWC = null, INB = 0, PROV = null;   /* CAD-897：BM＝この回の「受ける壁」の決め方（all＝間仕切りは全部受ける／promo＝受ける壁に戻した間仕切り）。TWC＝耐力壁の下調べ（build の間だけ覚える） */
  /* 点が、外形の辺の上にあるか（2mm以内） */
  function onEdge(P, x, y){ for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) continue; var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) <= 2) return true; } return false; }
  /* 耐力壁の下調べ（1階・2階）。柱を足す前の並びで見る（RAWING の間、framePos は足す柱を聞きに来ない）。縦横の壁だけ */
  function twPre(){ if (TWC) return TWC; var o = {f1: [], f2: []}, pick = function(WS, to){ ((WS && WS.segs) || []).forEach(function(sg){ if (!sg.kind || sg.kind === "none") return; var hx = Math.abs(sg.A.y - sg.B.y) < 1, vy = Math.abs(sg.A.x - sg.B.x) < 1; if (!hx && !vy) return;
        to.push({ax: hx ? "x" : "y", c: hx ? sg.A.y : sg.A.x, a: Math.min(hx ? sg.A.x : sg.A.y, hx ? sg.B.x : sg.B.y), b: Math.max(hx ? sg.A.x : sg.A.y, hx ? sg.B.x : sg.B.y)}); }); };
    RAWING++;
    try { try { pick(withSnap(pure(1), function(){ return wallSegs406core(1); }), o.f1); } catch(e){}
      try { var multi = Array.isArray(S.fl) && S.fl.length > 1; pick(withSnap(multi ? pure(2) : pure(1), function(){ return wallSegs406core(2); }), o.f2); } catch(e){} } finally { RAWING--; }
    TWC = o; return o; }
  function build1(){
    var out = {ok: false, two: false, warn: [], add1: [], lines: [], linesD: [], joists: [], p1: [], p2: [], skew: [], joint: []};
    try {
      if (typeof S === "undefined" || S.mode !== "zo") return out;
      var RF = roof(), two = !!RF.two, spanY = !!RF.spanY; out.two = two; out.spanY = spanY; if (!two) return out;
      var has2 = Array.isArray(S.fl) && S.fl.length > 1, R1 = raw(1), R2 = has2 ? raw(2) : raw(1), MT = mat("yukabari"), MTk = mat("keta"), LD = loads();
      var W1 = walls(R1, 1, out.skew), W2 = walls(R2, 2, out.skew), P1 = R1.posts.map(function(p){ return p.dgp ? {x: p.x, y: p.y, dgp: true} : {x: p.x, y: p.y}; }), P2 = R2.posts.filter(function(p){ return !p.dgp; }).map(function(p){ return {x: p.x, y: p.y}; });
      var P2d1218 = R2.posts.filter(function(p){ return p.dgp; }).map(function(p){ return {x: p.x, y: p.y, dgp: true, sup: "floor", N: 0}; });   /* CAD-1218：2階の斜めの間仕切りの柱（床の上。梁を求めない） */
      /* CAD-994：2階の戸袋の中で抜いた柱（その重さは開口の上の梁へ）。1階で抜いた柱は、2階の床梁の線がそのまま飛ぶので何もしない */
      var HG = has2 ? (R2.hang || []).map(function(h){ return {x: h.x, y: h.y, A: {x: h.ax, y: h.ay}, B: {x: h.bx, y: h.by}, kind: h.kind, cat: h.cat}; }) : [];
      [[R1, 1]].concat(has2 ? [[R2, 2]] : []).forEach(function(rr){ (rr[0].warn994 || []).forEach(function(w){ out.warn.push({lv: 2, t: (has2 ? rr[1] + "階：" : "") + "壁が「" + (w.cat || "開口") + (w.w ? " " + w.w : "") + "」の途中に当たっています（扉・窓の所に柱が立ちます）。開口か壁の位置を直してください", p: [w.x, w.y]}); }); });
      out.bb = R2.bb; out.poly2 = R2.poly; out.poly1 = R1.poly; out.mat = MT; out.matK = MTk; out.ld = LD; out.has2 = has2; out._r1 = R1.runs;
      /* 2階の壁の線が、1階の壁の線と 40mm 以内なら同じ線にそろえる（読み込みのずれ）。柱と、直交する壁の端も一緒に動かす */
      var mv = [];
      W2.forEach(function(w){ var best = null; W1.forEach(function(v){ if (v.ax !== w.ax) return; var d = Math.abs(v.c - w.c); if (d > 0.5 && d <= TOL && (best === null || d < Math.abs(best - w.c))) best = v.c; });
        if (best !== null && !W1.some(function(v){ return v.ax === w.ax && Math.abs(v.c - w.c) <= 0.5; })){ mv.push({ax: w.ax, from: w.c, to: best}); } });
      mv.forEach(function(m){
        W2.forEach(function(w){ if (w.ax === m.ax && Math.abs(w.c - m.from) <= 0.5) w.c = m.to; else if (w.ax !== m.ax){ if (Math.abs(w.a - m.from) <= 0.5) w.a = m.to; if (Math.abs(w.b - m.from) <= 0.5) w.b = m.to; } });
        P2.forEach(function(p){ if (m.ax === "x"){ if (Math.abs(p.y - m.from) <= 0.5) p.y = m.to; } else if (Math.abs(p.x - m.from) <= 0.5) p.x = m.to; });
        HG.forEach(function(h){ [h, h.A, h.B].forEach(function(p){ if (m.ax === "x"){ if (Math.abs(p.y - m.from) <= 0.5) p.y = m.to; } else if (Math.abs(p.x - m.from) <= 0.5) p.x = m.to; }); });   /* CAD-994 */
      });
      out.moved = mv;
      /* ---------- CAD-897：重さを受ける壁・受けない壁（1階の間仕切り） ----------
         建築基準法施行令42条：重さを支える柱（構造耐力上主要な部分の柱）の下には土台、土台は基礎に緊結する。重さの大小では分けていない。
         → 梁や2階の柱を受ける1階の柱は、必ず「基礎の立ち上がり＋土台」の上の壁に立てる。大引（束で受ける床の材）には立てない。
         1階の間仕切りを2つに分ける：
         ・受ける壁＝耐力壁のある壁／2階の「外まわりの壁・屋根を受ける壁・耐力壁」の真下の壁／浴室・土間のふちの壁／外すと梁が組めない壁
           → 下に立ち上がりを通す（kiso）。柱は梁の支えに使う。
         ・受けない壁＝それ以外の間仕切り（収納・トイレなど）→ 柱は壁を作るだけ。梁は「この柱が無くても持つ大きさ」で計算し、上に梁の線も作らない。下は大引でよい。 */
      var bm = BM || {all: true, promo: {}}, ZE = [], TWP = twPre(), bearAx0 = spanY ? "x" : "y";
      try { zonesOf(pure(1) || S).forEach(function(z){ ZE.push({ax: "x", c: z.y0, a: z.x0, b: z.x1}, {ax: "x", c: z.y1, a: z.x0, b: z.x1}, {ax: "y", c: z.x0, a: z.y0, b: z.y1}, {ax: "y", c: z.x1, a: z.y0, b: z.y1}); }); } catch(e){}
      var ovl = function(q, w, tol, min){ return q.ax === w.ax && Math.abs(q.c - w.c) <= tol && Math.min(q.b, w.b) - Math.max(q.a, w.a) >= min; };
      /* 浴室・土間のふちに一部だけ乗っている間仕切りは、ふちの端で分けて、別々に仕分ける（ふちの所は立ち上がりがある＝受ける。その先は受けなくてよい事が多い） */
      var W1s = []; W1.forEach(function(w){ if (w.ext){ W1s.push(w); return; } var cuts = [w.a, w.b];
        ZE.forEach(function(z){ if (z.ax !== w.ax || Math.abs(z.c - w.c) > 2) return; [z.a, z.b].forEach(function(t){ if (t > w.a + 454 && t < w.b - 454 && !cuts.some(function(u){ return Math.abs(u - t) < 2; })) cuts.push(t); }); });
        if (cuts.length === 2){ W1s.push(w); return; } cuts.sort(function(a, b){ return a - b; });
        for (var ci = 0; ci + 1 < cuts.length; ci++){ var o = {}; for (var k in w) o[k] = w[k]; o.a = cuts[ci]; o.b = cuts[ci + 1]; o.id = w.id + "s" + ci; W1s.push(o); } });
      W1 = W1s;
      var str2 = function(v){ return v.ext || (v.ax === bearAx0 && v.b - v.a >= 1819) || TWP.f2.some(function(t){ return ovl(t, v, TOL, 2); }); };   /* 2階の壁のうち、重さや地震の力を下へ伝える壁 */
      W1.forEach(function(w){ w.bear = true; w.bwhy = null; w.cand = false; if (w.ext) return;
        var m = w.ax === "x" ? [(w.a + w.b) / 2, w.c] : [w.c, (w.a + w.b) / 2]; if (onEdge(R1.poly, m[0], m[1])){ w.per = true; return; }   /* 外まわりの線に乗った間仕切りは外まわりの扱い */
        if (TWP.f1.some(function(t){ return ovl(t, w, 2, 2); })){ w.bwhy = "耐力壁"; return; }
        if (W2.some(function(v){ return ovl(v, w, TOL, 455) && str2(v); })){ w.bwhy = "2階の壁の下"; return; }
        if (ZE.some(function(z){ return ovl(z, w, 2, 455); })){ w.bwhy = "浴室・土間のふち"; return; }
        w.cand = true; w.bear = !!(bm.all || bm.promo[w.id]); w.bwhy = w.bear ? "梁を受ける柱" : null; });
      var W1b = W1.filter(function(w){ return w.bear; });
      var onW = function(ws, x, y){ return ws.some(function(w){ var c = w.ax === "x" ? y : x, t = w.ax === "x" ? x : y; return Math.abs(c - w.c) <= 2 && t >= w.a - 2 && t <= w.b + 2; }); };
      P1.forEach(function(p){ p.bear = !p.dgp && (onW(W1b, p.x, p.y) || !onW(W1, p.x, p.y)); });   /* 縦横の壁に乗っていない柱（斜めの外壁）は受ける。斜めの間仕切りだけの柱（dgp）は受けない（CAD-1218） */
      out.cand = W1.filter(function(w){ return w.cand; }).map(function(w){ return w.id; });
      var solid1 = function(x, y){ var a = wallAt(W1b, "x", y, x, 2), b = wallAt(W1b, "y", x, y, 2); return !!((a && a.solid) || (b && b.solid)); };
      var on1 = function(x, y){ return !!(wallAt(W1b, "x", y, x, 2) || wallAt(W1b, "y", x, y, 2)); };
      var has1 = function(x, y){ return P1.some(function(p){ return p.bear && Math.hypot(p.x - x, p.y - y) <= TOL; }); };
      var addCol = function(x, y, why){ if (has1(x, y)) return; var ex = P1.filter(function(p){ return Math.hypot(p.x - x, p.y - y) <= TOL; })[0]; if (ex){ ex.bear = true; return; } P1.push({x: x, y: y, add: true, bear: true}); out.add1.push({x: x, y: y, why: why}); };
      /* ---------- CAD-1211（翔伍 12/24「斜めの家の構造計算」）：斜めの外壁 ----------
         G1＝1階の斜めの外壁、G2＝2階の斜めの外壁（外形の斜めの辺の壁）。その上・下に、斜めの梁（胴差）を通す（DL。下で作る）。
         縦横の梁・小梁は、斜めの胴差に当たる所で止めて、胴差（か、そこの柱）で受ける。斜めの間仕切りは、構造に数えない（今まで通り） */
      var dgRuns = function(R){ return (R.runs || []).filter(function(r){ return r.kind === "e" && Math.abs(r.ax - r.bx) >= 1 && Math.abs(r.ay - r.by) >= 1 && r.L > 1; }).map(function(r){ return {A: [r.ax, r.ay], B: [r.bx, r.by], L: r.L, ux: (r.bx - r.ax) / r.L, uy: (r.by - r.ay) / r.L, ops: r.ops || []}; }); };
      var G1 = dgRuns(R1), G2 = has2 ? dgRuns(R2) : G1;
      var dTn = function(D, x, y){ return (x - D.A[0]) * D.ux + (y - D.A[1]) * D.uy; }, dDs = function(D, x, y){ return Math.abs((x - D.A[0]) * D.uy - (y - D.A[1]) * D.ux); }, dPt = function(D, t){ return [D.A[0] + D.ux * t, D.A[1] + D.uy * t]; };
      var onG = function(G, x, y){ for (var i = 0; i < G.length; i++){ var t = dTn(G[i], x, y); if (dDs(G[i], x, y) <= 2 && t >= -2 && t <= G[i].L + 2) return {g: G[i], t: t}; } return null; };
      var solidD1 = function(x, y){ var h = onG(G1, x, y); return !!h && !h.g.ops.some(function(o){ return h.t > o[0] + 1 && h.t < o[1] - 1; }); };
      var bayD1 = function(x, y){ var h = onG(G1, x, y); if (!h) return {bay: Infinity, near: Infinity}; var lo = -Infinity, hi = Infinity; P1.forEach(function(p){ if (!p.bear || dDs(h.g, p.x, p.y) > TOL) return; var u = dTn(h.g, p.x, p.y); if (u < -1 || u > h.g.L + 1) return; if (u < h.t - 1 && u > lo) lo = u; if (u > h.t + 1 && u < hi) hi = u; }); return {bay: (isFinite(lo) && isFinite(hi)) ? hi - lo : Infinity, near: Math.min(h.t - lo, hi - h.t)}; };
      /* 柱：2階の柱の真下が1階の壁（開口でない所）なら、1階にも柱を立てる */
      /* ただし、1階の壁の上で、両側の1階の柱が910以内にある時は足さない（胴差・梁が受ける普通の納まり。910の面材・筋交いの間を割らないため） */
      var bay1 = function(x, y){ var best = Infinity; ["x", "y"].forEach(function(ax){ var h = wallAt(W1b, ax, ax === "x" ? y : x, ax === "x" ? x : y, 2); if (!h || !h.solid) return; var t = ax === "x" ? x : y, lo = -Infinity, hi = Infinity;
          P1.forEach(function(p){ var c = ax === "x" ? p.y : p.x, u = ax === "x" ? p.x : p.y; if (!p.bear || Math.abs(c - h.w.c) > TOL || u < h.w.a - 1 || u > h.w.b + 1) return; if (u < t && u > lo) lo = u; if (u > t && u < hi) hi = u; }); if (isFinite(lo) && isFinite(hi)) best = Math.min(best, hi - lo); }); return best; };
      P2.forEach(function(q){ if (has1(q.x, q.y)) q.sup = "col"; else if (solid1(q.x, q.y)){ if (bay1(q.x, q.y) <= 911) q.sup = "wall"; else { addCol(q.x, q.y, "2階の柱の真下"); q.sup = "col"; q.added = true; } } else if (solidD1(q.x, q.y)){ var bd1211 = bayD1(q.x, q.y); if (bd1211.bay <= 1821 || bd1211.near < 454) q.sup = "wall"; else { addCol(q.x, q.y, "2階の柱の真下"); q.sup = "col"; q.added = true; } }   /* CAD-1211：1階の斜めの外壁の上。両側の柱が 1,820 以内か、となりの柱が 455 より近い時は、斜めの胴差が受ける（455 より狭い柱の間を作らない） */
        else q.sup = on1(q.x, q.y) ? "lintel" : "beam"; });
      /* 梁の線：1階の壁の上（2階の床の範囲だけ）＋2階の壁の真下 */
      var LN = {}, lineOf = function(ax, c){ var k = ax + Math.round(c); return LN[k] || (LN[k] = {k: k, ax: ax, c: c, segs: [], iv: []}); };
      var P2poly = R2.poly, mid = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; };
      W1b.forEach(function(w){ var st = 113.75, n = Math.max(1, Math.round((w.b - w.a) / st)), cur = null;
        for (var i = 0; i <= n; i++){ var t = w.a + (w.b - w.a) * i / n, m = mid(w.ax, w.c, t), ins = inPoly(P2poly, m[0], m[1]);
          if (ins){ if (!cur) cur = [t, t]; else cur[1] = t; } if ((!ins || i === n) && cur){ if (cur[1] - cur[0] > 1) lineOf(w.ax, w.c).segs.push({a: cur[0], b: cur[1], w1: w}); cur = null; } } });
      W2.forEach(function(w){ lineOf(w.ax, w.c).segs.push({a: w.a, b: w.b, w2: w}); });
      /* CAD-1211：斜めの梁の線（DL）。1階の斜めの外壁の上（2階の床の範囲だけ）＋2階の斜めの外壁の真下。同じ線の上の物は1本にまとめる。
         位置（a・b・t）は、線の始まり A からの長さ。縦横の線（LN）とは別に持つ（lines() には入れない。linesAll() が両方） */
      var DL = [];
      G1.forEach(function(g){ var n = Math.max(1, Math.round(g.L / 113.75)), cur = null, D = null;
        for (var i = 0; i <= n; i++){ var t = g.L * i / n, m = dPt(g, t), ins = inPoly(P2poly, m[0], m[1]);
          if (ins){ if (!cur) cur = [t, t]; else cur[1] = t; }
          if ((!ins || i === n) && cur){ if (cur[1] - cur[0] > 1){ if (!D){ D = {k: "d" + DL.length, ax: "d", c: DL.length, A: g.A, ux: g.ux, uy: g.uy, L: g.L, segs: [], iv: [], g1: g, w1: true, w2: false}; DL.push(D); } D.segs.push({a: cur[0], b: cur[1], w1: g}); } cur = null; } } });
      G2.forEach(function(g){ var D = null; DL.forEach(function(q){ if (!D && Math.abs(q.ux * g.uy - q.uy * g.ux) < 0.01 && dDs(q, g.A[0], g.A[1]) <= TOL && dDs(q, g.B[0], g.B[1]) <= TOL) D = q; });
        if (!D){ D = {k: "d" + DL.length, ax: "d", c: DL.length, A: g.A, ux: g.ux, uy: g.uy, L: g.L, segs: [], iv: [], g1: null, w1: false, w2: false}; DL.push(D); }
        var t0 = dTn(D, g.A[0], g.A[1]), t1 = dTn(D, g.B[0], g.B[1]); D.segs.push({a: Math.min(t0, t1), b: Math.max(t0, t1), w2: g}); D.w2 = true; D.g2 = g; });
      var linesAll = function(){ return lines().concat(DL); }, midL = function(L, t){ return L.ax === "d" ? dPt(L, t) : mid(L.ax, L.c, t); }, tOn = function(L, n){ return L.ax === "d" ? dTn(L, n.x, n.y) : (L.ax === "x" ? n.x : n.y); };
      var dlAt = function(x, y, tol){ for (var i = 0; i < DL.length; i++){ var D = DL[i]; if (dDs(D, x, y) > (tol || 2)) continue; var t = dTn(D, x, y); for (var j = 0; j < D.iv.length; j++) if (t >= D.iv[j][0] - 1 && t <= D.iv[j][1] + 1) return D; } return null; };
      /* 縦横の線（ax・c）と斜めの梁 D が交わる所（線の上の位置 t） */
      var dCross = function(D, ax, c){ var u = ax === "x" ? D.uy : D.ux, p0 = ax === "x" ? D.A[1] : D.A[0]; if (Math.abs(u) < 1e-9) return null; var s = (c - p0) / u; for (var j = 0; j < D.iv.length; j++) if (s >= D.iv[j][0] - 1 && s <= D.iv[j][1] + 1) return {s: s, t: ax === "x" ? D.A[0] + D.ux * s : D.A[1] + D.uy * s}; return null; };
      /* 縦横の材の端が斜めの梁に当たる時の、斜めに切る分の長さ（幅 105 の半分 ÷ tan。足りないより余る方・300 まで） */
      var skOf = function(ax, c, a, b){ var s = 0; [a, b].forEach(function(t){ var p = mid(ax, c, t), D = dlAt(p[0], p[1], 3); if (!D) return; var tn = Math.abs(ax === "x" ? D.uy / D.ux : D.ux / D.uy); s += Math.min(300, Math.round(52.5 / Math.max(tn, 0.01))); }); return s; };
      /* CAD-993（翔伍 12/08「なおしてください」＝2階の小梁が階段の穴の上を通っていた）：2階の床の階段の穴（1階の階段の上の四角）。
         穴のふちで外まわりの壁でない所に梁の線（受け梁）を足す＝穴を通る小梁はそこで切れて受けられ、穴の中の小梁・小つなぎは pieces で入れない。大きさは他の梁と同じく計算 */
      var STH = []; try { var t1h = (S.fi || 0) === 0 ? (S.tenken || []) : ((S.fl[0] && S.fl[0].snap && S.fl[0].snap.tenken) || []);
        t1h.forEach(function(o){ if (!o || o.k !== "stair" || !HB.__stairGeo537) return; var g = HB.__stairGeo537(o); if (!g || !g.corners || !g.corners.length) return; var xs = g.corners.map(function(p){ return p[0]; }), ys = g.corners.map(function(p){ return p[1]; });
          STH.push([Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]); }); } catch(e){ STH = []; }
      /* CAD-1000（綾羅木：穴のふち 910 と階段の腰壁 937.5 の2本の梁が並んでいた）：穴のふちから60以内に同じ向きの壁の線があれば、そこへそろえて1本の梁にする */
      STH = STH.map(function(h){ var snap = function(ax, c, a, b){ var best = null, m = (a + b) / 2; Object.keys(LN).forEach(function(k){ var L = LN[k]; if (L.ax !== ax || Math.abs(L.c - c) > 60) return; if (!L.segs.some(function(g){ return m >= g.a - 1 && m <= g.b + 1; })) return; if (best === null || Math.abs(L.c - c) < Math.abs(best - c)) best = L.c; }); return best === null ? c : best; };
        return [snap("y", h[0], h[1], h[3]), snap("x", h[1], h[0], h[2]), snap("y", h[2], h[1], h[3]), snap("x", h[3], h[0], h[2])]; });
      var inHole = function(x, y){ return STH.some(function(h){ return x > h[0] + 1 && x < h[2] - 1 && y > h[1] + 1 && y < h[3] - 1; }); };
      STH.forEach(function(h){ [["x", h[1], h[0], h[2]], ["x", h[3], h[0], h[2]], ["y", h[0], h[1], h[3]], ["y", h[2], h[1], h[3]]].forEach(function(e){ var m = mid(e[0], e[1], (e[2] + e[3]) / 2);
        if (onEdge(P2poly, m[0], m[1]) || !inPoly(P2poly, m[0], m[1])) return; lineOf(e[0], e[1]).segs.push({a: e[2], b: e[3], gird: true, hole: true}); }); });
      var uni = function(L){ var s = L.segs.slice().sort(function(a, b){ return a.a - b.a; }), iv = []; s.forEach(function(g){ var last = iv[iv.length - 1]; if (last && g.a <= last[1] + 1) last[1] = Math.max(last[1], g.b); else iv.push([g.a, g.b]); }); L.iv = iv; };
      var ivAt = function(L, t){ for (var i = 0; i < L.iv.length; i++) if (t >= L.iv[i][0] - 1 && t <= L.iv[i][1] + 1) return L.iv[i]; return null; };
      var lines = function(ax){ return Object.keys(LN).map(function(k){ return LN[k]; }).filter(function(L){ return !ax || L.ax === ax; }); };
      var NK, nodeAt = function(x, y){ var k = Math.round(x) + "," + Math.round(y); return NK[k] || (NK[k] = {x: x, y: y, lx: null, ly: null, endx: false, endy: false, car: {}}); };
      var mkNodes = function(){
        NK = {}; lines().forEach(uni); DL.forEach(uni);
        lines("x").forEach(function(Lx){ lines("y").forEach(function(Ly){ var ix = ivAt(Lx, Ly.c), iy = ivAt(Ly, Lx.c); if (!ix || !iy) return; var n = nodeAt(Ly.c, Lx.c); n.lx = Lx; n.ly = Ly;
          n.endx = Math.abs(Ly.c - ix[0]) <= 1 || Math.abs(Ly.c - ix[1]) <= 1; n.endy = Math.abs(Lx.c - iy[0]) <= 1 || Math.abs(Lx.c - iy[1]) <= 1; }); });
        lines().forEach(function(L){ L.iv.forEach(function(v){ [v[0], v[1]].forEach(function(t){ var m = mid(L.ax, L.c, t), n = nodeAt(m[0], m[1]); if (L.ax === "x"){ n.lx = L; n.endx = true; } else { n.ly = L; n.endy = true; } }); }); });
        P1.forEach(function(p){ if (!p.bear) return; lines().forEach(function(L){ var c = L.ax === "x" ? p.y : p.x, t = L.ax === "x" ? p.x : p.y; if (Math.abs(c - L.c) > TOL || !ivAt(L, t)) return; var m = mid(L.ax, L.c, t), n = nodeAt(m[0], m[1]); if (L.ax === "x") n.lx = n.lx || L; else n.ly = n.ly || L; n.col = true; }); });
        /* CAD-1211：斜めの梁の上の節。端・縦横の線の節で斜めの梁の上にある物（40mm 以内）・斜めの梁の上の柱 */
        DL.forEach(function(D){
          D.iv.forEach(function(v){ [v[0], v[1]].forEach(function(t){ var p = dPt(D, t), n = nodeAt(p[0], p[1]); n.dl = D; n.dend = true; }); });
          Object.keys(NK).forEach(function(k){ var n = NK[k]; if (n.dl || dDs(D, n.x, n.y) > TOL) return; var t = dTn(D, n.x, n.y); if (D.iv.some(function(v){ return t >= v[0] - 1 && t <= v[1] + 1; })) n.dl = D; });
          P1.forEach(function(p){ if (!p.bear || dDs(D, p.x, p.y) > TOL) return; var t = dTn(D, p.x, p.y); if (!D.iv.some(function(v){ return t >= v[0] - 1 && t <= v[1] + 1; })) return; var q = dPt(D, t), n = nodeAt(q[0], q[1]); n.dl = n.dl || D; n.col = true; }); });
        Object.keys(NK).forEach(function(k){ var n = NK[k]; if (!n.col && has1(n.x, n.y)) n.col = true; n.addable = !n.col && solid1(n.x, n.y); });
      };
      /* 端が宙に浮く梁は、先の梁（か壁）まで延ばす。角で2本とも終わる時（下に柱が無い）は、短く済む方を延ばす */
      var reach = function(L, t, dir){ var best = null; lines(L.ax === "x" ? "y" : "x").forEach(function(P){ var d = (P.c - t) * dir; if (d <= 1 || !ivAt(P, L.c)) return; if (best === null || d < best.d) best = {d: d, c: P.c}; });
        DL.forEach(function(D){ var h = dCross(D, L.ax, L.c); if (!h) return; var d = (h.t - t) * dir; if (d <= 1) return; if (best === null || d < best.d) best = {d: d, c: h.t}; });   /* CAD-1211：先にある斜めの梁まで */
        return best; };
      var extend = function(L, t, dir, why){ var r = reach(L, t, dir); if (!r){ out.warn.push({lv: 2, t: "梁の端を受ける物がありません", p: mid(L.ax, L.c, t)}); return false; } L.segs.push(dir > 0 ? {a: t, b: r.c, ext: why} : {a: r.c, b: t, ext: why}); return true; };
      var NL = function(){ return Object.keys(NK).map(function(k){ return NK[k]; }); };
      var nodesOn = function(L){ return NL().filter(function(n){ return (L.ax === "d" ? n.dl : L.ax === "x" ? n.lx : n.ly) === L; }).map(function(n){ return {n: n, t: L.ax === "d" ? dTn(L, n.x, n.y) : L.ax === "x" ? n.x : n.y}; }).sort(function(a, b){ return a.t - b.t; }); };
      var scan = function(ax, c){ var P = P2poly, xs = []; for (var i = 0; i < P.length; i++){ var p = P[i], q = P[(i + 1) % P.length], u0 = ax === "x" ? p[1] : p[0], u1 = ax === "x" ? q[1] : q[0], v0 = ax === "x" ? p[0] : p[1], v1 = ax === "x" ? q[0] : q[1];
          if ((u0 > c) !== (u1 > c)) xs.push(v0 + (c - u0) / (u1 - u0) * (v1 - v0)); } xs.sort(function(a, b){ return a - b; }); var iv = []; for (var k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > 1) iv.push([xs[k], xs[k + 1]]); return iv; };
      var pieces = function(dir){ var res = [], bb = R2.bb, o = dir === "x" ? bb.y0 : bb.x0, e = dir === "x" ? bb.y1 : bb.x1, perp = lines(dir === "x" ? "y" : "x"), same = lines(dir);
        for (var c = o + PIT; c < e - 1; c += PIT){ scan(dir, c).forEach(function(iv){ var cuts = [iv[0], iv[1]]; perp.forEach(function(Pp){ if (Pp.c > iv[0] + 1 && Pp.c < iv[1] - 1 && ivAt(Pp, c)) cuts.push(Pp.c); }); cuts.sort(function(a, b){ return a - b; });
            for (var k = 0; k + 1 < cuts.length; k++){ var a2 = cuts[k], b2 = cuts[k + 1], m = (a2 + b2) / 2, mp = mid(dir, c, m); if (b2 - a2 < 2 || same.some(function(L){ return Math.abs(L.c - c) <= 1 && ivAt(L, m); }) || inHole(mp[0], mp[1])) continue; res.push({ax: dir, c: c, a: a2, b: b2, len: b2 - a2}); } }); }
        return res; };
      var mxLen = function(a){ return a.reduce(function(m, q){ return Math.max(m, q.len); }, 0); }, sq = function(a){ return a.reduce(function(m, q){ return m + q.len * q.len; }, 0); };
      var dir = null, J = [];
      /* 骨組みを解く：柱の追加 → 受ける・掛かる → スパン → 小梁。小梁が 3640 を超える所には受け梁を足して、もう一度 */
      for (var round = 0; round < 4; round++){
        for (var it = 0; it < 12; it++){
          mkNodes(); var ch = false;
          NL().some(function(n){ if (n.col || n.addable || n.dl) return false;   /* CAD-1211：斜めの梁の上の節は、斜めの梁が受ける */
            if (n.lx && n.ly){ if (!(n.endx && n.endy)) return false;
              var ix = ivAt(n.lx, n.x), iy = ivAt(n.ly, n.y), dx = Math.abs(n.x - ix[0]) <= 1 ? -1 : 1, dy = Math.abs(n.y - iy[0]) <= 1 ? -1 : 1, rx = reach(n.lx, n.x, dx), ry = reach(n.ly, n.y, dy);
              if (!rx && !ry) return false;
              if (rx && (!ry || rx.d <= ry.d)) ch = extend(n.lx, n.x, dx, "角"); else ch = extend(n.ly, n.y, dy, "角"); return ch; }
            var L = n.lx || n.ly, t = n.lx ? n.x : n.y, iv = ivAt(L, t); if (!iv) return false; var isA = Math.abs(t - iv[0]) <= 1, isB = Math.abs(t - iv[1]) <= 1; if (!isA && !isB) return false;
            ch = extend(L, t, isA ? -1 : 1, "端"); return ch; });
          if (!ch) break;
        }
        /* 梁と梁が交わる所の下が1階の壁（開口でない所）なら、そこに柱を立てる */
        NL().forEach(function(n){ if (n.addable && n.lx && n.ly) addCol(n.x, n.y, "梁の交わる所の下"); });
        mkNodes();
        /* T字：終わる方が、通る方に掛かる。角（どちらも終わる・柱なし）は警告 */
        /* CAD-1211：斜めの梁の上の節（柱なし）：そこで終わる縦横の梁は、斜めの梁に掛かる。通り抜ける縦横の梁があれば、斜めの梁の方がそれに掛かる。
           終わる梁の下が1階の斜めの壁（開口でない所）で、となりの柱から 455 以上あれば、そこに柱を足す */
        NL().forEach(function(n){ if (!n.dl || n.col) return; var D = n.dl, ends = (n.lx && n.endx) || (n.ly && n.endy);
          if (ends && D.g1 && solidD1(n.x, n.y) && !P1.some(function(p){ return p.bear && dDs(D, p.x, p.y) <= TOL && Math.abs(dTn(D, p.x, p.y) - dTn(D, n.x, n.y)) < 454; })){ addCol(n.x, n.y, "梁の端の下（斜めの壁）"); n.col = true; return; }
          if (n.lx){ if (n.endx) n.car.x = D; else n.car.d = n.lx; }
          if (n.ly){ if (n.endy) n.car.y = D; else if (!n.car.d) n.car.d = n.ly; } });
        NL().forEach(function(n){ if (n.col || n.dl || !(n.lx && n.ly)) return; if (n.endx && !n.endy) n.car.x = n.ly; else if (n.endy && !n.endx) n.car.y = n.lx; else if (n.endx && n.endy){ n.car.x = n.ly; out.warn.push({lv: 2, t: "梁の角の下に柱がありません：1階に柱か壁が要ります", p: [n.x, n.y]}); } });
        /* 十字：柱から柱（支えから支え）までが短い方が受ける。短い順に決めていく */
        var stretch = function(L, n){ var ax = L.ax, t = ax === "x" ? n.x : n.y, iv = ivAt(L, t), pl = iv[0], ph = iv[1];
          nodesOn(L).forEach(function(q){ if (!(q.n.col || q.n.car[ax])) return; if (q.t < t - 1 && q.t > pl) pl = q.t; if (q.t > t + 1 && q.t < ph) ph = q.t; }); return ph - pl; };
        for (var g2 = 0; g2 < 400; g2++){ var un = NL().filter(function(n){ return !n.col && n.lx && n.ly && !n.car.x && !n.car.y; }); if (!un.length) break; var best = null;
          un.forEach(function(n){ [n.lx, n.ly].forEach(function(L){ var d = stretch(L, n) - (wallAt(W1b, L.ax, L.c, L.ax === "x" ? n.x : n.y, 2) ? 0.5 : 0); if (!best || d < best.d) best = {d: d, L: L, n: n}; }); });
          if (best.L.ax === "x") best.n.car.y = best.L; else best.n.car.x = best.L; }
        /* スパン（支えから支えまで） */
        linesAll().forEach(function(L){ L.spans = []; L.iv.forEach(function(iv){ var sup = nodesOn(L).filter(function(q){ return q.t >= iv[0] - 1 && q.t <= iv[1] + 1 && (q.n.col || q.n.car[L.ax]); });
            if (!sup.length || sup[0].t > iv[0] + 1 || sup[sup.length - 1].t < iv[1] - 1) out.warn.push({lv: 2, t: L.ax === "d" ? "斜めの壁の上の梁（胴差）の端の下に支えがありません：1階の斜めの壁の角に柱が要ります" : "梁の端の下に支えがありません", p: midL(L, (!sup.length || sup[0].t > iv[0] + 1) ? iv[0] : iv[1])});
            for (var i = 0; i + 1 < sup.length; i++){ if (sup[i + 1].t - sup[i].t < 2) continue; L.spans.push({L: L, a: sup[i].t, b: sup[i + 1].t, len: sup[i + 1].t - sup[i].t, na: sup[i].n, nb: sup[i + 1].n, pl: [], kids: [], minH: 0}); } }); });
        /* 小梁（910ごと）：向きは、いちばん長い小梁が短くなる方 */
        var px = pieces("x"), py = pieces("y");
        dir = FORCE || (mxLen(px) < mxLen(py) - 1 ? "x" : mxLen(py) < mxLen(px) - 1 ? "y" : (sq(px) <= sq(py) ? "x" : "y"));
        J = dir === "x" ? px : py;
        if (DL.length) J = J.filter(function(q){ return !(q.len < 300 && skOf(q.ax, q.c, q.a, q.b)); });   /* CAD-1211：斜めの角の、300 より短い切れ端には小梁を入れない */
        var lg = J.filter(function(q){ return q.len > JMAX + 1; }); if (!lg.length || round === 3){ if (lg.length) out.warn.push({lv: 1, t: "小梁が " + Math.round(mxLen(J)) + "mm 飛んでいます（3,640mmまでが目安）", p: mid(dir, lg[0].c, (lg[0].a + lg[0].b) / 2)}); break; }
        lg.forEach(function(q){ var o = dir === "x" ? R2.bb.x0 : R2.bb.y0, m = (q.a + q.b) / 2, gc = o + Math.round((m - o) / PIT) * PIT; if (gc - q.a < PIT - 1 || q.b - gc < PIT - 1) gc = m;
          var lo = -Infinity, hi = Infinity; lines(dir).forEach(function(L){ if (!ivAt(L, gc)) return; if (L.c < q.c && L.c > lo) lo = L.c; if (L.c > q.c && L.c < hi) hi = L.c; });
          DL.forEach(function(D){ var h = dCross(D, dir === "x" ? "y" : "x", gc); if (!h) return; if (h.t < q.c && h.t > lo) lo = h.t; if (h.t > q.c && h.t < hi) hi = h.t; });   /* CAD-1211：斜めの梁まで */
          if (isFinite(lo) && isFinite(hi)) lineOf(dir === "x" ? "y" : "x", gc).segs.push({a: lo, b: hi, gird: true}); });
        out.warn = out.warn.filter(function(w){ return !/梁の角の下|梁の端の下/.test(w.t); });
      }
      out.dir = dir;
      /* ---------- 荷重 ---------- */
      var colN = {}, ck = function(x, y){ return Math.round(x) + "," + Math.round(y); }, addColN = function(x, y, P){ var k = ck(x, y); colN[k] = (colN[k] || 0) + P; };
      var spanAt = function(L, t){ for (var i = 0; i < L.spans.length; i++) if (t > L.spans[i].a + 1 && t < L.spans[i].b - 1) return L.spans[i]; return null; };
      var lineAt = function(ax, x, y){ var L = LN[ax + Math.round(ax === "x" ? y : x)]; return L && ivAt(L, ax === "x" ? x : y) ? L : null; };
      /* 点の荷重（kN）を、その場所の梁に乗せる。柱の真上なら柱へ。掛かっている所なら受けている梁へ */
      var addPoint = function(x, y, P, Pd, minH, hop){ var n = NK[ck(x, y)]; if ((n && n.col) || has1(x, y)){ addColN(x, y, P); return null; }
        var Lx = lineAt("x", x, y), Ly = lineAt("y", x, y), tgt = (Lx && Ly) ? ((n && n.car.x) ? Ly : (n && n.car.y) ? Lx : Lx) : (Lx || Ly);
        var Ld = DL.length ? dlAt(x, y, TOL) : null; if (Ld && (!tgt || (n && (n.car.x === Ld || n.car.y === Ld)))) tgt = Ld;   /* CAD-1211：斜めの梁の上の点 */
        if (!tgt) return null;
        var t = tgt.ax === "d" ? dTn(tgt, x, y) : tgt.ax === "x" ? x : y, sp = spanAt(tgt, t);
        if (!sp){ var oth = tgt === Lx ? Ly : Lx; if (oth && !hop){ var sp2 = spanAt(oth, oth.ax === "x" ? x : y); if (sp2){ sp2.pl.push({a: (oth.ax === "x" ? x : y) - sp2.a, P: P * 1000, Pd: (Pd == null ? P : Pd) * 1000}); if (minH) sp2.minH = Math.max(sp2.minH, minH); return sp2; } } addColN(x, y, P); return null; }
        sp.pl.push({a: t - sp.a, P: P * 1000, Pd: (Pd == null ? P : Pd) * 1000}); if (minH) sp.minH = Math.max(sp.minH, minH); return sp; };
      /* 2階の柱が運ぶ重さ：2階の壁（高さ分）＋屋根（屋根を受ける壁だけ。受け持ち幅×屋根の重さ） */
      var H2 = ((RF.Lc2 || RF.Lc || 2540) + 300) / 1000, bearAx = spanY ? "x" : "y", noki = +S.noki || 600;
      var bearW = W2.filter(function(w){ return w.ax === bearAx && !w.low && (w.ext || w.b - w.a >= 1819); });   /* CAD-999：腰壁・垂れ壁は屋根を受けない */
      var tribRoof = function(w, t){ var cs = []; bearW.forEach(function(v){ if (t >= v.a - 1 && t <= v.b + 1 && cs.indexOf(Math.round(v.c)) < 0) cs.push(Math.round(v.c)); }); cs.sort(function(a, b){ return a - b; });
        var i = cs.indexOf(Math.round(w.c)), prev = i > 0 ? cs[i - 1] : null, next = (i >= 0 && i + 1 < cs.length) ? cs[i + 1] : null; return (prev === null ? noki : (w.c - prev) / 2) + (next === null ? noki : (next - w.c) / 2); };
      var PP994 = P2.concat(HG), nOf994 = function(q){ var N = 0;   /* CAD-994：となりの柱を探す時は、抜いた柱（HG）も区切りに数える（二重に数えない） */
        W2.forEach(function(w){ var c = w.ax === "x" ? q.y : q.x, t = w.ax === "x" ? q.x : q.y; if (Math.abs(c - w.c) > 1 || t < w.a - 1 || t > w.b + 1) return;
          var lo = w.a, hi = w.b; PP994.forEach(function(o){ var c2 = w.ax === "x" ? o.y : o.x, t2 = w.ax === "x" ? o.x : o.y; if (o === q || Math.abs(c2 - w.c) > 1 || t2 < w.a - 1 || t2 > w.b + 1) return; if (t2 < t - 1 && t2 > lo) lo = t2; if (t2 > t + 1 && t2 < hi) hi = t2; });
          var tl = ((t - lo) / 2 + (hi - t) / 2) / 1000; if (Math.abs(lo - w.a) < 1 && t - lo > 1 && !PP994.some(function(o){ return Math.abs((w.ax === "x" ? o.x : o.y) - w.a) <= 1 && Math.abs((w.ax === "x" ? o.y : o.x) - w.c) <= 1; })) tl += (t - lo) / 2000;
          N += (w.ext ? LD.wExt : LD.wPart) * (w.low ? Math.max(0, w.hq) / 1000 : H2) * tl;   /* CAD-999：腰壁・垂れ壁は壁の高さの分だけ */
          if (bearW.indexOf(w) >= 0) N += LD.roof * tribRoof(w, t) / 1000 * tl; else if (w.ext) N += LD.roof * 0.6 * tl; });
        return N; };
      /* CAD-1211：2階の斜めの外壁の柱が運ぶ重さ。壁（高さ分）＋屋根。屋根は、壁の向きを「軒に効く分（棟と平行の成分）」と「妻に効く分」に分けて数える
         （軒に効く分＝屋根を受ける壁と同じ受け持ち幅、妻に効く分＝外壁の妻側と同じ 0.6m 分） */
      var nOfD = function(q){ var N = 0; G2.forEach(function(g){ var t = dTn(g, q.x, q.y); if (dDs(g, q.x, q.y) > 1.5 || t < -1 || t > g.L + 1) return;
          var lo = 0, hi = g.L; PP994.forEach(function(o){ if (o === q || dDs(g, o.x, o.y) > 1.5) return; var t2 = dTn(g, o.x, o.y); if (t2 < -1 || t2 > g.L + 1) return; if (t2 < t - 1 && t2 > lo) lo = t2; if (t2 > t + 1 && t2 < hi) hi = t2; });
          var tl = ((t - lo) / 2 + (hi - t) / 2) / 1000, al = Math.abs(bearAx === "x" ? g.ux : g.uy), cr = Math.abs(bearAx === "x" ? g.uy : g.ux), cc = bearAx === "x" ? q.y : q.x, tt = bearAx === "x" ? q.x : q.y, prev = null, next = null;
          bearW.forEach(function(v){ if (tt < v.a - 1 || tt > v.b + 1) return; if (v.c < cc - 1 && (prev === null || v.c > prev)) prev = v.c; if (v.c > cc + 1 && (next === null || v.c < next)) next = v.c; });
          var trib = (prev === null ? noki : (cc - prev) / 2) + (next === null ? noki : (next - cc) / 2);
          N += LD.wExt * H2 * tl + LD.roof * (al * trib / 1000 + cr * 0.6) * tl; });
        return N; };
      P2.forEach(function(q){ q.N = nOf994(q) + (G2.length ? nOfD(q) : 0); addPoint(q.x, q.y, q.N, q.N); });
      /* CAD-994：戸袋の中で抜いた柱に来ていた重さ（壁・屋根）を、開口の上の梁（となりの柱から柱）に乗せて大きさを計算。反力は両端の柱へ */
      out.obeam = [];
      HG.forEach(function(h){ var N = nOf994(h), L = Math.hypot(h.B.x - h.A.x, h.B.y - h.A.y), a = Math.hypot(h.x - h.A.x, h.y - h.A.y); if (!(L > 1)) return;
        var n = Math.max(1, Math.round(L / 113.75)), pl = [{a: a, P: N * 1000, Pd: N * 1000}]; for (var i = 0; i < n; i++) pl.push({a: (i + 0.5) * L / n, P: LD.self * L / n, Pd: LD.self * L / n});
        /* 当たる壁が屋根を受ける壁（その上に桁が乗る）なら、受ける梁は掛かる桁より小さくできない（蟻掛けの仕口。小梁→梁と同じ決まり）＝ 105×桁の高さ以上 */
        var vt = Math.abs(h.A.x - h.B.x) < 1, brg = bearW.some(function(w){ if (w.ax !== (vt ? "x" : "y")) return false; var c = vt ? h.y : h.x, t = vt ? h.x : h.y; return Math.abs(w.c - c) <= 1 && t >= w.a - 1 && t <= w.b + 1; });
        var cal = beamCalc(L, pl), need = needH(L, cal, MT, false, brg ? Math.max(105, +S.hari || 180) : 105);
        addPoint(h.A.x, h.A.y, cal.RA / 1000, cal.RAd / 1000); addPoint(h.B.x, h.B.y, cal.RB / 1000, cal.RBd / 1000);
        out.obeam.push({ax: h.A.x, ay: h.A.y, bx: h.B.x, by: h.B.y, len: L, h: need.h, N: N, at: a, over: !!need.over, cat: h.cat});
        if (need.over) out.warn.push({lv: 2, t: "戸袋の上の梁が大きくなりすぎます（" + Math.round(L) + "mm）：戸袋の向きを変えるか、当たる壁の位置を直してください", p: [h.x, h.y]}); });
      /* 小梁：自分の大きさ（曲げは積載1.8・たわみは1.3）と、両端の反力（大梁用の積載1.3）を受ける梁へ */
      J.forEach(function(q){ var n = Math.max(1, Math.round(q.len / 113.75)), pl = []; for (var i = 0; i < n; i++) pl.push({a: (i + 0.5) * q.len / n, P: (LD.fJ * 0.91 + LD.self) * q.len / n, Pd: (LD.fG * 0.91 + LD.self) * q.len / n});
        q.cal = beamCalc(q.len, pl); q.need = needH(q.len, q.cal, MT, true, 0); q.h = q.need.h; var R = (LD.fG * 0.91 + LD.self) * q.len / 2 / 1000, A = mid(dir, q.c, q.a), B = mid(dir, q.c, q.b);
        addPoint(A[0], A[1], R, R, q.h); addPoint(B[0], B[1], R, R, q.h); });
      /* 梁の自重と、小梁と平行な梁が受ける床（片側455ずつ） */
      DL.forEach(function(L){ L.spans.forEach(function(sp){ var n = Math.max(1, Math.round(sp.len / 113.75)); for (var i = 0; i < n; i++) sp.pl.push({a: (i + 0.5) * sp.len / n, P: LD.self * sp.len / n, Pd: LD.self * sp.len / n}); }); });   /* CAD-1211：斜めの梁の自重（床は、当たる小梁・梁の反力で入る） */
      lines().forEach(function(L){ L.spans.forEach(function(sp){ var m = mid(L.ax, L.c, (sp.a + sp.b) / 2), w = LD.self;
          if (L.ax === dir){ var s1 = L.ax === "x" ? inPoly(P2poly, m[0], m[1] - 228) : inPoly(P2poly, m[0] - 228, m[1]), s2 = L.ax === "x" ? inPoly(P2poly, m[0], m[1] + 228) : inPoly(P2poly, m[0] + 228, m[1]); w += LD.fG * 0.455 * ((s1 ? 1 : 0) + (s2 ? 1 : 0)); }
          var n = Math.max(1, Math.round(sp.len / 113.75)); for (var i = 0; i < n; i++) sp.pl.push({a: (i + 0.5) * sp.len / n, P: w * sp.len / n, Pd: w * sp.len / n}); }); });
      /* 掛かる梁 → 受ける梁 の順に計算 */
      var all = []; linesAll().forEach(function(L){ L.spans.forEach(function(sp){ all.push(sp); }); });
      all.forEach(function(sp){ [["a", sp.na], ["b", sp.nb]].forEach(function(e){ var n = e[1]; if (n.col) return; var C = n.car[sp.L.ax]; if (!C) return; var U = spanAt(C, tOn(C, n)); if (U) U.kids.push({sp: sp, end: e[0], t: tOn(C, n) - U.a}); else sp["col" + e[0]] = true; }); });
      var minRole = {dosa: 150}, done = 0;
      var calcSpan = function(sp, force){ if (sp.done) return; if (!force && sp.kids.some(function(k){ return !k.sp.done; })) return;
        sp.kids.forEach(function(k){ if (!k.sp.done) return; var c = k.sp.cal; sp.pl.push({a: k.t, P: k.end === "a" ? c.RA : c.RB, Pd: k.end === "a" ? c.RAd : c.RBd}); sp.minH = Math.max(sp.minH, k.sp.h); });
        var m = (sp.a + sp.b) / 2, w1 = wallAt(W1b, sp.L.ax, sp.L.c, m, 2), w2 = wallAt(W2, sp.L.ax, sp.L.c, m, 2);
        sp.role = w1 && w1.w.ext ? "dosa" : (w2 && w2.w.ext) ? "dosa" : w1 ? "maji" : w2 ? "uke2" : "uke"; sp.open1 = !!(w1 && !w1.solid); sp.w2 = !!w2;
        if (sp.L.ax === "d"){ sp.role = "dosa"; sp.w2 = !!sp.L.w2; var pm1211 = dPt(sp.L, m); sp.open1 = !!sp.L.g1 && !solidD1(pm1211[0], pm1211[1]); }   /* CAD-1211：斜めの外壁の上＝胴差 */
        sp.hung = !sp.na.col || !sp.nb.col; sp.cal = beamCalc(sp.len, sp.pl); sp.ko = !!(w2 && w2.w && w2.w.ko); sp.need = needH(sp.len, sp.cal, sp.role === "dosa" ? MTk : MT, sp.hung, Math.max(sp.minH, minRole[sp.role] || 0, sp.ko ? 150 : 0));   /* CAD-1000（翔伍 12/08「ここは腰壁のホゾがあるから」＝綾羅木の実物 105×150）：上に腰壁が乗る床梁は、腰壁の柱のほぞを受けるので150以上 */ sp.h = sp.need.h; sp.done = true; done++;
        if (sp.na.col) addColN(sp.na.x, sp.na.y, sp.cal.RA / 1000); if (sp.nb.col) addColN(sp.nb.x, sp.nb.y, sp.cal.RB / 1000);
        [["a", sp.na, sp.cal.RA], ["b", sp.nb, sp.cal.RB]].forEach(function(e){ if (e[1].col) return; var R = e[2] / 1000; if (R > 8) out.joint.push({x: e[1].x, y: e[1].y, R: R, kind: R > 20 ? "col" : "kana"});
          if (R > 20) out.warn.push({lv: 2, t: "梁が梁に掛かる所の力が大きすぎます（約" + Math.round(R) + "kN）：この下（1階）に柱を足してください", p: [e[1].x, e[1].y]}); });
        if (sp.need.over) out.warn.push({lv: 2, t: "梁が大きくなりすぎます（" + Math.round(sp.len) + "mm・105×450でも足りない）：下に柱か壁を足すか、材料を強くしてください", p: midL(sp.L, m)}); };
      for (var g3 = 0; g3 < 60 && done < all.length; g3++){ var before = done; all.forEach(function(sp){ calcSpan(sp, false); }); if (done === before){ all.forEach(function(sp){ calcSpan(sp, true); }); out.warn.push({lv: 1, t: "梁の掛け方が輪になっています（受ける順が決まらない所があります）", p: null}); } }
      out.lines = lines().map(function(L){ return {ax: L.ax, c: L.c, iv: L.iv, ext: L.segs.filter(function(g){ return g.ext || g.gird; }).map(function(g){ return {a: g.a, b: g.b, why: g.ext || "受け梁"}; }),
        spans: L.spans.map(function(sp){ return {a: sp.a, b: sp.b, len: sp.len, h: sp.h, role: sp.role, hung: sp.hung, hA: !sp.na.col, hB: !sp.nb.col, open1: sp.open1, w2: sp.w2, rb: sp.need.rb, rs: sp.need.rs, rd: sp.need.rd, over: !!sp.need.over, M: sp.cal.M / 1e6, V: sp.cal.V / 1000, nk: sp.kids.length, mk: sp.minH}; })}; });
      var RK = {dosa: 3, uke2: 2, uke: 1, maji: 0}, JP = 400 * 240;
      linesAll().forEach(function(L){ L.pcs = []; var seq = [];
        var flush = function(){ if (!seq.length) return; var n = seq.length, pos = [seq[0].a].concat(seq.map(function(sp){ return sp.b; })), best = [0], prev = [-1];
          for (var j = 1; j <= n; j++){ best[j] = Infinity; for (var i = j - 1; i >= 0; i--){ var len = pos[j] - pos[i]; if (len > 4000 + 1 && j - i > 1) break;
              /* CAD-1220：継ぐ所の継ぎしろ（150）と、端を斜めに切る分（sk）も入れて、4m材に入る長さで切る（前は長さだけ見ていて、3,851〜4,000 の材に継ぎしろを足すと 4m を超えた）。
                 1スパン（j - i === 1）は、途中で切れないので そのまま通す（下で「1本物」の注意を出す） */
              if (j - i > 1 && Math.round(len + (i > 0 ? 150 : 0) + (DL.length && L.ax !== "d" ? skOf(L.ax, L.c, pos[i], pos[j]) : 0)) > 4000) continue;
              var mh = 0; for (var k = i; k < j; k++) mh = Math.max(mh, seq[k].h); var c = best[i] + len * mh + (i > 0 ? JP : 0); if (c < best[j] - 1e-6){ best[j] = c; prev[j] = i; } } }
          var cuts = []; for (var j2 = n; j2 > 0; j2 = prev[j2]) cuts.unshift([prev[j2], j2]);
          cuts.forEach(function(cu){ var mh = 0, role = "maji", hung = false; for (var k = cu[0]; k < cu[1]; k++){ mh = Math.max(mh, seq[k].h); if (RK[seq[k].role] > RK[role]) role = seq[k].role; }
            L.pcs.push({a: pos[cu[0]], b: pos[cu[1]], len: pos[cu[1]] - pos[cu[0]], h: mh, role: role, jointA: cu[0] > 0, hA: cu[0] === 0 && !seq[0].na.col, hB: cu[1] === n && !seq[n - 1].nb.col}); });
          seq = []; };
        L.spans.forEach(function(sp, i){ var pv = L.spans[i - 1]; if (pv && (Math.abs(pv.b - sp.a) > 1 || !sp.na.col)) flush(); seq.push(sp); }); flush(); });
      out.lines.forEach(function(o, i){ o.pcs = lines()[i].pcs; });
      /* CAD-1211：斜めの梁（胴差）を出す。A→B の線の上の位置。端が斜めの梁に当たる縦横の梁・小梁には、斜めに切る分（sk）を付ける */
      out.linesD = DL.map(function(L){ return {ax: "d", A: [L.A[0], L.A[1]], B: dPt(L, L.L), L: L.L, ux: L.ux, uy: L.uy, iv: L.iv, w1: !!L.w1, w2: !!L.w2, pcs: L.pcs,
        spans: L.spans.map(function(sp){ return {a: sp.a, b: sp.b, len: sp.len, h: sp.h, role: sp.role, hung: sp.hung, hA: !sp.na.col, hB: !sp.nb.col, open1: sp.open1, w2: sp.w2, rb: sp.need.rb, rs: sp.need.rs, rd: sp.need.rd, over: !!sp.need.over, M: sp.cal.M / 1e6, V: sp.cal.V / 1000, nk: sp.kids.length, mk: sp.minH}; })}; });
      if (DL.length) lines().forEach(function(L){ (L.pcs || []).forEach(function(pc){ var s = skOf(L.ax, L.c, pc.a, pc.b); if (s) pc.sk = s; }); });
      out.joists = J.map(function(q){ var o = {ax: q.ax, c: q.c, a: q.a, b: q.b, len: q.len, h: q.h}, s = DL.length ? skOf(q.ax, q.c, q.a, q.b) : 0; if (s) o.sk = s; return o; }); out.holes = STH.slice();   /* CAD-993：階段の穴（2階床伏図に×で描く） */
      /* CAD-1220（翔伍 12/26「なおして」）：4m材に入らない2階の床梁・小梁（下に柱も壁も無い1スパン。途中で継げない）。
         前は、注意も出さずに見積で「4m以下の材を継ぐ」にしていた＝支えの無い所で継ぐ事になっていた（小屋梁は CAD-897 から 1本物＝6m材の注意が出る）。
         ・継ぎしろを入れて 4m を超え 6m 以内 → 1本物（6m材）で見積もり、知らせる（lv1）　・6m を超える → 6m材でも届かない。下に柱か壁が要る（lv2） */
      (function(){ var lg = null, ov = null, see = function(need, len, h, p){ if (need <= 4000) return; if (need > 6000){ if (!ov || len > ov.len) ov = {len: len, h: h, p: p}; } else if (!lg || len > lg.len) lg = {len: len, h: h, p: p}; };   /* need は mm に丸めた数（見積の lum と同じ境目：4000 まで＝4m材、6000 まで＝6m材） */
        linesAll().forEach(function(L){ (L.pcs || []).forEach(function(pc){ pc.need = Math.round(pc.len + (pc.sk || 0) + (pc.jointA ? 150 : 0)); if (pc.need > 4000) pc.long = true; see(pc.need, pc.len, pc.h, midL(L, (pc.a + pc.b) / 2)); }); });
        out.joists.forEach(function(q){ var need = Math.round(q.len + (q.sk || 0)); if (need > 4000) q.long = true; see(need, q.len, q.h, q.ax === "x" ? [(q.a + q.b) / 2, q.c] : [q.c, (q.a + q.b) / 2]); });
        var mmOf = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
        if (ov) out.warn.push({lv: 2, t: "2階の床の梁が " + mmOf(ov.len) + "mm 飛んでいて、6m材でも届きません：その下（1階）に、柱か壁を足してください", p: ov.p});
        if (lg) out.warn.push({lv: 1, t: "2階の床の梁が いちばん長い所で " + mmOf(lg.len) + "mm 飛んでいます（105×" + lg.h + (lg.len <= 4000 ? "。継ぎしろを入れると4m材に入りません" : "") + "）：途中で継げないので、4mを超える1本物（6m材）で見ています。その下（1階）に柱か壁を足すと、4m材で掛けられます", p: lg.p}); })();
      /* CAD-992（翔伍 12/08「2階床の小繋は？剛床どうやって止めるつもりなん？」）：2階の剛床（合板24・28）の長い辺を受ける小つなぎ。
         1階の田の字と同じく、小梁と直交に910ごと、梁・小梁と小梁の間（a・b＝梁の面から面）。同じ向きの梁がある所と、階段の穴（1階の階段の上）には入れない。天は梁とそろえる */
      out.ko = (function(){ var kd = dir === "x" ? "y" : "x", res = [];
        pieces(kd).forEach(function(q){ var cuts = [q.a, q.b];
          J.forEach(function(j){ if (j.c > q.a + 1 && j.c < q.b - 1 && q.c >= j.a - 1 && q.c <= j.b + 1) cuts.push(j.c); }); cuts.sort(function(a, b){ return a - b; });
          for (var k = 0; k + 1 < cuts.length; k++){ var a2 = cuts[k] + 52.5, b2 = cuts[k + 1] - 52.5; if (b2 - a2 < 150) continue; var m = mid(kd, q.c, (a2 + b2) / 2);
            if (inHole(m[0], m[1])) continue;
            res.push({ax: kd, c: q.c, a: a2, b: b2, len: b2 - a2}); } });
        return res; })();
      var wOut = function(w){ return {fl: w.fl, ax: w.ax, c: w.c, a: w.a, b: w.b, ext: w.ext, ops: w.ops, bear: w.bear !== false, cand: !!w.cand, bwhy: w.bwhy || null}; };
      out.w1 = W1.map(wOut); out.w2 = W2.map(wOut); out.colN = colN; out.p1 = P1; out.p2 = P2.concat(P2d1218);
      out.bear = W1.filter(function(w){ return !w.ext && !w.per && w.bear; }).map(function(w){ return {id: w.id, ax: w.ax, c: w.c, a: w.a, b: w.b, why: w.bwhy || "梁を受ける柱"}; });
      out.light = W1.filter(function(w){ return w.cand && !w.bear; }).map(function(w){ return {id: w.id, ax: w.ax, c: w.c, a: w.a, b: w.b}; });
      out.ok = true;
    } catch(e){ out.err = String(e && e.stack || e); }
    return out;
  }
  var SIGK = ["edges", "po", "house", "noWall", "parts2D", "sashes", "wallLines"];
  /* CAD-1198：家の「数える向き」（MUKI1198）。1階の形・部屋の名前などから決める＝どの階を見ていても同じ。
     継ぎ目・小屋梁・基礎の割り方・人通口で「同じ良さ」の時にどちらを取るかを、画面の左・上でなく、この向きで決める（鏡に映して描いた家も同じ見積になる） */
  var MKC = null;
  function rnd1198(v, f){ return f < 0 ? -Math.round(-v) : Math.round(v); }   /* 半端の丸め：向きが逆の時は、鏡に映した丸め方（MUKI1198.round と同じ） */
  function muki(){
    var one = {fx: 1, fy: 1};
    try {
      if (!window.MUKI1198 || typeof S === "undefined" || S.mode !== "zo") return one;
      var sn = pure(1) || S, key = JSON.stringify([SIGK.map(function(k){ return sn[k]; }), sn.roomNames || 0, sn.tenken || 0, sn.lights || 0, S.roof || "", S.high || "", S.modul || ""]);
      if (MKC && MKC.key === key) return MKC.val;
      var R1 = raw(1), hs = ""; try { hs = withSnap(pure(1), function(){ return houseSide(); }) || ""; } catch(e){ hs = ""; }
      var v = MUKI1198.ofRuns(R1.runs, {high: S.roof === "kata" ? (S.high === "auto" || !S.high ? (hs || "U") : S.high) : "", house: hs, roomNames: sn.roomNames, tenken: sn.tenken, lights: sn.lights});
      MKC = {key: key, val: v}; return v;
    } catch(e){ return one; }
  }
  function sig(){ try { var f = function(fl){ var sn = pure(fl) || S, o = {}; SIGK.forEach(function(k){ o[k] = sn[k]; }); return o; }, multi = Array.isArray(S.fl) && S.fl.length > 1;
      return JSON.stringify([f(1), multi ? f(2) : 0, S.hariMat || "", S.hariGrade || "", S.sp && S.sp.keta, S.sp && S.sp.yukabari, S.roofW || "", S.gaiheki || "", S.roof || "", S.k || 0, S.noki || 0, S.kobariDir || "", S.mode, S.colP, S.colPe, S.colPi, S.modul, S.floors, S.ch, S.ch2, S.fuko, S.tr || "", S.suji || "", S.sujiN == null ? "" : S.sujiN, S.braces406 || 0, S.braces406f2 || 0, S.dosa || 0, S.shoene458, S.solar, S.softGround, S.gaiheki || "", S.jitai || 0, S.windC, S.join490 || "", S.kisoNew, S.kisoType || "", S.floor || "", S.floorKoho || "", S.obikiDir || "", (function(){ var sn = pure(1) || S; return [sn.zones || 0, (sn.tatami || []).filter(function(t){ return t && t.fk === "flDoma"; }), (sn.roomNames || []).map(function(q){ return q && [q.name, q.p]; }), (sn.tenken || []).filter(function(o){ return o && /^(yukaten|floor|yukashu|senmen|senpan|kitchen)$/.test(o.k); }).map(function(o){ return [o.k, o.x, o.y]; })]; })()]); } catch(e){ return "ERR" + Math.random(); } }
  function score(r){ if (!r.ok) return [9, 0, 0, 0, 0]; var mh = 0, vol = 0; r.lines.concat(r.linesD || []).forEach(function(L){ L.spans.forEach(function(sp){ mh = Math.max(mh, sp.h); vol += sp.len * sp.h; }); }); r.joists.forEach(function(q){ mh = Math.max(mh, q.h); vol += q.len * q.h; });
    return [0, r.warn.filter(function(w){ return w.lv === 2; }).length, r.joint.filter(function(j){ return j.kind === "col"; }).length, mh, Math.round(vol / 1e4)]; }
  /* CAD-897：1方向ぶんを解く。
     ①物差し：間仕切りを全部「受ける壁」にして組む（前の版と同じ組み方）。
     ②受けない壁を外して組む。外したせいで「梁が納まらない・大きすぎる・受ける物が無い」が物差しより増えた時だけ、
       いちばん効く間仕切りを1つずつ「受ける壁」に戻す（戻した壁の下には基礎を通す）。
     ③基礎を仮に引いてみて、受けない壁の下にちょうど立ち上がり（ますを割る線・つなぎ）が通った時は、その壁も受ける壁にする（基礎があるなら使う）。 */
  function run1(d, bm){ FORCE = d; BM = bm; try { return build1(); } finally { FORCE = null; BM = null; } }
  function maxH(r){ var mh = 0; r.lines.concat(r.linesD || []).forEach(function(L){ L.spans.forEach(function(sp){ mh = Math.max(mh, sp.h); }); }); r.joists.forEach(function(q){ mh = Math.max(mh, q.h); }); return mh; }
  function lv2n(r){ return r.warn.filter(function(w){ return w.lv === 2; }).length; }
  function colJ(r){ return r.joint.filter(function(j){ return j.kind === "col"; }).length; }
  function fitH(){ try { var RF = roof(), ch = +S.ch || 2400, dosa = +S.dosa || 240; return dosa + Math.max(0, (RF.Lc || (ch + 140)) - ch - 40) - 50; } catch(e){ return 240; } }
  function solveDir(d){
    var r0 = run1(d, {all: true, promo: {}}); if (!r0.two || !r0.ok || !r0.cand || !r0.cand.length) return r0;
    var promo = {}, r = run1(d, {all: false, promo: promo}); if (!r.ok) return r0;
    var lim = Math.max(maxH(r0), fitH()), b0 = [lv2n(r0), colJ(r0)], bad = function(t){ return !t.ok || lv2n(t) > b0[0] || colJ(t) > b0[1] || maxH(t) > lim + 0.5; };
    var sc = function(t){ return !t.ok ? [9, 0, 0, 0] : [Math.max(0, lv2n(t) - b0[0]), Math.max(0, colJ(t) - b0[1]), Math.max(0, maxH(t) - lim), t.bear.reduce(function(m, w){ return m + w.b - w.a; }, 0)]; };
    var why = {};
    for (var g = 0; g < 24 && bad(r); g++){ var left = r.cand.filter(function(id){ return !promo[id]; }); if (!left.length) break; var best = null;
      left.forEach(function(id){ promo[id] = 1; var t = run1(d, {all: false, promo: promo}), s = sc(t); delete promo[id]; var lt = false; if (best){ for (var i = 0; i < 4; i++){ if (s[i] < best.s[i] - 1e-6){ lt = true; break; } if (s[i] > best.s[i] + 1e-6) break; } } if (!best || lt) best = {id: id, s: s, r: t}; });
      promo[best.id] = 1; why[best.id] = "梁"; r = best.r; }
    if (bad(r)) return r0;
    /* ③ 基礎があるなら使う */
    for (var g2 = 0; g2 < 4 && r.light && r.light.length; g2++){ var Q = null; PROV = r; try { Q = kiso1(pureS1(), r); } catch(e){ Q = null; } finally { PROV = null; } if (!Q || !Q.ok) break;
      var free = r.light.filter(function(w){ var len = w.b - w.a, cov = 0; Q.rises.forEach(function(q){ if (q.ax === w.ax && Math.abs(q.c - w.c) <= 2) cov += Math.max(0, Math.min(q.b, w.b) - Math.max(q.a, w.a)); }); return len > 1 && cov >= len - 2; });
      if (!free.length) break; free.forEach(function(w){ promo[w.id] = 1; why[w.id] = "基礎"; }); var t2 = run1(d, {all: false, promo: promo}); if (!t2.ok || bad(t2)){ free.forEach(function(w){ delete promo[w.id]; }); break; } r = t2; }
    r.bear.forEach(function(w){ if (why[w.id] === "基礎") w.why = "基礎の線の上"; });
    return r;
  }
  function build(){
    var key = sig(); if (CACHE && CACHE.key === key) return CACHE.val;
    var fx = (S.kobariDir === "x" || S.kobariDir === "y") ? S.kobariDir : null, best = null; TWC = null; INB++;
    try { (fx ? [fx] : ["x", "y"]).forEach(function(d){ var r = solveDir(d); if (!r.two){ best = best || r; return; } r.score = score(r); var b = best && best.score; if (!b){ best = r; return; } for (var i = 0; i < 5; i++){ if (r.score[i] < b[i]){ best = r; break; } if (r.score[i] > b[i]) break; } }); } finally { TWC = null; INB--; }
    CACHE = {key: key, val: best}; return best;
  }
  /* ---------- 図面：2階床伏図（伏図の枠 fr の中に描く。H＝伏図の部品 band・line・r2） ---------- */
  var STDH = {dosa: 150, other: 105};
  function fs2(fr, b, H){
    var K = build(), g = "", r2 = H.r2 || function(v){ return Math.round(v * 100) / 100; };
    if (!K || !K.ok) return {g: "", legend: "2階床伏図：2階の床の骨組みを組めませんでした。"};
    var pt = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; }, boxes = [];
    /* 字は梁の横（家の内側）に置く。柱の印・金物の印・ほかの字に重ならない所を探す */
    var hcol = Math.max(2.6, 105 * fr.s / 2 + 0.8) + 0.6;
    K.p1.forEach(function(p){ if (p.bear === false || !inPoly(K.poly2, p.x, p.y)) return; var c = fr.P([p.x, p.y]); boxes.push([c[0] - hcol, c[1] - hcol, c[0] + hcol, c[1] + hcol]); });
    K.p2.forEach(function(q){ if (q.sup !== "col" && !q.dgp){ var c = fr.P([q.x, q.y]); boxes.push([c[0] - hcol, c[1] - hcol, c[0] + hcol, c[1] + hcol]); } });
    K.joint.forEach(function(j){ var c = fr.P([j.x, j.y]); boxes.push([c[0] - 5.4, c[1] - 5.4, c[0] + 5.4, c[1] + 5.4]); });
    var label = function(ax, c, a, bb2, text, fs, must, onLine){ var A = fr.P(pt(ax, c, a)), B = fr.P(pt(ax, c, bb2)), len = Math.hypot(B[0] - A[0], B[1] - A[1]), w = text.length * fs * 0.56 + 3, h = fs + 1.6; if (len < w * 0.9 && !must) return "";
      var m0 = pt(ax, c, (a + bb2) / 2), inP = ax === "x" ? inPoly(K.poly2, m0[0], m0[1] + 250) : inPoly(K.poly2, m0[0] + 250, m0[1]), off = onLine ? 0 : (h / 2 + 2.6), sides = onLine ? [0] : (inP ? [1, -1] : [-1, 1]), tries = [0.5, 0.32, 0.68, 0.2, 0.8], pos = null;
      for (var si = 0; si < sides.length && !pos; si++) for (var i = 0; i < tries.length; i++){ var mx = A[0] + (B[0] - A[0]) * tries[i] + (ax === "y" ? sides[si] * off : 0), my = A[1] + (B[1] - A[1]) * tries[i] + (ax === "x" ? sides[si] * off : 0);
          var bx = ax === "x" ? [mx - w / 2, my - h / 2, mx + w / 2, my + h / 2] : [mx - h / 2, my - w / 2, mx + h / 2, my + w / 2];
          if (bx[0] < 2 || bx[1] < 2) continue;
          if (!boxes.some(function(q){ return bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1]; })){ pos = [mx, my, bx]; break; } }
      if (!pos){ if (!must) return ""; var mx2 = (A[0] + B[0]) / 2 + (ax === "y" ? sides[0] * off : 0), my2 = (A[1] + B[1]) / 2 + (ax === "x" ? sides[0] * off : 0); pos = [mx2, my2, [0, 0, 0, 0]]; }
      boxes.push(pos[2]); return "<text class=\"fsSize\" x=\"" + r2(pos[0]) + "\" y=\"" + r2(pos[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:" + fs + "px;font-weight:700;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2.2px\"" + (ax === "y" ? " transform=\"rotate(-90 " + r2(pos[0]) + " " + r2(pos[1]) + ")\"" : "") + ">" + text + "</text>"; };
    /* 小梁（細い線） */
    K.joists.forEach(function(q){ g += H.line(fr, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), "fsKobari", "#111", 0.7); });
    (K.ko || []).forEach(function(q){ g += H.line(fr, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), "fsKotsunagi", "#111", 0.5); });   /* CAD-992：2階床の小つなぎ（細い1本線） */
    (K.holes || []).forEach(function(h){ g += H.line(fr, [h[0], h[1]], [h[2], h[3]], "fsKotsunagi", "#111", 0.4) + H.line(fr, [h[0], h[3]], [h[2], h[1]], "fsKotsunagi", "#111", 0.4); });   /* CAD-993：階段の穴（床の無い所）は×（実物の伏図の書き方） */
    /* 梁（2本線の帯）。1本ずつ。継ぎ目は短い線 */
    var txt = "", big = [];
    K.lines.forEach(function(L){ (L.pcs || []).forEach(function(p){ g += H.band(fr, pt(L.ax, L.c, p.a), pt(L.ax, L.c, p.b), 105, "fsHari2");
        if (p.jointA){ var c0 = fr.P(pt(L.ax, L.c, p.a + 150)), d = 4.2; g += L.ax === "x" ? "<line x1=\"" + r2(c0[0]) + "\" y1=\"" + r2(c0[1] - d) + "\" x2=\"" + r2(c0[0]) + "\" y2=\"" + r2(c0[1] + d) + "\" stroke=\"#111\" stroke-width=\"0.9\"/>" : "<line x1=\"" + r2(c0[0] - d) + "\" y1=\"" + r2(c0[1]) + "\" x2=\"" + r2(c0[0] + d) + "\" y2=\"" + r2(c0[1]) + "\" stroke=\"#111\" stroke-width=\"0.9\"/>"; }
        var std = p.role === "dosa" ? STDH.dosa : STDH.other; if (p.h !== std) big.push({L: L, p: p}); }); });
    big.sort(function(u, v){ return v.p.h - u.p.h; }).forEach(function(o){ txt += label(o.L.ax, o.L.c, o.p.a, o.p.b, "105×" + o.p.h, 7.4, true, false); });
    /* CAD-1211：斜めの外壁の上の胴差（K.linesD）。帯は壁の向き。大きさの字（150 でない時）は、壁に沿って家の内側に書く */
    (K.linesD || []).forEach(function(L){ var at = function(t){ return [L.A[0] + L.ux * t, L.A[1] + L.uy * t]; }, nx = -L.uy, ny = L.ux, ang = Math.atan2(L.uy, L.ux) * 180 / Math.PI; if (ang > 90 || ang <= -90) ang += 180;
      (L.pcs || []).forEach(function(p){ g += H.band(fr, at(p.a), at(p.b), 105, "fsHari2");
        if (p.jointA){ var c0 = fr.P(at(p.a + 150)), d = 4.2; g += "<line x1=\"" + r2(c0[0] - nx * d) + "\" y1=\"" + r2(c0[1] - ny * d) + "\" x2=\"" + r2(c0[0] + nx * d) + "\" y2=\"" + r2(c0[1] + ny * d) + "\" stroke=\"#111\" stroke-width=\"0.9\"/>"; }
        if (p.h === STDH.dosa) return; var text = "105×" + p.h, fs = 7.4, w = text.length * fs * 0.56 + 3, h = fs + 1.6, m0 = at((p.a + p.b) / 2), sg = inPoly(K.poly2, m0[0] + nx * 250, m0[1] + ny * 250) ? 1 : -1, off = h / 2 + 2.6 + 105 * fr.s / 2, pos = null;
        [0.5, 0.32, 0.68, 0.2, 0.8].some(function(f){ var c = fr.P(at(p.a + (p.b - p.a) * f)), mx = c[0] + nx * sg * off, my = c[1] + ny * sg * off, hw = (Math.abs(L.ux) * w + Math.abs(L.uy) * h) / 2, hh = (Math.abs(L.uy) * w + Math.abs(L.ux) * h) / 2, bx = [mx - hw, my - hh, mx + hw, my + hh];
          if (boxes.some(function(q){ return bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1]; })) return false; pos = [mx, my, bx]; return true; });
        if (!pos){ var c1 = fr.P(m0); pos = [c1[0] + nx * sg * off, c1[1] + ny * sg * off, [0, 0, 0, 0]]; }
        boxes.push(pos[2]); txt += "<text class=\"fsSize\" x=\"" + r2(pos[0]) + "\" y=\"" + r2(pos[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:" + fs + "px;font-weight:700;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2.2px\" transform=\"rotate(" + r2(ang) + " " + r2(pos[0]) + " " + r2(pos[1]) + ")\">" + text + "</text>"; }); });
    var seen = {}; K.joists.forEach(function(q){ var k = q.h + "|" + Math.round(q.len); if (seen[k] || q.h === STDH.other) return; var t = label(q.ax, q.c, q.a, q.b, "105×" + q.h, 6.6, false, true); if (t){ seen[k] = 1; txt += t; } });
    /* 柱：1階の柱＝☒。2階の柱で、真下に1階の柱が無い物（梁の上に立つ）＝□ */
    var sqX = function(x, y, cross){ var c = fr.P([x, y]), h = Math.max(2.6, 105 * fr.s / 2 + 0.8); return "<rect class=\"" + (cross ? "fsPost1" : "fsPost2") + "\" x=\"" + r2(c[0] - h) + "\" y=\"" + r2(c[1] - h) + "\" width=\"" + r2(h * 2) + "\" height=\"" + r2(h * 2) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"" + (cross ? 0.8 : 1.1) + "\"/>" + (cross ? "<path d=\"M" + r2(c[0] - h) + " " + r2(c[1] - h) + "l" + r2(h * 2) + " " + r2(h * 2) + "m0 " + r2(-h * 2) + "l" + r2(-h * 2) + " " + r2(h * 2) + "\" stroke=\"#111\" stroke-width=\"0.6\"/>" : ""); };
    K.p1.forEach(function(p){ if (p.bear !== false && inPoly(K.poly2, p.x, p.y)) g += sqX(p.x, p.y, true); });
    K.p2.forEach(function(q){ if (q.sup !== "col" && !q.dgp) g += sqX(q.x, q.y, false); });   /* CAD-1218：斜めの間仕切りの柱（床の上）は描かない */
    /* 梁受け金物（掛かる力が大きい所）＝◎ */
    K.joint.forEach(function(j){ var c = fr.P([j.x, j.y]); g += "<circle class=\"fsUke\" cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"4.6\" fill=\"none\" stroke=\"#111\" stroke-width=\"1\"/><circle cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"1.5\" fill=\"#111\"/>"; });
    g += txt;
    var n2 = K.p2.filter(function(q){ return q.sup !== "col" && !q.dgp; }).length;
    return {g: g, legend: "2階床伏図：梁は、壁の位置から自動で組み、乗る重さ（屋根・2階の壁・床）を1本ずつ足して大きさを決めています。2階の壁の下には必ず梁があります。□は梁の上に立つ2階の柱（" + n2 + "本）、☒は" + ((K.light && K.light.length) ? "梁を受ける1階の柱です（重さを受けない間仕切りの柱は描いていません＝梁はその柱なしで持つ大きさ）。" : "1階の柱です。") + (K.add1.length ? "2階の柱の真下などに、1階の柱を " + K.add1.length + " 本足しています。" : "") + (K.joint.length ? "◎は梁受け金物で受ける所です。" : "")};
  }
  function legendRows(){
    var K = build(), rows = []; if (!K || !K.ok) return rows; var hs = {}; K.joists.forEach(function(q){ hs[q.h] = 1; }); var jl = Object.keys(hs).map(Number).sort(function(a, b){ return a - b; });
    rows.push({sw: "band", nm: "胴差", sz: "105×150（基本）"}); rows.push({sw: "band", nm: "梁", sz: "105×105（基本）"});
    rows.push({sw: "line", nm: "小梁 @910", sz: jl.length ? "105×" + (jl.length > 1 ? jl[0] + "〜" + jl[jl.length - 1] : jl[0]) : "—"});
    if (K.ko && K.ko.length) rows.push({sw: "line", nm: "小つなぎ @910", sz: String(S.koSec) === "90" ? "90×90" : String(S.koSec) === "45x60" ? "45×60" : "105×105"});   /* CAD-992 */
    rows.push({sw: "sq", nm: "1階の柱", sz: "105×105"}); rows.push({sw: "sqO", nm: "2階の柱（梁の上）", sz: "105×105"});
    if (K.joint.length) rows.push({sw: "hd", nm: "梁受け金物", sz: K.joint.length + "か所"});
    rows.push({sw: "", nm: "梁の材料", sz: K.mat.nm.replace("（", " ").replace("）", "")});
    return rows;
  }
  function notes(){ var K = build(); if (!K || !K.ok) return [];
    return ((K.light && K.light.length) ? ["梁を受ける1階の柱は、土台＋基礎の上の壁の柱だけ（施行令42条）。ほかの間仕切りの柱は支えに数えていない。"] : []).concat(["梁は壁の位置から組み、乗る重さ（屋根・2階の壁・床）を足して1本ずつ大きさを計算。",
      "見るのは曲げ・せん断・たわみ（変形増大係数2を掛けてスパンの1/300以下。法は1/250）。",
      "字の無い胴差は105×150・梁は105×105。材料：" + K.matK.nm + (K.mat.nm !== K.matK.nm ? "（胴差）・" + K.mat.nm + "（梁）" : "") + "。基準強度は平12建告1452号。"],
      (K.ko && K.ko.length) ? ["小つなぎ（小梁と直交・910ごと）の天は、梁の天とそろえる。"] : []); }   /* CAD-1217：凡例の名前の列に入り切らず、断面の字に重なっていた（見回りの「字の重なり」の借金 S-14）。説明は注記へ */
  /* 柱の配置（framePos）へ：1階に足す柱。渡された壁の並びが「1階」（1階の壁を全部含む）の時だけ返す */
  function extraFor(runs){
    try { if (RAWING || typeof S === "undefined" || S.mode !== "zo") return []; var K = PROV || (INB ? null : build()); if (!K || !K.ok || !K.add1.length || !K._r1) return [];
      var ok = K._r1.every(function(a){ return runs.some(function(r){ return Math.abs(r.ax - a.ax) <= 1 && Math.abs(r.ay - a.ay) <= 1 && Math.abs(r.bx - a.bx) <= 1 && Math.abs(r.by - a.by) <= 1; }); });
      return ok ? K.add1 : []; } catch(e){ return []; }
  }
  /* 見積へ：胴差・2階の床梁（大梁・小梁）を、大きさごとに。長さは1本ずつ（lens）。継ぐ所は150足した長さ（lensJ） */
  var RN = {dosa: ["keta", "胴差"], maji: ["yukabari", "2階床梁"], uke2: ["yukabari", "2階床梁"], uke: ["yukabari", "2階床梁"]};
  function lumber(){
    var K = build(); if (!K || !K.ok) return null; var G = {}, out = [];
    /* CAD-1220：long＝4m材に入らない1スパン（途中で継げない）。別の行（1本物）で見積もる。long＝継ぎしろ込み・longP＝長さ通り（プレカット）。all＝全部の長さ（本数・いちばん長い所の字に使う） */
    var add = function(key, name, h, len, joint, tag, long){ var k = name + "|" + h, g = G[k] || (G[k] = {key: key, name: name, h: h, lens: [], lensJ: [], long: [], longP: [], all: [], tag: {}}); g.all.push(Math.round(len));
      if (long){ g.longP.push(Math.round(len)); g.long.push(Math.round(len + (joint ? 150 : 0))); } else { g.lens.push(Math.round(len)); g.lensJ.push(Math.round(len + (joint ? 150 : 0))); } if (tag) g.tag[tag] = (g.tag[tag] || 0) + 1; };
    K.lines.forEach(function(L){ (L.pcs || []).forEach(function(p){ var rn = RN[p.role] || RN.uke; add(rn[0], rn[1], p.h, p.len + (p.sk || 0), p.jointA, p.role, !!p.long); }); });
    (K.linesD || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ add("keta", "胴差", p.h, p.len, p.jointA, "dosa", !!p.long); }); });   /* CAD-1211：斜めの外壁の上の胴差。sk＝端が斜めの胴差に当たる梁・小梁の、斜めに切る分 */
    K.joists.forEach(function(q){ add("yukabari", "2階床梁（小梁）", q.h, q.len + (q.sk || 0), false, "ko", !!q.long); });
    (K.obeam || []).forEach(function(q){ add("yukabari", "2階 戸袋の上の梁", q.h, q.len, false, "ob"); });   /* CAD-994：戸袋の中の柱を抜いた所。柱から柱まで飛ばす */
    /* CAD-992：2階床の小つなぎ（剛床の合板の長い辺を受ける）。太さは1階と同じ設定 S.koSec */
    var KS992 = String(S.koSec || "105"), kA992 = KS992 === "90" ? 90 : KS992 === "45x60" ? 45 : 105, kB992 = KS992 === "90" ? 90 : KS992 === "45x60" ? 60 : 105;
    if (K.ko && K.ko.length){ var gk = {key: "obiki", name: "2階床 小つなぎ", a: kA992, h: kB992, lens: [], lensJ: [], long: [], longP: [], all: [], tag: {}}; K.ko.forEach(function(q){ gk.lens.push(Math.round(q.len)); gk.lensJ.push(Math.round(q.len)); }); G["2階床 小つなぎ|" + kB992] = gk; }
    Object.keys(G).forEach(function(k){ var g = G[k], n = g.lens.length + g.long.length, mx = Math.max.apply(null, g.all.length ? g.all : g.lens); if (g.name === "2階床 小つなぎ"){ g.spec = (g.a === 45 ? "45×60（60の面を上）" : g.a + "×" + g.h) + "・小梁と直交・910ピッチ・梁と梁の間・" + n + "本（天は梁とそろえる）"; out.push(g); return; } var nm = g.name === "2階 戸袋の上の梁" ? "2階の壁の上・引き戸の戸袋と扉の上を柱から柱まで（中の柱を抜いた所）" : g.name === "胴差" ? "外まわりの壁の上" : g.name === "2階床梁" ? ((g.tag.uke2 || g.tag.uke) ? "2階の壁の下・1階の壁の上" : "1階の間仕切りの上") : "910間隔";
      g.spec = "105×" + g.h + "・" + nm + "・" + n + "本（いちばん長い所 " + mx.toLocaleString("ja-JP") + "）・乗る重さから計算"; out.push(g); });
    var ord = {"胴差": 0, "2階床梁": 1, "2階床梁（小梁）": 2, "2階床 小つなぎ": 3, "2階 戸袋の上の梁": 4}; out.sort(function(a, b){ return (ord[a.name] - ord[b.name]) || (b.h - a.h); });
    var jn = 0; K.lines.concat(K.linesD || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ if (p.jointA) jn++; }); });
    /* CAD-1001（翔伍 12/08 綾羅木の写真「小繋 階段じゃないところも金物ある」「壁はある！しかも壁の角がからむ」）：
       2階の壁が乗る床の材（アプリでは2階の壁の下は床梁。実物の105の小つなぎに当たる）と、階段の穴に面した小つなぎは、両端を羽子板ボルトで留める。外まわりの胴差は数えない */
    var hab = 0; K.lines.forEach(function(L){ (L.pcs || []).forEach(function(pc){ if (pc.role === "dosa") return; if (L.spans.some(function(sp){ return sp.w2 && sp.a >= pc.a - 1 && sp.b <= pc.b + 1; })) hab += 2; }); });
    var habK = 0; (K.ko || []).forEach(function(q){ var m = q.ax === "x" ? [(q.a + q.b) / 2, q.c] : [q.c, (q.a + q.b) / 2]; if ((K.holes || []).some(function(h){ var dx = Math.max(h[0] - m[0], 0, m[0] - h[2]), dy = Math.max(h[1] - m[1], 0, m[1] - h[3]); return Math.hypot(dx, dy) <= 456; })) habK += 2; });
    return {rows: out, hab1001: hab, habK1001: habK, kana: K.joint.filter(function(j){ return j.kind === "kana"; }).length, joints: jn, add1: K.add1.length, mat: K.mat, matK: K.matK};
  }
  /* ====================== ④-1 小屋：屋根を受ける通り（CAD-897） ======================
     前の決まり（intLines406）：梁間を「小屋梁105×180が飛ばせる長さ（約2.3m）」で等分して、その線に「内部の桁・柱・基礎」を通していた。
       壁の無い所にも線が通り、2階建てでは1階と2階に同じ数の「内部の柱」を立てていた（1階の柱は大引の上になる事があった）。
     新しい決まり：
     ・小屋梁は、4m材で掛けられる 3,640（2間）までを1スパンにして、大きさはスパン・屋根の重さ・材料から計算する（S.hari＝いちばん小さい時の大きさ）。
     ・屋根を受ける通りは、いちばん上の階の「棟と平行な壁（長さ1,820以上）」を使う。
       平屋：外まわり・通りどうしの間が 3,640 を超える所だけ、その間にある壁の通り（無ければ 910 の通り）を足す＝要る数だけ。
             通りは今まで通り建物の端から端まで（内部の桁・柱・基礎を通す）。
       2階建て（1階と2階が同じ形）：2階の棟と平行な壁をぜんぶ使う（KOZO の荷重の決まりと同じ）。壁の無い所に線は足さない。
             屋根の重さは「2階の壁の柱 → 2階の床の梁 → 1階の柱」と KOZO が運ぶので、古い「内部の柱（1階と2階の真上）」は出さない。
     ・決められない家（斜めの壁・斜めの辺・1階と2階の形が違う・階ごとに計算する家・新しい基礎の計算を切った家）は、前の決まりのまま。 */
  var KYC = null, SMAX = 3640, LONG1 = 3700, LONG6 = 5700;   /* LONG1：これを超える1スパンは、継ぎしろ（両端150）を入れると4m材に入らない。LONG6：6m材にも入らない（CAD-1220） */
  function samePoly(A, B){ if (!A || !B || A.length !== B.length) return false; return A.every(function(p){ return B.some(function(q){ return Math.abs(p[0] - q[0]) <= 2 && Math.abs(p[1] - q[1]) <= 2; }); }); }
  function mergeIv(segs){ var s = segs.slice().sort(function(a, b){ return a[0] - b[0]; }), iv = []; s.forEach(function(g){ var last = iv[iv.length - 1]; if (last && g[0] <= last[1] + 1) last[1] = Math.max(last[1], g[1]); else iv.push([g[0], g[1]]); }); return iv; }
  function koya(){
    var key; try { key = sig() + "|" + JSON.stringify([S.hari || 0, S.hariP || 0, (S.sp && S.sp.hari) || "", window.__pf775 ? 1 : 0, 985]); } catch(e){ key = "E" + Math.random(); }
    try { var mk1198 = muki(); key += "|m" + mk1198.fx + mk1198.fy; } catch(e){}
    if (KYC && KYC.key === key) return KYC.val;
    var v; try { v = koya1(); } catch(e){ v = {ok: false, err: String(e && e.stack || e)}; }
    KYC = {key: key, val: v}; return v;
  }
  function koyaOn(){ var k = koya(); return (k && k.ok) ? k : null; }
  function koya1(){
    var out = {ok: false, two: false, lines: [], gaps: [], warn: []};
    if (typeof S === "undefined" || S.mode !== "zo" || !S.kisoNew || window.__pf775) return out;
    var RF = roof(), two = !!RF.two, spanY = !!RF.spanY, has2 = Array.isArray(S.fl) && S.fl.length > 1; out.two = two; out.spanY = spanY;
    if (!two && has2){ out.why = "階ごとに計算する家"; return out; }
    var top = (two && has2) ? 2 : 1, Rt = raw(top), skew = [], Wt = walls(Rt, top, skew), poly = Rt.poly, bb = Rt.bb;
    /* CAD-1211（翔伍 12/24「斜めの家の構造計算」）：斜めの外壁（外形の斜めの辺）は計算する。小屋梁は 910 の格子のまま、外形（斜めの辺もふくむ）から外形まで＝斜めの壁の桁に乗る。
       斜めの間仕切りは、屋根を受けない壁（CAD-1218）＝小屋梁の受けの通りに数えない */
    if (two && has2){ var R1 = raw(1); if (!samePoly(R1.poly, poly)){ out.why = "1階と2階の形が違います"; return out; } }
    var bax = spanY ? "x" : "y", lo = spanY ? bb.y0 : bb.x0, hi = spanY ? bb.y1 : bb.x1, d0 = spanY ? bb.x0 : bb.y0, d1 = spanY ? bb.x1 : bb.y1, Dl = d1 - d0;
    if (!(hi - lo > 1) || !(Dl > 1)) return out;
    var MK = muki(), fC = spanY ? MK.fy : MK.fx, fD = spanY ? MK.fx : MK.fy; out.muki = MK;   /* CAD-1198：fC＝通り（c）を数える向き・fD＝小屋梁を並べる向き */
    /* 候補：棟と平行な内部の壁（長さ1,820以上）を、通りごとにまとめる */
    var G = {}; Wt.forEach(function(w){ if (w.ext || w.low || w.ax !== bax || w.b - w.a < 1819) return;   /* CAD-1002：2階の腰壁・垂れ壁は屋根を受けない（KOZO の bearW と同じ）＝その上に「小屋梁の受け」の桁を通さない */ var m = bax === "x" ? [(w.a + w.b) / 2, w.c] : [w.c, (w.a + w.b) / 2]; if (onEdge(poly, m[0], m[1])) return; if (w.c <= lo + 454 || w.c >= hi - 454) return;
      var k = Math.round(w.c); (G[k] || (G[k] = {c: w.c, segs: []})).segs.push([w.a, w.b]); });
    var cands = Object.keys(G).map(function(k){ var g = G[k]; g.cov = mergeIv(g.segs); g.len = g.cov.reduce(function(m, v){ return m + v[1] - v[0]; }, 0); return g; }), lines = [];
    if (two) cands.forEach(function(g){ lines.push({c: g.c, cov: g.cov, len: g.len, wall: true}); });
    else for (var it = 0; it < 16; it++){
      var ps = [lo].concat(lines.map(function(l){ return l.c; }).sort(function(a, b){ return a - b; }), [hi]), big = null;
      for (var i = 0; i + 1 < ps.length; i++){ var L = ps[i + 1] - ps[i]; if (L > SMAX + 1 && (!big || L > big.L)) big = {a: ps[i], b: ps[i + 1], L: L}; }
      if (!big) break;
      var mid = (big.a + big.b) / 2, one = big.L <= 2 * SMAX + 1, best = null;
      cands.forEach(function(g){ if (g.used || g.c <= big.a + 454 || g.c >= big.b - 454) return; var l1 = g.c - big.a, l2 = big.b - g.c, okb = (l1 <= SMAX + 1 ? 1 : 0) + (l2 <= SMAX + 1 ? 1 : 0);
        if (okb < 2 && one && g.len < Dl * 0.5) return;   /* 1本で割れる間なのに片側が3,640を超える短い壁は使わない（線が1本増えるだけ） */
        var sc = [-okb, -Math.round(g.len), Math.abs(g.c - mid), fC * g.c], lt = !best; if (best){ for (var k = 0; k < 4; k++){ if (sc[k] < best.sc[k]){ lt = true; break; } if (sc[k] > best.sc[k]) break; } } if (lt) best = {g: g, sc: sc}; });
      if (best){ best.g.used = true; lines.push({c: best.g.c, cov: best.g.cov, len: best.g.len, wall: true}); }
      else { var gc = lo + rnd1198((mid - lo) / PIT, fC) * PIT; if (gc - big.a < PIT - 1 || big.b - gc < PIT - 1) gc = mid; if (one && (gc - big.a > SMAX + 1 || big.b - gc > SMAX + 1)) gc = mid; lines.push({c: gc, cov: [], len: 0, wall: false}); }
    }
    lines.sort(function(a, b){ return a.c - b.c; });
    /* 小屋梁の大きさ：通りと通り（外まわり）の間を1スパンとして、屋根の重さ×小屋梁の間隔＋自重。
       曲げ（断面係数×0.8）・せん断・たわみ（変形増大係数2を掛けて スパンの1/250 以下＝平12建告1459号）で、決まった寸法の中からいちばん小さい物 */
    /* CAD-985（翔伍 12/08「小屋梁の間が飛んで母屋が浮いている」）：小屋梁は 910 の格子の上に 1,820 以内ごと（koyaPos985）。前は桁行を等分していて、母屋の束が梁に乗らなかった */
    var hariP = Math.min(1820, +S.hariP || 1820), PS985 = (typeof koyaPos985 === "function") ? koyaPos985(Dl, hariP) : null; if (PS985 && fD < 0) PS985 = PS985.map(function(v){ return Dl - v; }).reverse();   /* CAD-1198：妻の端から数える側も、家の形から */
    var N = PS985 ? PS985.length + 1 : Math.max(1, Math.ceil(Dl / hariP - 1e-9)), pitch = Dl / N, MT = mat("hari"), q = 1.5; try { q = roofQ410(); } catch(e){}
    if (PS985){ pitch = 0; [0].concat(PS985, [Dl]).forEach(function(v, i, a){ if (i) pitch = Math.max(pitch, v - a[i - 1]); }); }   /* 梁が受け持つ幅＝いちばん広い間（安全側） */
    var baseH = +S.hari || 180, wl = q * pitch / 1000 + 0.15, ps2 = [lo].concat(lines.map(function(l){ return l.c; }), [hi]), f2 = two ? "2階の" : "";
    var spanOf = function(a, b){ var Lg = b - a, n = Math.max(1, Math.round(Lg / 113.75)), pl = []; for (var u = 0; u < n; u++) pl.push({a: (u + 0.5) * Lg / n, P: wl * Lg / n}); var cal = beamCalc(Lg, pl), nd = needH(Lg, cal, MT, false, baseH, 250); return {a: a, b: b, L: Lg, h: nd.h, over: !!nd.over, rb: nd.rb, rs: nd.rs, rd: nd.rd}; };
    /* 通りと通りの間（通りが端から端まである時のスパン。平屋の内部の桁の受け持ち幅にも使う） */
    for (var j = 0; j + 1 < ps2.length; j++) out.gaps.push(spanOf(ps2[j], ps2[j + 1]));
    /* 小屋梁を1本ずつ：その場所の外形の中で、支え＝外まわり＋その場所を通っている通り。
       平屋の通りは端から端まで（内部の桁が通る）。2階建ては、2階の壁がある所だけ（壁の端から455以内まで）＝壁の無い所では小屋梁が先まで飛ぶ */
    out.beams = [];
    var scanP = function(ax, c){ var xs = []; for (var i = 0; i < poly.length; i++){ var p0 = poly[i], p1 = poly[(i + 1) % poly.length], u0 = ax === "x" ? p0[1] : p0[0], u1 = ax === "x" ? p1[1] : p1[0], v0 = ax === "x" ? p0[0] : p0[1], v1 = ax === "x" ? p1[0] : p1[1]; if ((u0 > c) !== (u1 > c)) xs.push(v0 + (c - u0) / (u1 - u0) * (v1 - v0)); } xs.sort(function(a, b){ return a - b; }); var iv = []; for (var k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > 1) iv.push([xs[k], xs[k + 1]]); return iv; };
    var maxL = 0, maxH = 0, anyOver = false;
    for (var kb = 1; kb < N; kb++){ var cB = PS985 ? d0 + PS985[kb - 1] : d0 + Dl * kb / N;
      /* CAD-1198：小屋梁の線が、外形の入隅の辺の真上に来る時（L字の欠けの辺など）は、線の両側とも家の中の所だけに掛ける（辺の上は外まわりの桁がある）。
         前は「線のすぐ右（下）が中か」で決めていて、欠けが右にある家と左にある家（鏡に映した家）で、小屋梁の長さが変わった */
      var ivA1198 = scanP(bax === "x" ? "y" : "x", cB - 0.5), ivB1198 = scanP(bax === "x" ? "y" : "x", cB + 0.5), ivs1198 = [];
      ivA1198.forEach(function(p){ ivB1198.forEach(function(q){ var a0 = Math.max(p[0], q[0]), b0 = Math.min(p[1], q[1]); if (b0 - a0 > 1) ivs1198.push([a0, b0]); }); });
      ivs1198.forEach(function(iv){ var sup = [iv[0], iv[1]];
        lines.forEach(function(l){ if (l.c <= iv[0] + 1 || l.c >= iv[1] - 1) return; if (two && !l.cov.some(function(v){ return cB >= v[0] - 455 && cB <= v[1] + 455; })) return; sup.push(l.c); });
        sup.sort(function(a, b){ return a - b; }); var spans = []; for (var s = 0; s + 1 < sup.length; s++){ if (sup[s + 1] - sup[s] < 2) continue; var sp = spanOf(sup[s], sup[s + 1]); spans.push(sp); maxL = Math.max(maxL, sp.L); maxH = Math.max(maxH, sp.h); if (sp.over) anyOver = true; }
        out.beams.push({c: cB, a: iv[0], b: iv[1], spans: spans}); }); }
    out.maxL = maxL; out.maxH = maxH; var mm = Math.round(maxL).toLocaleString("ja-JP");
    if (anyOver) out.warn.push({lv: 2, t: f2 + "屋根の梁（小屋梁）が " + mm + "mm 飛んでいて、105×450でも足りません：" + f2 + "途中に、棟と平行な壁か柱を足してください", p: null});
    else if (maxL > LONG6) out.warn.push({lv: 2, t: f2 + "屋根の梁（小屋梁）が " + mm + "mm 飛んでいて、6m材でも届きません：" + f2 + "途中に、棟と平行な壁か柱を足してください", p: null});   /* CAD-1220：前は 6m を超えても「6m材で見ています」と出していた */
    else if (maxL > LONG1) out.warn.push({lv: 1, t: f2 + "屋根の梁（小屋梁）が いちばん長い所で " + mm + "mm 飛んでいます（105×" + maxH + "）：途中で継げないので、4mを超える1本物（6m材）で見ています。" + f2 + "途中に棟と平行な壁があると、4m材で小さく掛けられます", p: null});
    /* CAD-1004（翔伍 12/08「やって下さい」）：2階建ての「小屋梁の受け」の桁（2階の壁の上）を1本ずつ計算。
       柱と柱の間を1スパンにして、乗る小屋梁の重さ（その小屋梁の両側のスパンの半分ずつ）と桁の自重から、小屋梁と同じ計算（曲げ・せん断・たわみ1/250）で大きさを決める。
       柱の真上に乗る小屋梁は、柱へそのまま下りるので桁の曲げには入れない */
    out.uke = [];
    if (two){ var MTk = mat("keta"), PT = Rt.posts || [], ukOver = null;
      lines.forEach(function(l){ var ts0 = [];
        PT.forEach(function(p){ var u = bax === "x" ? p.y : p.x, t = bax === "x" ? p.x : p.y; if (Math.abs(u - l.c) <= 2) ts0.push(t); });
        l.cov.forEach(function(v){ var ts = ts0.filter(function(t){ return t >= v[0] - 2 && t <= v[1] + 2; }).concat([v[0], v[1]]).sort(function(a, b){ return a - b; }), u2 = [];
          ts.forEach(function(t){ if (!u2.length || t - u2[u2.length - 1] > 2) u2.push(t); });
          for (var i = 0; i + 1 < u2.length; i++){ var s0 = u2[i], e0 = u2[i + 1], Lg = e0 - s0, pl = [], nb = 0, nn = Math.max(1, Math.round(Lg / 113.75));
            for (var u = 0; u < nn; u++) pl.push({a: (u + 0.5) * Lg / nn, P: 0.15 * Lg / nn});   /* 桁の自重 */
            out.beams.forEach(function(B){ if (B.c <= s0 + 1 || B.c >= e0 - 1) return; var P = 0; B.spans.forEach(function(g){ if (Math.abs(g.a - l.c) <= 1 || Math.abs(g.b - l.c) <= 1) P += wl * g.L / 2; }); if (P > 0){ pl.push({a: B.c - s0, P: P}); nb++; } });
            var nd = needH(Lg, beamCalc(Lg, pl), MTk, false, baseH, 250);
            out.uke.push({c: l.c, a: s0, b: e0, L: Lg, h: nd.h, over: !!nd.over, nb: nb});
            if (nd.over && (!ukOver || Lg > ukOver.L)) ukOver = {L: Lg, p: bax === "x" ? [(s0 + e0) / 2, l.c] : [l.c, (s0 + e0) / 2]}; } }); });
      if (ukOver) out.warn.push({lv: 2, t: "2階の壁の上の桁（小屋梁の受け）が、柱と柱の間 " + Math.round(ukOver.L).toLocaleString("ja-JP") + "mm で、105×450でも足りません：その間に柱を足してください", p: ukOver.p}); }
    /* CAD-1211：斜めの外壁の上の桁。柱と柱の間を1スパンにして、柱の間に乗る小屋梁の重さ（その小屋梁の端のスパンの半分）と桁の自重で、要る大きさを確かめる（受けの桁 uke と同じ計算）。
       柱の真上（60mm 以内）に乗る小屋梁は、柱へそのまま下りる。桁の標準の大きさ（S.keta）で足りない時は注意 */
    out.ketaD = [];
    (function(){ var MTd = mat("keta"), PT = Rt.posts || [], kH = +S.keta || 180, worst = null;
      for (var i = 0; i < poly.length; i++){ var A = poly[i], B = poly[(i + 1) % poly.length]; if (Math.abs(A[0] - B[0]) < 1 || Math.abs(A[1] - B[1]) < 1) continue;
        var Ld = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / Ld, uy = (B[1] - A[1]) / Ld, tOf = function(x, y){ return (x - A[0]) * ux + (y - A[1]) * uy; }, dOf = function(x, y){ return Math.abs((x - A[0]) * uy - (y - A[1]) * ux); };
        var ts = [0, Ld]; PT.forEach(function(p){ if (dOf(p.x, p.y) <= 2){ var t = tOf(p.x, p.y); if (t > 1 && t < Ld - 1 && !ts.some(function(v){ return Math.abs(v - t) < 2; })) ts.push(t); } }); ts.sort(function(a, b){ return a - b; });
        var ends = []; (out.beams || []).forEach(function(Bm){ [[Bm.a, Bm.spans[0]], [Bm.b, Bm.spans[Bm.spans.length - 1]]].forEach(function(e){ if (!e[1]) return; var p = bax === "x" ? [Bm.c, e[0]] : [e[0], Bm.c]; if (dOf(p[0], p[1]) > 3) return; var t = tOf(p[0], p[1]); if (t < -1 || t > Ld + 1) return; ends.push({t: t, P: wl * e[1].L / 2}); }); });
        var item = {A: [A[0], A[1]], B: [B[0], B[1]], L: Ld, ux: ux, uy: uy, spans: []};
        for (var k = 0; k + 1 < ts.length; k++){ var s0 = ts[k], e0 = ts[k + 1], Lg = e0 - s0, nn = Math.max(1, Math.round(Lg / 113.75)), pl = [], nb = 0; if (Lg < 2) continue;
          for (var u = 0; u < nn; u++) pl.push({a: (u + 0.5) * Lg / nn, P: 0.15 * Lg / nn});
          ends.forEach(function(q){ if (q.t > s0 + 60 && q.t < e0 - 60){ pl.push({a: q.t - s0, P: q.P}); nb++; } });
          var nd = needH(Lg, beamCalc(Lg, pl), MTd, false, 105, 250); item.spans.push({a: s0, b: e0, L: Lg, h: nd.h, over: !!nd.over, nb: nb});
          if (nd.h > kH && (!worst || nd.h > worst.h)) worst = {h: nd.h, L: Lg, p: [A[0] + ux * (s0 + e0) / 2, A[1] + uy * (s0 + e0) / 2], over: !!nd.over}; }
        out.ketaD.push(item); }
      if (worst) out.warn.push({lv: worst.over ? 2 : 1, t: f2 + "斜めの壁の上の桁（柱と柱の間 " + Math.round(worst.L).toLocaleString("ja-JP") + "mm）に小屋梁が乗るので、桁 105×" + kH + " では足りません（105×" + worst.h + " が要ります）：その間に柱を足すか、桁を大きくしてください", p: worst.p}); })();
    out.lines = lines; out.mat = MT; out.q = q; out.pitch = pitch; out.N = N; out.baseH = baseH; out.lo = lo; out.hi = hi; out.d0 = d0; out.d1 = d1; out.bax = bax; out.axis = spanY ? "y" : "x"; out.ok = true;
    return out;
  }
  /* 見積へ：小屋梁の長さを、大きさごとに（1本の中で同じ大きさが続くスパンは1本にまとめる） */
  function koyaRows(){
    var k = koyaOn(); if (!k) return null; var byH = {};
    k.beams.forEach(function(B){ var prev = null; B.spans.forEach(function(g){ var o = byH[g.h] || (byH[g.h] = {h: g.h, lens: [], long: [], maxL: 0}); o.maxL = Math.max(o.maxL, g.L);
      if (g.L > LONG1){ o.long.push(g.L); prev = null; return; }   /* 4m材に入らない1スパン：途中で継げない（継ぎ目の下に支えが無い）→ 1本物 */
      if (prev === g.h) o.lens[o.lens.length - 1] += g.L; else o.lens.push(g.L); prev = g.h; }); });
    return Object.keys(byH).map(Number).sort(function(a, b){ return b - a; }).map(function(h){ var o = byH[h]; return {h: h, lens: o.lens.map(function(v){ return Math.round(v); }), long: o.long.map(function(v){ return Math.round(v); }), maxL: o.maxL,
      spec: "105×" + h + "・1スパン" + Math.round(o.maxL).toLocaleString("ja-JP") + "まで（屋根を受ける通りの間）・屋根の重さとスパンから計算"}; });
  }
  /* CAD-1004：2階の「小屋梁の受け」の桁を見積へ。同じ壁の上で同じ大きさが続く所は1本にまとめる（4mを超えたら jtA が継ぐ）。1スパン 3,700 を超える所は途中で継げないので1本物 */
  function koyaUkeRows(){
    var k = koyaOn(); if (!k || !k.two || !k.uke || !k.uke.length) return null; var byH = {}, prev = null;
    k.uke.forEach(function(g){ var o = byH[g.h] || (byH[g.h] = {h: g.h, lens: [], long: [], maxL: 0}); o.maxL = Math.max(o.maxL, g.L);
      if (g.L > LONG1){ o.long.push(g.L); prev = null; return; }
      if (prev && prev.c === g.c && Math.abs(prev.b - g.a) <= 2 && prev.h === g.h) o.lens[o.lens.length - 1] += g.L; else o.lens.push(g.L); prev = {c: g.c, b: g.b, h: g.h}; });
    return Object.keys(byH).map(Number).sort(function(a, b){ return b - a; }).map(function(h){ var o = byH[h]; return {h: h, lens: o.lens.map(function(v){ return Math.round(v); }), long: o.long.map(function(v){ return Math.round(v); }), maxL: o.maxL,
      spec: "105×" + h + "・2階の柱の上・柱の間" + Math.round(o.maxL).toLocaleString("ja-JP") + "まで・乗る小屋梁の重さから計算"}; });
  }
  function koyaUkeSz(){ var k = koyaOn(); if (!k || !k.two || !k.uke || !k.uke.length) return null; var hs = k.uke.map(function(g){ return g.h; }), a = Math.min.apply(null, hs), b = Math.max.apply(null, hs); return {h: b, hs: a === b ? String(a) : a + "〜" + b}; }
  function koyaSz(){ var k = koyaOn(); if (!k) return null; var hs = []; k.beams.forEach(function(B){ B.spans.forEach(function(g){ hs.push(g.h); }); }); if (!hs.length) return null; var a = Math.min.apply(null, hs), b = Math.max.apply(null, hs); return a === b ? String(a) : a + "〜" + b; }
  /* 小屋伏図：小屋梁の大きさの字。基本（S.hari）とちがう大きさだけ、大きさごとに1回（いちばん長いスパンの横）。
     字は梁の真上でなく横に置く（梁の上は小屋束の印が910ごとに並ぶので、重ねない）。最後に描いて、線より手前に出す */
  function koyaLbl(){ return koyaOn() ? "" : null; }
  function koyaLblOut(fr){ var k = koyaOn(); if (!k) return ""; var best = {}, g = "", r2 = function(v){ return Math.round(v * 100) / 100; };
    k.beams.forEach(function(B){ B.spans.forEach(function(q){ if (q.h === k.baseH) return; if (!best[q.h] || q.L > best[q.h].q.L + 1) best[q.h] = {B: B, q: q}; }); });
    Object.keys(best).forEach(function(h){ var o = best[h], vert = k.axis === "y", m = (o.q.a + o.q.b) / 2, c = fr.P(vert ? [o.B.c, m] : [m, o.B.c]), x = c[0] + (vert ? 8.5 : 0), y = c[1] - (vert ? 0 : 8.5);
      g += "<g class=\"fsHari\"><text class=\"fsSize\" x=\"" + r2(x) + "\" y=\"" + r2(y) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:8px;font-weight:700;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2.6px\"" + (vert ? " transform=\"rotate(-90 " + r2(x) + " " + r2(y) + ")\"" : "") + ">105×" + h + "</text></g>"; });
    return g; }
  /* 見積の「ご注意」の行 */
  function koyaNote(){
    var k = koyaOn(); if (!k || !k.lines.length) return null; var nW = k.lines.filter(function(l){ return l.wall; }).length, nV = k.lines.length - nW, W = Math.round(k.hi - k.lo).toLocaleString("ja-JP");
    if (k.two) return k.warn.length ? {name: "屋根を受ける壁（2階）", spec: "2階の屋根は、棟と平行な2階の壁 " + nW + " 通りで受けています（小屋梁は 105×" + koyaSz() + "）", note: "⚠ " + k.warn[0].t} : null;
    var ipn = 0, G = null; try { ipn = intPostList().n; G = intGirderH(); } catch(e){}
    return {name: "屋根を受ける通り", spec: "梁間" + W + "は、小屋梁を4m材で掛けるため（1スパン3,640まで）、屋根を受ける通りを " + k.lines.length + " 列入れています（" + (nW ? "壁の上 " + nW + " 列" : "") + (nW && nV ? "・" : "") + (nV ? "壁の無い所 " + nV + " 列" : "") + "）→ 内部の桁・柱" + ipn + "本・立ち上がりを入れています" + ((G && G.msg) || ""),
      note: (G && G.warn) ? "⚠ " + G.warn : "小屋梁は 105×" + koyaSz() + "（スパンと材料から計算）"}; }
  /* 古い計算（内部の桁の線・柱・列数）を、新しい通りで答える様に包む。決められない家は元のまま */
  function install897(){
    try {
      if (typeof intLines406 === "function" && !intLines406.__k897){ var il0 = intLines406; window.intLines406 = function(){ var k = null; try { k = koyaOn(); } catch(e){ k = null; } if (!k) return il0.apply(this, arguments);
          var o = {sup: k.lines.map(function(l){ var s = {axis: k.axis, c: l.c, wall: !!l.wall}; if (k.two) s.cov897 = l.cov.map(function(v){ return [v[0], v[1]]; }); return s; }), kiso: [], rows: k.lines.length, kisoM: 0};
          try { var m = 0; o.kiso = o.sup.map(function(l){ var sg = l.cov897 || (typeof lineSegs === "function" ? lineSegs(l.axis, l.c) : [[k.d0, k.d1]]); sg.forEach(function(q){ m += q[1] - q[0]; }); return {axis: l.axis, c: l.c, wall: l.wall, sup: true, segs: sg}; }); o.kisoM = m / 1000; } catch(e){}
          return o; }; window.intLines406.__k897 = 1; window.intLines406.__o897 = il0; }
      if (typeof zoInt === "function" && !zoInt.__k897){ var z0 = zoInt; window.zoInt = function(W, D, yose, two){ var k = null; try { k = koyaOn(); } catch(e){ k = null; } if (!k || !!two !== !!k.two) return z0.apply(this, arguments);
          var per = Math.max(0, Math.ceil(D / (+S.colP || 1820) - 1e-9) - 1), rows = per > 0 ? k.lines.length : 0; return {n: rows * per, rows: rows, per: per, lim: SMAX, W: W, D: D, rowsR: rows, rowsF: 0, limR: SMAX, limF: 0, two: !!two}; }; window.zoInt.__k897 = 1; }
      if (typeof intPostList === "function" && !intPostList.__k897){ var p0 = intPostList; window.intPostList = function(){ var k = null; try { k = koyaOn(); } catch(e){ k = null; } if (k && k.two) return {list: [], n: 0}; return p0.apply(this, arguments); }; window.intPostList.__k897 = 1; }
      if (typeof intGirderH === "function" && !intGirderH.__k897){ var g0 = intGirderH; window.intGirderH = function(){ var k = null; try { k = koyaOn(); } catch(e){ k = null; }
          if (k && k.two){ var U3 = koyaUkeSz(); return {h: U3 ? U3.h : (+S.hari || 180), hs: U3 ? U3.hs : "", gap: 0, need: null, over: false, long4: false, msg: "", warn: "", prop: []}; }   /* CAD-1004：2階の受けの桁は koya1 で1本ずつ計算 */
          var o = g0.apply(this, arguments);
          try { if (k && k.lines.length && o && o.gap > 0){ var tm = 0; for (var i = 0; i < k.lines.length; i++) tm = Math.max(tm, ((k.gaps[i] ? k.gaps[i].L : 0) + (k.gaps[i + 1] ? k.gaps[i + 1].L : 0)) / 2);   /* 内部の桁の受け持ち幅＝両側のスパンの半分ずつ（通りが等間隔でない時も） */
              var base = +S.hari || 180, need = null; for (var h = 150; h <= 390; h += 30) if (girderLimit402(h, tm, 0) >= o.gap){ need = h; break; }
              o.need = need; o.over = need === null || o.long4; o.h = base; if (!o.over && need > o.h) o.h = need; o.msg = (!o.over && need > base) ? "。内部の桁は柱と柱の間が最大" + Math.round(o.gap).toLocaleString("ja-JP") + "mmなので105×" + need + "にしています" : ""; } } catch(e){}
          return o; }; window.intGirderH.__k897 = 1; }
    } catch(e){}
  }
  /* CAD-897：斜めの壁・斜めの外形があるか（1階・2階）。ある家は、構造の計算が四角い家の決まりのまま＝あてにならない、と知らせる（翔伍の指示 11/29） */
  var NNC = null;
  function naname(){
    try { if (typeof S === "undefined" || S.mode !== "zo") return null; var key = sig(); if (NNC && NNC.key === key) return NNC.val;
      var w = 0, e = 0, most = false, multi = Array.isArray(S.fl) && S.fl.length > 1;
      [1, 2].forEach(function(fl){ if (fl === 2 && !multi) return; var R = raw(fl);
        /* CAD-1217：外周の長さの半分より多くが斜め（家ごと斜めに描いた家など）。通り芯（910の縦横）を家の向きに合わせられないので、計算はあてにならない */
        (function(){ var P0 = R.poly, la = 0, ld = 0; for (var i0 = 0; i0 < P0.length; i0++){ var a0 = P0[i0], b0 = P0[(i0 + 1) % P0.length], L0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]); if (Math.abs(a0[0] - b0[0]) > 1 && Math.abs(a0[1] - b0[1]) > 1) ld += L0; else la += L0; } if (ld > la) most = true; })(); R.runs.forEach(function(r){ if (Math.abs(r.ay - r.by) >= 1 && Math.abs(r.ax - r.bx) >= 1){ if (r.kind === "e") e++; else w++; } }); var P = R.poly; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1 && !R.runs.some(function(r){ return r.kind === "e" && Math.abs(r.ax - a[0]) < 1 && Math.abs(r.ay - a[1]) < 1 && Math.abs(r.bx - b[0]) < 1 && Math.abs(r.by - b[1]) < 1; })) e++; } });
      var v = (w || e) ? {walls: w, edges: e, most: most} : null; NNC = {key: key, val: v}; return v; } catch(e2){ return null; }
  }
  /* CAD-1211（翔伍 12/24「斜めの家の構造計算」「ぜんぶやって」）：斜めの外壁は、段ごとに計算へ入れていく（NN1211：1＝斜めの壁に合わせて計算済み）。
     注意の字は、できた所・まだの所を書く。斜めの間仕切りがある家は、まだ前の決まりのまま（前の字）。全部できたら、仕口・金物を確かめる注意だけを残す */
  var NN1211 = {kiso: 1, yuka2: 1, koya: 1, taiku: 1};
  function nanameTxt(){
    var v = naname(); if (!v) return null;
    /* CAD-1218：斜めの間仕切りは、構造を持たせない壁として計算する（知らせるだけ）。斜めの外壁もある家は、下の字に足す */
    var W1218 = v.walls ? {chk: "斜めの間仕切り：重さを受けない壁として計算しています（梁・屋根を受けない／下に基礎と土台を通さない／耐力壁に数えない。柱は床の上に立てる）。梁や屋根を受けさせたい壁は、縦か横に描いてください",
      zu: "※斜めの間仕切り：重さを受けない壁（梁・屋根を受けない。基礎・土台なし。耐力壁に数えない。柱は床の上）。", name: "斜めの間仕切りの構造", spec: "斜めの間仕切りは、重さを受けない壁として数えています（梁・屋根を受けない・基礎と土台なし・耐力壁に数えない・柱は床の上）", note: "梁や屋根を受けさせたい壁は、縦か横に描いてください"} : null;
    if (v.walls && !v.edges && !v.most) return W1218;
    if (v.most) return {old: true, chk: "外壁の半分より多くが斜めの家（家ごと斜めに描いた家など）は、構造の計算（基礎・土台・大引・梁・柱の位置と本数）が、あてになりません：通り芯（910の縦横）を、家の向きに合わせられないためです。長い壁を縦・横に合わせて描き直すと、計算できます",
      zu: "※外壁の多くが斜めの家：構造の位置と本数は、あてにならない（通り芯を家の向きに合わせられない）。設計士の確認が要る。", name: "斜めの家の構造", spec: "外壁の半分より多くが斜めの家は、基礎・土台・大引・梁・柱の位置と本数を、家の向きに合わない通り芯で数えています", note: "⚠ 構造の計算は、あてになりません。長い壁を縦・横に合わせて描き直してください"};
    var ok = [], ng = []; [["kiso", "基礎・土台・大引"], ["yuka2", "2階の床の梁"], ["koya", "小屋組"], ["taiku", "耐力壁"]].forEach(function(q){ (NN1211[q[0]] ? ok : ng).push(q[1]); });
    if (ng.length) return {chk: "斜めの外壁がある家：" + ok.join("・") + "は、斜めの壁に合わせて計算しています。" + ng.join("・") + "は、まだ斜めの壁に合わせていません（四角い家の決まりで数えています）。構造は設計士に確かめてください",
      zu: "※斜めの外壁がある家：" + ng.join("・") + "の位置と本数は、まだあてにならない（四角い家の決まりで計算）。設計士の確認が要る。", name: "斜めの外壁の構造", spec: ok.join("・") + "は斜めの壁に合わせて数えています。" + ng.join("・") + "は、まだ四角い家の決まりです", note: "⚠ " + ng.join("・") + "の計算は、まだあてになりません。設計士の確認が必要です"};
    var D1218 = {done: true, chk: "斜めの外壁がある家：骨組みは「四角の骨組みを、斜めの壁で切る」形で計算しています（斜めの壁に土台・胴差・桁を斜めに通し、柱は角と、通り芯が当たる所）。斜めに当たる所の仕口・金物は、プレカット・設計士と確かめてください",
      zu: "※斜めの外壁：土台・胴差・桁を斜めに通し、梁・大引・母屋は斜めの壁で切って受ける。斜めの仕口・金物は、プレカット・設計士と確かめる。", name: "斜めの外壁の構造", spec: "斜めの外壁に土台・胴差・桁を斜めに通し、梁・大引・母屋は斜めの壁で切って受ける形で数えています（柱は角と、通り芯が当たる所）", note: "斜めに当たる所の仕口・金物は、プレカット・設計士と確かめてください"};
    if (W1218){ D1218.chk += "。" + W1218.chk; D1218.zu += W1218.zu.replace("※", ""); D1218.spec += "。" + W1218.spec; }
    return D1218;
  }
  function nanameNote(){ var t = nanameTxt(); return t ? t.zu : ""; }
  /* CAD-897：1階の柱の太さ。柱1本ずつ、乗る重さ（KOZO が梁から下ろした重さ）と、座屈の強さをくらべる。
     2025年4月からの決まり（令43条・平12建告1349号）は「割合の式」か「座屈の式（柱の負担できる面積）」で確かめる。ここは後の方の考え方（目安。申請は国の設計支援ツールで）。
     座屈の強さ＝η×長期の圧縮の許容応力度（1.1Fc/3）×断面積。η＝細長比λ（＝横架材の間の高さ÷(小径/√12)）が 30以下 1／100以下 1.3−0.01λ／それより上 3000/λ²（平13国交告1024号）。
     Fc＝無等級材の圧縮の基準強度（平12建告1452号）。集成材は低い方の値で見る */
  var FCS = {"米松": 22.2, "レッドウッド": 22.2, "ヒノキ": 20.7, "米ツガ": 19.2, "スギ": 17.7, "ホワイトウッド": 17.7, "集成材": 21.7, "その他": 17.7};
  function colCheck(){
    var K = build(); if (!K || !K.ok || !K.two) return null;
    var d = +S.colSec || 105, l1 = (+S.ch || 2400) + (+S.fuko || 300), sp = (S.sp && S.sp.hashira) || "スギ", Fc = FCS[sp] || 17.7, fc = 1.1 * Fc / 3, lam = l1 / (d / Math.sqrt(12)), eta = lam <= 30 ? 1 : lam <= 100 ? 1.3 - 0.01 * lam : 3000 / (lam * lam), cap = eta * fc * d * d / 1000, mx = 0, at = null, over = [];
    K.p1.forEach(function(p){ var N = K.colN[Math.round(p.x) + "," + Math.round(p.y)] || 0; if (N > mx){ mx = N; at = [p.x, p.y]; } if (N > cap + 1e-6) over.push({x: p.x, y: p.y, N: N}); });
    return {d: d, l: l1, sp: sp, Fc: Fc, lam: lam, eta: eta, cap: cap, maxN: mx, at: at, over: over};
  }
  /* 見積の前のチェックの全部：古い点検の結果（out）を直して、骨組みの注意を足す */
  function checksAll(out){
    var K = null; try { K = build(); } catch(e){ K = null; }
    if (K && K.ok) out = out.filter(function(o){ return !/^2階の柱の下に/.test(o.t || ""); });
    var CC = null; try { CC = colCheck(); } catch(e){ CC = null; }
    if (CC && !CC.over.length) out = out.map(function(o){ if (!/^1階の柱の太さ：/.test(o.t || "")) return o;
      return {lv: 1, t: "1階の柱 " + CC.d + "角：国の早見表の割合では足りない仕様ですが、柱ごとに乗る重さで見ると足りています（いちばん重い柱 約" + Math.round(CC.maxN) + "kN ≦ " + CC.sp + CC.d + "角の座屈の強さ 約" + Math.round(CC.cap) + "kN）。申請の時は、国の設計支援ツールの「柱の負担可能面積」で確かめてください", p: CC.at}; });
    checks().forEach(function(o){ out.push(o); }); return out;
  }
  /* 見積の前のチェックへ：骨組みの注意 */
  /* CAD-1002：平屋（と階ごとに計算する家）は build1 が組まないので、「壁が開口の途中に当たる」赤字をここで出す（2階建ては build1 の中で K.warn に入れている） */
  function w994flat(){ var o = []; try { if (typeof S === "undefined" || S.mode !== "zo") return o; var has2 = Array.isArray(S.fl) && S.fl.length > 1;
      [1].concat(has2 ? [2] : []).forEach(function(fl){ (raw(fl).warn994 || []).forEach(function(w){ o.push({lv: 2, t: (has2 ? fl + "階：" : "") + "壁が「" + (w.cat || "開口") + (w.w ? " " + w.w : "") + "」の途中に当たっています（扉・窓の所に柱が立ちます）。開口か壁の位置を直してください", p: [w.x, w.y], k769: 1}); }); }); } catch(e){} return o; }
  function checks(){
    var o = []; try { var nn1211 = nanameTxt(); if (nn1211) o.push({lv: 1, t: nn1211.chk, p: null, k769: 6}); } catch(e){}
    try { var Q = kiso(); if (Q && Q.ok) Q.warn.forEach(function(w){ o.push({lv: w.lv, t: w.t, p: w.p, k769: 3}); }); } catch(e){}
    try { var KS = kisoSpec(); if (KS && KS.ok) KS.warn.forEach(function(w){ o.push({lv: w.lv, t: w.t, p: null, k769: 3}); }); } catch(e){}
    try { var CC = colCheck(); if (CC && CC.over.length) o.push({lv: 2, t: "1階の柱 " + CC.over.length + "本：" + CC.d + "角（" + CC.sp + "）では、乗る重さ（いちばん重い柱 約" + Math.round(CC.maxN) + "kN）に足りません（座屈の強さ 約" + Math.round(CC.cap) + "kN）：その柱を太くするか、近くに柱を足してください", p: CC.at, k769: 5}); } catch(e){}
    try { var KY = koyaOn(); if (KY) KY.warn.forEach(function(w){ o.push({lv: w.lv, t: w.t, p: w.p, k769: 4}); }); } catch(e){}
    /* CAD-1209（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」）：束を立てられない母屋の通りを知らせる。欠き込みが深い所（母屋のせいの 1/3 を超える）は、納め方を決め直す注意。
       1/3 は「支える所で材を欠くのは せいの 1/3 まで」という大工の目安（Fable が線を引いた所。先生・設計士に確かめる）。半分を超えたら赤 */
    /* CAD-1210（翔伍 12/24「選択できるようにして。おすすめを標準にして」）：納め方は KOYA985 の osame（kake＝標準・sage・kaki）。どこで変えるかも書く。
       kake：深く当たる所は梁の間に掛けるので、「深すぎます」は出ない。sage：小屋梁を下げた量を知らせる（天井に納まるかは下の注意）。kaki：今まで通り、深い所は注意 */
    try { var J9 = (window.KOYA985 && S.mode === "zo") ? KOYA985.calc() : null, doko9 = "納め方は、屋根の画面か、立体で小屋組を押した板の「束が立たない母屋」で変えられます";
      if (J9 && J9.ok && ((J9.jika && J9.jika.length) || J9.sage > 0)){ var MS9 = J9.MS || 105, lim9 = J9.lim || Math.floor(MS9 / 3), JJ9 = J9.jika || [], kk9 = JJ9.length ? Math.max.apply(null, JJ9.map(function(q){ return q.kaki || 0; })) : 0, deep9 = JJ9.filter(function(q){ return q.kaki > lim9 + 0.5; }), nk9 = JJ9.filter(function(q){ return q.kake; }).length, q9 = JJ9[0] || (J9.mem || [])[0], p9 = q9 ? [(q9.a[0] + q9.b[0]) / 2, (q9.a[1] + q9.b[1]) / 2] : null, f9 = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
        if (J9.sage > 0) o.push({lv: 1, t: "屋根がゆるいので、小屋梁の天を桁の天より " + f9(J9.sage) + "mm 下げて、母屋を梁の上にじかに乗せる納まりで見ています（納め方「小屋梁を下げる」" + (JJ9.length ? "。束なし " + JJ9.length + "通り" : "") + ((J9.kakeP || []).length ? "。壁の所 " + J9.kakeP.length + "か所は母屋を桁に掛ける" : "") + "）。" + doko9, p: p9, k769: 4});
        else o.push({lv: 1, t: "屋根がゆるいので、軒に近い母屋 " + JJ9.length + "通りは束を立てる高さがありません：束なしで、母屋を小屋梁・桁に直接乗せる納まりで見ています" + (kk9 >= 1 ? "（母屋の下を欠く。いちばん深い所 " + f9(kk9) + "mm）" : nk9 ? "" : "（飼い木で調整）") + (nk9 ? "。深く当たる " + nk9 + "通りは、欠かずに、母屋を小屋梁の間に掛けます（大入れ蟻掛け）" : "") + "。" + doko9, p: p9, k769: 4});
        if (deep9.length){ var d9 = deep9[0]; o.push({lv: kk9 > MS9 / 2 ? 2 : 1, t: "母屋の欠き込みが深すぎます：" + deep9.length + "通り（いちばん深い所 " + f9(kk9) + "mm。母屋 " + MS9 + " の 1/3＝" + lim9 + "mm が目安）。納め方を「梁の間に掛ける」（標準）か「小屋梁を下げる」に変えるか、屋根の勾配を上げてください。" + doko9, p: [(d9.a[0] + d9.b[0]) / 2, (d9.a[1] + d9.b[1]) / 2], k769: 4}); } } } catch(e){}
    /* CAD-1209：屋根の梁（小屋梁・屋根を受ける内部の桁）が、いちばん上の階の天井の上に納まるか。梁・桁の天＝軒の桁の天（見積・矩計図・立体とも）。
       納まるせい＝桁のせい＋天井の懐 − 40（野縁の分）。2階の床の梁の注意（下）と同じ考え */
    try { var KY9 = koyaOn(); if (KY9){ var sg9 = 0; try { var K9s = window.KOYA985 ? KOYA985.calc() : null; sg9 = (K9s && K9s.ok && +K9s.sage) || 0; } catch(e3){ sg9 = 0; }   /* CAD-1210：小屋梁を下げた分だけ、梁の下が下がる（壁の上の桁は下げない） */
        var mh9 = (+KY9.maxH || 0) + sg9, nm9 = "小屋梁"; (KY9.uke || []).forEach(function(u){ if (+u.h > mh9){ mh9 = +u.h; nm9 = "屋根を受ける桁"; } });
        if (!KY9.two){ try { var g9 = (typeof intGirderH === "function" && (KY9.lines || []).length) ? +intGirderH().h || 0 : 0; if (g9 > mh9){ mh9 = g9; nm9 = "屋根を受ける内部の桁"; } } catch(e2){} }
        var two9 = !!KY9.two, fk9 = two9 ? (S.fuko2 != null ? +S.fuko2 : (+S.fuko || 100)) : (+S.fuko || 100), fit9 = (+S.keta || 180) + Math.max(fk9, 40) - 40;
        var over9 = mh9 - ((+S.keta || 180) + Math.max(fk9, 40));   /* 天井の面より下に出る分（＋なら出る） */
        var low9 = sg9 > 0 && nm9 === "小屋梁";   /* 下げた小屋梁がいちばん下に出る時：せいは本当のせい、下げた量は別に書く */
        if (mh9 > fit9 + 0.5) o.push({lv: 1, t: (two9 ? "2階の" : "") + nm9 + "（せい " + (low9 ? (mh9 - sg9) + "。天を桁の天より " + sg9 + " 下げています" : mh9) + "）が、" + (two9 ? "2階の" : "") + "天井の上に納まりません：" + (over9 > 0.5 ? "天井より " + Math.round(over9) + "mm 下に出ます。" : "梁の下に天井の下地（野縁 40mm）が入りません。") + "今の高さで納まるのは せい " + Math.floor((fit9 - (low9 ? sg9 : 0)) / 30) * 30 + " まで。天井の懐を " + (Math.ceil((mh9 - fit9) / 10) * 10) + "mm 上げるか、その梁の下に柱か壁を足してください（梁を見せる納まりにする手もあります）", p: null, k769: 4}); } } catch(e){}
    var K = build(); if (!K || !K.two) return o.concat(w994flat()); if (!K.ok){ o.push({lv: 1, t: "2階の床の骨組みを組めませんでした（斜めの壁など）。構造の確認が要ります", p: null}); return o; }
    K.warn.forEach(function(w){ o.push({lv: w.lv, t: w.t, p: w.p, k769: 1}); });
    try { var mh = 0, at = null; K.lines.forEach(function(L){ L.spans.forEach(function(sp){ if (sp.h > mh){ mh = sp.h; at = L.ax === "x" ? [(sp.a + sp.b) / 2, L.c] : [L.c, (sp.a + sp.b) / 2]; } }); });
      (K.linesD || []).forEach(function(L){ L.spans.forEach(function(sp){ if (sp.h > mh){ mh = sp.h; at = [L.A[0] + L.ux * (sp.a + sp.b) / 2, L.A[1] + L.uy * (sp.a + sp.b) / 2]; } }); });   /* CAD-1211：斜めの胴差 */
      var RF = roof(), ch = +S.ch || 2400, dosa = +S.dosa || 240, futo = Math.max(0, (RF.Lc || (ch + 140)) - ch - 40), fit = dosa + futo - 50;
      if (mh > fit + 0.5) o.push({lv: 1, t: "いちばん大きい梁（せい " + mh + "）が、1階の天井の上に納まりません：今の高さで入るのは せい " + Math.floor(fit / 30) * 30 + " まで。1階の天井の懐を " + (Math.ceil((mh - fit) / 10) * 10) + "mm 上げる（階高を上げる）か、その梁の下に柱か壁を足してください（梁を見せる納まりにする手もあります）", p: at, k769: 2}); } catch(e){}
    return o;
  }
  /* ====================== ③ 基礎・土台・大引 ======================
     立ち上がり：外まわり＋1階の間仕切りのうち「耐力壁がある・柱に約1トン（10kN）を超える重さが乗る・浴室や土間のふち」の下。
     端は近くの立ち上がりまで延ばして閉じる。1ますが大きすぎる時（短い辺3,640・長い辺5,460・20㎡を超える）は、ますを割る線を足す。
     人通口：内部の立ち上がりで、ますとますの境になっている所に1つずつ。ドアの下を優先。耐力壁と重い柱の下は避ける。土台の端（T字・角の仕口）のアンカーを塞がない所を先に（CAD-1226）。
     土台：立ち上がりの上すべて。大引：ますごとに土台から土台まで（4m材で継がない向き。両方入る時は長い方）・910ごと。浴室と土間には入れない。 */
  var KC = null, JHEAVY = 10, CSHORT = 3640, CLONG = 5460, CAREA = 20e6, JW = 600;   /* JHEAVY＝人通口を300離す「重い柱」の目安（約1トン）。立ち上がりを通すかどうかには使わない（CAD-897） */
  function pureS1(){ try { return pure(1) || S; } catch(e){ return S; } }
  function zonesOf(sn){ var z = [], rc = function(k, q){ z.push({k: k, x0: Math.min(q.x0, q.x1), y0: Math.min(q.y0, q.y1), x1: Math.max(q.x0, q.x1), y1: Math.max(q.y0, q.y1)}); };
    (sn.zones || []).forEach(function(q){ if (!q || q.k !== "ub") return; rc("ub", q); var zz = z[z.length - 1], d = q.door; if (!d) return; var hz = d.side === 0 || d.side === 2, len = hz ? zz.x1 - zz.x0 : zz.y1 - zz.y0, w = Math.min(d.w > 0 ? d.w : (d.type === "hiraki" ? 700 : 800), Math.max(300, len)), pos = Math.max(w / 2, Math.min(len - w / 2, d.pos == null ? len / 2 : d.pos));
      zz.door = {ax: hz ? "x" : "y", c: hz ? (d.side === 0 ? zz.y0 : zz.y1) : (d.side === 3 ? zz.x0 : zz.x1), t: (hz ? zz.x0 : zz.y0) + pos, w: w}; }); (sn.tatami || []).forEach(function(t){ if (t && t.fk === "flDoma") rc("doma", t); }); return z; }
  function kiso(){
    var sn1 = null; try { sn1 = pure(1) || S; } catch(e){ sn1 = S; }
    var key = ""; try { key = sig() + "|" + JSON.stringify([sn1.zones || 0, (sn1.tatami || []).filter(function(t){ return t && t.fk === "flDoma"; }), S.braces406 || 0, S.kisoType || "", S.kisoNew, sn1.house, S.join490 || "", S.floor || "", S.floorKoho || "", S.obikiDir || "", S.tr || "", S.suji || "", S.sujiN == null ? "" : S.sujiN, S.kiso || 0, S.shoene458, S.solar, S.softGround, S.gaiheki || "", S.jitai || 0, S.windC, (sn1.roomNames || []).map(function(q){ return q && [q.name, q.p]; }), (sn1.tenken || []).filter(function(o){ return o && /^(yukaten|floor|yukashu|senmen|senpan|kitchen)$/.test(o.k); }).map(function(o){ return [o.k, o.x, o.y, o.dir || "", o.w || 0, o.d || 0]; })]); } catch(e){ key = "E" + Math.random(); }   /* CAD-1227：点検口の向き・大きさも（立ち上がりに掛かるかが変わる） */
    try { var mk1198 = muki(); key += "|m" + mk1198.fx + mk1198.fy; } catch(e){}   /* CAD-1198：数える向きが変わったら作り直す */
    if (KC && KC.key === key) return KC.val;
    var val; try { val = kiso1(sn1); } catch(e){ val = {ok: false, err: String(e && e.stack || e)}; }
    KC = {key: key, val: val}; if (!PROV && !RAWING) setTimeout(function(){ if (KC && KC.val === val) hatchTell1227(val); }, 0);   /* CAD-1227：作り直した時に、点検口が立ち上がりに掛かったら知らせる（画面を描いている途中に箱を足さないよう、1拍おく） */
    return val;
  }
  function kiso1(sn1, KA){
    var out = {ok: false, warn: [], rises: [], jin: [], cells: [], anchors: [], dodai: [], obiki: [], ko: [], neda: [], tsuka: [], perim: [], perimD: [], dodaiD: [], anchorsD: []};
    if (typeof S === "undefined" || S.mode !== "zo" || !S.kisoNew) return out;
    var K = KA || build(), R1 = raw(1), skew = [], W1 = walls(R1, 1, skew), poly = R1.poly, bb = R1.bb; out.bb = bb; out.poly = poly;
    /* CAD-1211（翔伍 12/24「斜めの家の構造計算」「ぜんぶやって」・骨組みの考え「四角の骨組みを、斜めの壁で切る」に「それでよい」）：
       斜めの外壁（外形の斜めの辺）は計算する。立ち上がり・土台は斜めの辺に沿って通し、内部の立ち上がり・大引・小つなぎは 910 の縦横のまま、斜めの辺で切る。
       斜めの間仕切りは、構造を持たせない壁（CAD-1218）：下に立ち上がり・土台を通さない。その柱（dgp）は床の上 */
    var MK = muki(), fOf = function(ax){ return ax === "x" ? MK.fx : MK.fy; }, cKey = function(x, y){ return [MK.fx * x, MK.fy * y]; }, cLess = function(p, q){ return p[0] < q[0] - 0.5 || (Math.abs(p[0] - q[0]) <= 0.5 && p[1] < q[1] - 0.5); }; out.muki = MK;   /* CAD-1198：同じ良さの時は、家の形から決めた向きの手前を取る */
    var P1 = (K && K.ok && K.p1 && K.p1.length) ? K.p1 : R1.posts, colN = (K && K.ok && K.colN) || {}, NC = function(x, y){ return colN[Math.round(x) + "," + Math.round(y)] || 0; };
    var BEAR = (K && K.ok && K.bear) || [];   /* CAD-897：重さを受ける間仕切り（梁・2階の柱を受ける柱が立つ壁）。下に必ず立ち上がりを通す */
    var Z = zonesOf(sn1), inZone = function(x, y){ for (var i = 0; i < Z.length; i++) if (x > Z[i].x0 + 1 && x < Z[i].x1 - 1 && y > Z[i].y0 + 1 && y < Z[i].y1 - 1) return Z[i]; return null; };
    out.zones = Z;
    /* 外まわり（母屋にくっつく辺は立ち上がりなし） */
    var house = (sn1.house >= 0 && S.join490 !== "betsu") ? sn1.house : -1, PE = [], PD = [];
    poly.forEach(function(a, i){ var b = poly[(i + 1) % poly.length], hx = Math.abs(a[1] - b[1]) < 1;
      if (!hx && Math.abs(a[0] - b[0]) >= 1){ var Ld = Math.hypot(b[0] - a[0], b[1] - a[1]); PD.push({ax: "d", i: i, house: i === house, A: [a[0], a[1]], B: [b[0], b[1]], L: Ld, ux: (b[0] - a[0]) / Ld, uy: (b[1] - a[1]) / Ld, a: 0, b: Ld}); return; }   /* CAD-1211：斜めの辺 */
      PE.push({ax: hx ? "x" : "y", c: hx ? a[1] : a[0], a: Math.min(hx ? a[0] : a[1], hx ? b[0] : b[1]), b: Math.max(hx ? a[0] : a[1], hx ? b[0] : b[1]), i: i, house: i === house}); });
    out.perim = PE.filter(function(e){ return !e.house; }); out.perimD = PD.filter(function(e){ return !e.house; });
    /* CAD-1211：斜めの辺の道具。dT＝辺の上の位置（始まりの角から）、dD＝辺からの離れ、onD＝辺の上か、dHit＝縦横の線（ax・c）と辺が交わる所（s＝辺の上の位置・t＝線の上の位置） */
    var dT = function(e, x, y){ return (x - e.A[0]) * e.ux + (y - e.A[1]) * e.uy; }, dD = function(e, x, y){ return Math.abs((x - e.A[0]) * e.uy - (y - e.A[1]) * e.ux); };
    var onD = function(e, x, y){ var t = dT(e, x, y); return t >= -2 && t <= e.L + 2 && dD(e, x, y) <= 2; };
    var dHit = function(e, ax, c){ var u = ax === "x" ? e.uy : e.ux, p0 = ax === "x" ? e.A[1] : e.A[0]; if (Math.abs(u) < 1e-9) return null; var s = (c - p0) / u; if (s < -0.5 || s > e.L + 0.5) return null; return {s: Math.max(0, Math.min(e.L, s)), t: ax === "x" ? e.A[0] + e.ux * s : e.A[1] + e.uy * s}; };
    /* 縦横の線の上の区間（iv）を、斜めの辺で切って、家の中の分だけ残す */
    var clipIv = function(ax, c, iv){ var o = []; iv.forEach(function(v){ var cuts = [v[0], v[1]]; PD.forEach(function(e){ var h = dHit(e, ax, c); if (h && h.t > v[0] + 1 && h.t < v[1] - 1) cuts.push(h.t); }); if (cuts.length === 2){ o.push(v); return; } cuts.sort(function(a, b){ return a - b; });
        for (var i = 0; i + 1 < cuts.length; i++){ var m = (cuts[i] + cuts[i + 1]) / 2, p = ax === "x" ? [m, c] : [c, m]; if (cuts[i + 1] - cuts[i] > 1 && inPoly(poly, p[0], p[1])) o.push([cuts[i], cuts[i + 1]]); } }); return o; };
    /* 四角（格子の1ます）を外形で切った形と、その広さ */
    var clipRect = function(x0, y0, x1, y1){ var Pg = poly.map(function(p){ return [p[0], p[1]]; });
      [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].forEach(function(cl){ var k = cl[0], v = cl[1], sg = cl[2], Qg = [], n = Pg.length; for (var i = 0; i < n; i++){ var a = Pg[i], b = Pg[(i + 1) % n], ia = (a[k] - v) * sg >= -1e-9, ib = (b[k] - v) * sg >= -1e-9;
          if (ia) Qg.push(a); if (ia !== ib){ var f = (v - a[k]) / (b[k] - a[k]); Qg.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } Pg = Qg; });
      return Pg; };
    var polyCen = function(Pg){ var a = 0, cx = 0, cy = 0; for (var i = 0; i < Pg.length; i++){ var p = Pg[i], q = Pg[(i + 1) % Pg.length], f = p[0] * q[1] - q[0] * p[1]; a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; } return Math.abs(a) < 1e-6 ? [Pg[0][0], Pg[0][1]] : [cx / (3 * a), cy / (3 * a)]; };
    var polyArea = function(Pg){ var s = 0; for (var i = 0; i < Pg.length; i++){ var a = Pg[i], b = Pg[(i + 1) % Pg.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
    var hullArea = function(pp){ var p = pp.slice().sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }), cr = function(o, a, b){ return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
      for (i = 0; i < p.length; i++){ while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
      for (i = p.length - 1; i >= 0; i--){ while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
      lo.pop(); up.pop(); return polyArea(lo.concat(up)); };
    /* 縦横の材（ax・c・a〜b）の端が、斜めの辺に当たっているか。sk＝斜めに切る分の長さ（材の幅 105 の半分 ÷ 当たる角度の tan。足りないより余る方・300 まで） */
    var dEnds = function(q){ var o = {a: null, b: null, sk: 0}; PD.forEach(function(e){ var h = dHit(e, q.ax, q.c); if (!h) return; var tn = Math.abs(q.ax === "x" ? e.uy / e.ux : e.ux / e.uy), add = Math.min(300, Math.round(52.5 / Math.max(tn, 0.01))); if (Math.abs(h.t - q.a) <= 2){ o.a = e; o.sk += add; } else if (Math.abs(h.t - q.b) <= 2){ o.b = e; o.sk += add; } }); return (o.a || o.b) ? o : null; };
    /* 1階の耐力壁（筋交い・面材）の区間 */
    var TW = [], TWD = []; try { var WS = withSnap(pure(1), function(){ return wallSegs406core(1); }); (WS.segs || []).forEach(function(sg){ if (!sg.kind || sg.kind === "none") return; var hx = Math.abs(sg.A.y - sg.B.y) < 1;
        if (!hx && Math.abs(sg.A.x - sg.B.x) >= 1){ TWD.push({A: [sg.A.x, sg.A.y], B: [sg.B.x, sg.B.y], kind: sg.kind}); return; }   /* CAD-1211：斜めの壁の耐力壁 */
        TW.push({ax: hx ? "x" : "y", c: hx ? sg.A.y : sg.A.x, a: Math.min(hx ? sg.A.x : sg.A.y, hx ? sg.B.x : sg.B.y), b: Math.max(hx ? sg.A.x : sg.A.y, hx ? sg.B.x : sg.B.y), ext: !!sg.ext, kind: sg.kind}); }); } catch(e){}
    out.tw = TW;
    /* 平屋：屋根の梁を受ける内部の桁の通り（その下の壁は立ち上がり） */
    var SUP = []; if (!(K && K.two)){ try { SUP = (withSnap(pure(1), function(){ return intLines406(); }).sup || []).map(function(l){ return {ax: l.axis === "y" ? "x" : "y", c: l.c}; }); } catch(e){} }
    /* 内部の立ち上がり（線ごとに区間をまとめる） */
    var LN = {}, lineOf = function(ax, c){ var k = ax + Math.round(c); return LN[k] || (LN[k] = {ax: ax, c: c, segs: [], iv: []}); };
    var uni = function(L){ var g = L.segs.slice().sort(function(a, b){ return a.a - b.a; }), iv = []; g.forEach(function(q){ var last = iv[iv.length - 1]; if (last && q.a <= last[1] + 1) last[1] = Math.max(last[1], q.b); else iv.push([q.a, q.b]); }); L.iv = PD.length ? clipIv(L.ax, L.c, iv) : iv; };
    var lines = function(ax){ return Object.keys(LN).map(function(k){ return LN[k]; }).filter(function(L){ return !ax || L.ax === ax; }); };
    var onPerim = function(x, y){ return PE.some(function(e){ var c = e.ax === "x" ? y : x, t = e.ax === "x" ? x : y; return Math.abs(c - e.c) <= 2 && t >= e.a - 2 && t <= e.b + 2; }) || PD.some(function(e){ return onD(e, x, y); }); };
    var onRise = function(x, y, skip){ return lines().some(function(L){ if (L === skip) return false; var c = L.ax === "x" ? y : x, t = L.ax === "x" ? x : y; return Math.abs(c - L.c) <= 2 && L.iv.some(function(v){ return t >= v[0] - 2 && t <= v[1] + 2; }); }); };
    W1.forEach(function(w){ if (w.ext) return; var mid = w.ax === "x" ? [(w.a + w.b) / 2, w.c] : [w.c, (w.a + w.b) / 2]; if (onPerim(mid[0], mid[1])) return;   /* 外まわりの線に乗った間仕切りは外まわりの扱い */
      var why = null, bws = BEAR.filter(function(q){ return q.why !== "浴室・土間のふち" && q.ax === w.ax && Math.abs(q.c - w.c) <= 2 && q.b > w.a + 1 && q.a < w.b - 1; });
      if (TW.some(function(t){ return t.ax === w.ax && Math.abs(t.c - w.c) <= 2 && t.b > w.a + 1 && t.a < w.b - 1; })) why = "耐力壁";
      else if (bws.length){ bws.forEach(function(q){ var a2 = Math.max(q.a, w.a), b2 = Math.min(q.b, w.b); if (b2 - a2 > 1) lineOf(w.ax, w.c).segs.push({a: a2, b: b2, why: q.why === "2階の壁の下" ? "2階の壁の下" : "梁を受ける柱"}); }); return; }
      else if (SUP.some(function(l){ return l.ax === w.ax && Math.abs(l.c - w.c) <= 2; })) why = "屋根の梁";
      if (why) lineOf(w.ax, w.c).segs.push({a: w.a, b: w.b, why: why}); });
    /* 浴室・土間のふち（外まわりでない所） */
    Z.forEach(function(z){ [["x", z.y0, z.x0, z.x1], ["x", z.y1, z.x0, z.x1], ["y", z.x0, z.y0, z.y1], ["y", z.x1, z.y0, z.y1]].forEach(function(e){ var m = e[0] === "x" ? [(e[2] + e[3]) / 2, e[1]] : [e[1], (e[2] + e[3]) / 2]; if (onPerim(m[0], m[1]) || !inPoly(poly, m[0], m[1])) return;
        /* CAD-1075：ふちが外まわりの立ち上がりのすぐ内側（160以内）を並んで走る時は、外まわりの立ち上がりがふちを兼ねる（前は 75mm 内側にもう1本立って二重になっていた。壁の内面まで土間を描いた家） */
        var mt1075 = e[0] === "x" ? m[0] : m[1]; if (PE.some(function(q){ return q.ax === e[0] && Math.abs(q.c - e[1]) <= 160 && mt1075 >= q.a - 2 && mt1075 <= q.b + 2; })) return;
        lineOf(e[0], e[1]).segs.push({a: e[2], b: e[3], why: z.k === "ub" ? "浴室のふち" : "土間のふち"}); }); });
    /* 平屋：屋根の梁を受ける内部の桁の通りは、建物の端から端まで（桁を受ける柱がこの線の上に立つ） */
    SUP.forEach(function(l){ var vs = []; poly.forEach(function(p){ var v = l.ax === "x" ? p[0] : p[1]; if (!vs.some(function(u){ return Math.abs(u - v) < 1; })) vs.push(v); }); vs.sort(function(a, b){ return a - b; });
      for (var i = 0; i + 1 < vs.length; i++){ var m = (vs[i] + vs[i + 1]) / 2, px = l.ax === "x" ? m : l.c, py = l.ax === "x" ? l.c : m; if (onPerim(px, py) || !inPoly(poly, px, py)) continue; lineOf(l.ax, l.c).segs.push({a: vs[i], b: vs[i + 1], why: "屋根の梁"}); } });
    lines().forEach(uni);
    /* 端を、1,820以内にある立ち上がり（外まわり・内部）まで延ばして閉じる */
    var reach = function(L, t, dir){ var best = null, chk = function(c2){ var d = (c2 - t) * dir; if (d > 1 && (best === null || d < best)) best = d; };
      PE.forEach(function(e){ if (e.ax === L.ax) return; if (L.c >= e.a - 2 && L.c <= e.b + 2) chk(e.c); }); PD.forEach(function(e){ var h = dHit(e, L.ax, L.c); if (h) chk(h.t); }); lines(L.ax === "x" ? "y" : "x").forEach(function(Q){ if (Q.iv.some(function(v){ return L.c >= v[0] - 2 && L.c <= v[1] + 2; })) chk(Q.c); }); return best; };
    for (var it = 0; it < 20; it++){ var ch = false; lines().forEach(uni);
      lines().some(function(L){ return L.iv.some(function(v){ return [[v[0], -1], [v[1], 1]].some(function(e){ var pt = L.ax === "x" ? [e[0], L.c] : [L.c, e[0]]; if (onPerim(pt[0], pt[1]) || onRise(pt[0], pt[1], L)) return false; var d = reach(L, e[0], e[1]); if (d !== null && d <= 1821){ L.segs.push(e[1] > 0 ? {a: e[0], b: e[0] + d, why: "つなぎ"} : {a: e[0] - d, b: e[0], why: "つなぎ"}); ch = true; return true; } return false; }); }); });
      if (!ch) break; }
    lines().forEach(uni);
    /* ます（立ち上がりで囲まれた1区画）に分ける。大きすぎるますは割る */
    var cellsOf = function(){ var xs = [], ys = [], add = function(a, v){ if (!a.some(function(u){ return Math.abs(u - v) < 1; })) a.push(v); };
      poly.forEach(function(p){ add(xs, p[0]); add(ys, p[1]); }); lines("y").forEach(function(L){ add(xs, L.c); }); lines("x").forEach(function(L){ add(ys, L.c); }); lines("x").forEach(function(L){ L.iv.forEach(function(v){ add(xs, v[0]); add(xs, v[1]); }); }); lines("y").forEach(function(L){ L.iv.forEach(function(v){ add(ys, v[0]); add(ys, v[1]); }); });
      xs.sort(function(a, b){ return a - b; }); ys.sort(function(a, b){ return a - b; });
      var nx = xs.length - 1, ny = ys.length - 1, id = [], inn = [], blocked = function(ax, c, t){ return lines(ax).some(function(L){ return Math.abs(L.c - c) <= 1 && L.iv.some(function(v){ return t > v[0] + 1 && t < v[1] - 1; }); }); };
      /* CAD-1211：斜めの辺が通る格子のますは、外形で切った形（cut）で見る。家の中の分が 100×100mm より広ければ、ますに入れる */
      var CA1211 = {}, cellCut = function(i, j){ var k = i + "," + j; if (CA1211[k] !== undefined) return CA1211[k]; var x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], v = null;
        if (PD.some(function(e){ return Math.min(e.A[0], e.B[0]) < x1 - 1 && Math.max(e.A[0], e.B[0]) > x0 + 1 && Math.min(e.A[1], e.B[1]) < y1 - 1 && Math.max(e.A[1], e.B[1]) > y0 + 1; })){ var pg = clipRect(x0, y0, x1, y1); v = {pg: pg, area: polyArea(pg)}; }
        CA1211[k] = v; return v; };
      for (var i = 0; i < nx; i++){ id.push([]); inn.push([]); for (var j = 0; j < ny; j++){ id[i].push(-1); var cc1211 = PD.length ? cellCut(i, j) : null; inn[i].push(cc1211 ? cc1211.area > 10000 : (inPoly(poly, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2) && !onPerim((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2))); } }
      var regs = [];
      for (var i0 = 0; i0 < nx; i0++) for (var j0 = 0; j0 < ny; j0++){ if (!inn[i0][j0] || id[i0][j0] >= 0) continue; var r = {id: regs.length, cells: [], x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, area: 0, pts: [], sx: 0, sy: 0}, st = [[i0, j0]]; id[i0][j0] = r.id;
        while (st.length){ var q = st.pop(), ci = q[0], cj = q[1]; r.cells.push(q); r.x0 = Math.min(r.x0, xs[ci]); r.x1 = Math.max(r.x1, xs[ci + 1]); r.y0 = Math.min(r.y0, ys[cj]); r.y1 = Math.max(r.y1, ys[cj + 1]); var ck1211 = PD.length ? cellCut(ci, cj) : null; r.area += ck1211 ? ck1211.area : (xs[ci + 1] - xs[ci]) * (ys[cj + 1] - ys[cj]); if (PD.length){ (ck1211 ? ck1211.pg : [[xs[ci], ys[cj]], [xs[ci + 1], ys[cj]], [xs[ci + 1], ys[cj + 1]], [xs[ci], ys[cj + 1]]]).forEach(function(p){ r.pts.push(p); }); var cn1211 = ck1211 ? polyCen(ck1211.pg) : [(xs[ci] + xs[ci + 1]) / 2, (ys[cj] + ys[cj + 1]) / 2], ar1211 = ck1211 ? ck1211.area : (xs[ci + 1] - xs[ci]) * (ys[cj + 1] - ys[cj]); r.sx += cn1211[0] * ar1211; r.sy += cn1211[1] * ar1211; }
          var my = (ys[cj] + ys[cj + 1]) / 2, mx = (xs[ci] + xs[ci + 1]) / 2;
          [[ci + 1, cj, "y", xs[ci + 1], my], [ci - 1, cj, "y", xs[ci], my], [ci, cj + 1, "x", ys[cj + 1], mx], [ci, cj - 1, "x", ys[cj], mx]].forEach(function(nb){ var a = nb[0], b = nb[1]; if (a < 0 || b < 0 || a >= nx || b >= ny || !inn[a][b] || id[a][b] >= 0) return; if (blocked(nb[2], nb[3], nb[4])) return; id[a][b] = r.id; st.push([a, b]); }); }
        if (PD.length && r.pts.length){ r.x0 = r.y0 = Infinity; r.x1 = r.y1 = -Infinity; r.pts.forEach(function(p){ r.x0 = Math.min(r.x0, p[0]); r.x1 = Math.max(r.x1, p[0]); r.y0 = Math.min(r.y0, p[1]); r.y1 = Math.max(r.y1, p[1]); }); }   /* CAD-1211：斜めで切れたますは、切った形の大きさ */
        r.w = r.x1 - r.x0; r.h = r.y1 - r.y0; r.rect = PD.length ? (hullArea(r.pts) - r.area < 1000) : Math.abs(r.area - r.w * r.h) < 1000; r.cut = PD.length ? Math.abs(r.area - r.w * r.h) >= 1000 : false; delete r.pts; if (r.cut && r.area > 0){ r.cx = r.sx / r.area; r.cy = r.sy / r.area; } delete r.sx; delete r.sy;   /* 斜めの家：へこみの無い形（四角を斜めで切った形）なら「四角」の扱い */ r.short = Math.min(r.w, r.h); r.long = Math.max(r.w, r.h); var zc = inZone((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); r.kind = zc ? zc.k : "floor"; regs.push(r); }
      return {xs: xs, ys: ys, id: id, regs: regs, at: function(x, y){ for (var i = 0; i < nx; i++) if (x > xs[i] && x < xs[i + 1]) for (var j = 0; j < ny; j++) if (y > ys[j] && y < ys[j + 1]) return id[i][j]; return -1; }}; };
    var CG = cellsOf();
    /* CAD-1080（翔伍 12/12「1番をすすめて」）：重さを受ける柱（梁・2階の柱を受ける柱）なのに、下に立ち上がりが無い柱。
       間仕切りの壁が無い所に立つ柱（続き間の境の柱など）は、壁を見て決める立ち上がりからもれるので、ここで拾って下に基礎を通す */
    var needCols = function(){ return P1.filter(function(p){ return NC(p.x, p.y) > 0.05 && !onPerim(p.x, p.y) && !onRise(p.x, p.y); }); };
    for (var sp = 0; sp < 30; sp++){
      var big = CG.regs.filter(function(r){ return r.short > CSHORT + 1 || r.long > CLONG + 1 || r.area > CAREA + 1 || (r.kind === "floor" && r.short - 75 > 4000); }).sort(function(a, b){ if (Math.abs(b.area - a.area) > 1) return b.area - a.area; var ka = cKey((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2), kb = cKey((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); return cLess(ka, kb) ? -1 : cLess(kb, ka) ? 1 : 0; })[0]; if (!big) break;   /* CAD-985：大引（土台から土台・4m材）が4mを超えるますも割る（翔伍 12/08） */
      /* 四角でない大きいます：新しい線で切る前に、途中で止まっている立ち上がりを先までつないで閉じる（いちばん短い所から） */
      if (!big.rect){ var gapBest = null;
        lines().forEach(function(L){ L.iv.forEach(function(v){ [[v[0], -1], [v[1], 1]].forEach(function(e){ var pt = L.ax === "x" ? [e[0], L.c] : [L.c, e[0]]; if (onPerim(pt[0], pt[1])) return;
              var d = reach(L, e[0], e[1]); if (d === null) return; var m = e[0] + e[1] * d / 2, A = L.ax === "x" ? CG.at(m, L.c - 30) : CG.at(L.c - 30, m), B = L.ax === "x" ? CG.at(m, L.c + 30) : CG.at(L.c + 30, m); if (A !== big.id || B !== big.id) return;
              var gk1198 = L.ax === "x" ? cKey(m, L.c) : cKey(L.c, m); if (!gapBest || d < gapBest.d - 0.5 || (Math.abs(d - gapBest.d) <= 0.5 && cLess(gk1198, gapBest.k))) gapBest = {L: L, a: e[1] > 0 ? e[0] : e[0] - d, b: e[1] > 0 ? e[0] + d : e[0], d: d, k: gk1198}; }); }); });
        if (gapBest){ gapBest.L.segs.push({a: gapBest.a, b: gapBest.b, why: "つなぎ"}); lines().forEach(uni); CG = cellsOf(); continue; } }
      var cutY = big.w >= big.h, cax = cutY ? "y" : "x", lo = cutY ? big.x0 : big.y0, hi = cutY ? big.x1 : big.y1, o0 = cutY ? bb.x0 : bb.y0, mid = (lo + hi) / 2, gc = o0 + rnd1198((mid - o0) / PIT, cutY ? MK.fx : MK.fy) * PIT; if (gc - lo < PIT - 1 || hi - gc < PIT - 1) gc = mid;
      /* CAD-1080：ますの中に「下に基礎が無い、重さを受ける柱」がある時は、割る線をその柱の下に通す（前は ますのまん中で割って、柱の下に基礎が無いままだった）。
         柱を通る たて・よこの線のうち、割った2つが ますの決まりの大きさに入る物。その中で 立ち上がりが短い方 → まん中に近い方。入る物が無ければ、いつもの向きで柱を通る線 */
      var colCut = null, okPart = function(w, h, kind){ var sh = Math.min(w, h), lg = Math.max(w, h); return sh <= CSHORT + 1 && lg <= CLONG + 1 && w * h <= CAREA + 1 && !(kind === "floor" && sh - 75 > 4000); };
      needCols().forEach(function(p){ if (!(p.x > big.x0 + 1 && p.x < big.x1 - 1 && p.y > big.y0 + 1 && p.y < big.y1 - 1)) return; if (![[30, 30], [-30, 30], [30, -30], [-30, -30]].some(function(d){ return CG.at(p.x + d[0], p.y + d[1]) === big.id; })) return;
        [true, false].forEach(function(cy){ var l2 = cy ? big.x0 : big.y0, h2 = cy ? big.x1 : big.y1, c = cy ? p.x : p.y, len = cy ? big.h : big.w; if (c <= l2 + 454 || c >= h2 - 454) return;
          var ok2 = cy ? (okPart(c - l2, big.h, big.kind) && okPart(h2 - c, big.h, big.kind)) : (okPart(big.w, c - l2, big.kind) && okPart(big.w, h2 - c, big.kind)); if (!ok2 && cy !== cutY) return;
          var sc = [ok2 ? 0 : 1, len, Math.abs(c - (l2 + h2) / 2)];
          if (!colCut || sc[0] < colCut.sc[0] || (sc[0] === colCut.sc[0] && (sc[1] < colCut.sc[1] - 1 || (Math.abs(sc[1] - colCut.sc[1]) <= 1 && sc[2] < colCut.sc[2])))) colCut = {cy: cy, c: c, sc: sc}; }); });
      if (colCut){ cutY = colCut.cy; cax = cutY ? "y" : "x"; }
      /* 割る線は、近く（±910）に1階の間仕切りがあればその下に */
      var bestW = null; W1.forEach(function(w){ if (w.ext || w.ax !== cax || w.c <= lo + 454 || w.c >= hi - 454 || Math.abs(w.c - mid) > 911) return; var t0 = cutY ? big.y0 : big.x0, t1 = cutY ? big.y1 : big.x1; if (w.b <= t0 + 1 || w.a >= t1 - 1) return; if (lines(cax).some(function(L){ return Math.abs(L.c - w.c) <= 1; })) return; var fw1198 = fOf(cax === "y" ? "x" : "y"); if (bestW === null || Math.abs(w.c - mid) < Math.abs(bestW - mid) - 0.5 || (Math.abs(Math.abs(w.c - mid) - Math.abs(bestW - mid)) <= 0.5 && fw1198 * w.c < fw1198 * bestW)) bestW = w.c; });
      var cc = colCut ? colCut.c : (bestW !== null ? bestW : gc), ivs = [];
      big.cells.forEach(function(q){ var a0 = cutY ? CG.xs[q[0]] : CG.ys[q[1]], a1 = cutY ? CG.xs[q[0] + 1] : CG.ys[q[1] + 1]; if (!(cc > a0 - 1 && cc < a1 + 1)) return; if (Math.abs(cc - a1) <= 1 && !(Math.abs(cc - a0) <= 1)) return; ivs.push(cutY ? [CG.ys[q[1]], CG.ys[q[1] + 1]] : [CG.xs[q[0]], CG.xs[q[0] + 1]]); });
      if (!ivs.length){ out.warn.push({lv: 1, t: "基礎の1ますが大きい所があります（" + (big.w / 1000).toFixed(2) + "×" + (big.h / 1000).toFixed(2) + "m）", p: [(big.x0 + big.x1) / 2, (big.y0 + big.y1) / 2]}); break; }
      ivs.forEach(function(v){ lineOf(cax, cc).segs.push({a: v[0], b: v[1], why: colCut ? "ますを割る（重さを受ける柱の下）" : bestW !== null ? "ますを割る（間仕切りの下）" : "ますを割る"}); }); lines().forEach(uni); CG = cellsOf();
    }
    /* CAD-1080：ますは決まりの大きさでも、重さを受ける柱の下に基礎が無い時：柱を通る立ち上がりを、両側の立ち上がり・外まわりまで通す（途中で止めない。
       途中で止めると、床組の大引が土台の端をまたぐ収まりになる）。たて・よこのうち短い方。柱が間取りの線（壁の無い開口の線もふくむ）の上なら、その線に沿う方を先に（910 まで長くてもよい） */
    var RR1080 = R1.runs || [], onRun1080 = function(p, ax){ return RR1080.some(function(w){ return ax === "y" ? (Math.abs(w.ax - w.bx) < 1 && Math.abs(w.ax - p.x) <= 2 && p.y >= Math.min(w.ay, w.by) - 2 && p.y <= Math.max(w.ay, w.by) + 2) : (Math.abs(w.ay - w.by) < 1 && Math.abs(w.ay - p.y) <= 2 && p.x >= Math.min(w.ax, w.bx) - 2 && p.x <= Math.max(w.ax, w.bx) + 2); }); };
    for (var cn = 0; cn < 12; cn++){ var nd = needCols().sort(function(a, b){ return NC(b.x, b.y) - NC(a.x, a.y); })[0]; if (!nd) break;
      var opts = []; [["x", nd.y, nd.x], ["y", nd.x, nd.y]].forEach(function(o){ var dp = reach({ax: o[0], c: o[1]}, o[2], 1), dm = reach({ax: o[0], c: o[1]}, o[2], -1); if (dp === null && dm === null) return; opts.push({ax: o[0], c: o[1], a: o[2] - (dm || 0), b: o[2] + (dp || 0), len: (dp || 0) + (dm || 0), open: dp === null || dm === null, run: onRun1080(nd, o[0])}); });
      if (!opts.length) break;
      var lmin = Math.min.apply(null, opts.map(function(o){ return o.len + (o.open ? 1e6 : 0); })); opts.sort(function(a, b){ var la = a.len + (a.open ? 1e6 : 0), lb = b.len + (b.open ? 1e6 : 0), ra = (a.run && la <= lmin + 911) ? 0 : 1, rb = (b.run && lb <= lmin + 911) ? 0 : 1; return ra - rb || la - lb; });
      lineOf(opts[0].ax, opts[0].c).segs.push({a: opts[0].a, b: opts[0].b, why: "重さを受ける柱の下"}); lines().forEach(uni); CG = cellsOf(); }
    /* CAD-897：四角でないます（大きさは決まりの中）も、途中で止まっている立ち上がりを、1,820以内にある先の立ち上がりまでつないで四角にする。
       基礎の立ち上がり（基礎の梁）は途中で止めず、次の立ち上がりまで通す。ドアの下になる所は、あとで人通口になる */
    for (var nr = 0; nr < 20; nr++){ var nq = CG.regs.filter(function(r){ return !r.rect; }); if (!nq.length) break; var gb = null;
      nq.forEach(function(rg){ lines().forEach(function(L){ L.iv.forEach(function(v){ [[v[0], -1], [v[1], 1]].forEach(function(e){ var pt = L.ax === "x" ? [e[0], L.c] : [L.c, e[0]]; if (onPerim(pt[0], pt[1])) return;
              var d = reach(L, e[0], e[1]); if (d === null || d > 1821) return; var m = e[0] + e[1] * d / 2, A = L.ax === "x" ? CG.at(m, L.c - 30) : CG.at(L.c - 30, m), B = L.ax === "x" ? CG.at(m, L.c + 30) : CG.at(L.c + 30, m); if (A !== rg.id || B !== rg.id) return;
              var gk1198 = L.ax === "x" ? cKey(m, L.c) : cKey(L.c, m); if (!gb || d < gb.d - 0.5 || (Math.abs(d - gb.d) <= 0.5 && cLess(gk1198, gb.k))) gb = {L: L, a: e[1] > 0 ? e[0] : e[0] - d, b: e[1] > 0 ? e[0] + d : e[0], d: d, k: gk1198}; }); }); }); });
      if (!gb) break; gb.L.segs.push({a: gb.a, b: gb.b, why: "つなぎ"}); lines().forEach(uni); CG = cellsOf(); }
    out.cells = CG.regs.map(function(r){ var o = {id: r.id, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, w: r.w, h: r.h, area: r.area, rect: r.rect, kind: r.kind, short: r.short, long: r.long}; if (r.cut){ o.cut = true; o.cx = r.cx; o.cy = r.cy; } return o; });   /* CAD-1211：cut＝斜めの辺で切れたます（cx・cy＝切った形の真ん中） */
    lines().forEach(function(L){ L.iv.forEach(function(v){ var why = {}; L.segs.forEach(function(g){ if (g.b > v[0] + 1 && g.a < v[1] - 1) why[g.why] = 1; }); out.rises.push({ax: L.ax, c: L.c, a: v[0], b: v[1], why: Object.keys(why)}); }); });
    out.riseM = out.rises.reduce(function(m, r){ return m + r.b - r.a; }, 0) / 1000;
    /* 人通口：床下点検口（ふつうは洗面所）のますを起点に、床下のます全部へ、いちばん少ない数でつなぐ（木の形）。
       ・土間のますは埋めるので開けない。浴室のますは行き止まり（浴室の下は通り抜けない）。床が土間・置き床の家は開けない。
       ・耐力壁の下には開けない。重い柱からは300以上離す（そこしか無い時だけ、柱の際をよけて開ける＝near）。ドアの下を優先。
       ・土台の端（立ち上がりの線の端）から 600 より近い所は、端のアンカーが入らなくなるので後回し（CAD-1226。posOf の endBlk）。
       ・遠回りより、起点に近い方から入る（洗面所のとなりの浴室・トイレは、洗面所の側から）。 */
    var heavy = function(x, y){ return NC(x, y) >= JHEAVY; };
    var SUBS = [];
    out.rises.forEach(function(r){ var cuts = [r.a, r.b]; out.rises.forEach(function(q){ if (q.ax === r.ax) return; if (q.c > r.a + 1 && q.c < r.b - 1 && r.c >= q.a - 2 && r.c <= q.b + 2) cuts.push(q.c); }); PE.forEach(function(e){ if (e.ax === r.ax) return; if (e.c > r.a + 1 && e.c < r.b - 1 && r.c >= e.a - 2 && r.c <= e.b + 2) cuts.push(e.c); });
      cuts.sort(function(a, b){ return a - b; });
      for (var i = 0; i + 1 < cuts.length; i++){ var a = cuts[i], b = cuts[i + 1]; if (b - a < JW + 300) continue; var m = (a + b) / 2, A = r.ax === "x" ? CG.at(m, r.c - 60) : CG.at(r.c - 60, m), B = r.ax === "x" ? CG.at(m, r.c + 60) : CG.at(r.c + 60, m); if (A < 0 || B < 0 || A === B) continue; SUBS.push({r: r, a: a, b: b, m: m, A: A, B: B}); } });
    var posOf = function(sb, strict){ var r = sb.r, a = sb.a, b = sb.b, m = sb.m;
      var okAt = function(t){ if (t - JW / 2 < a + 150 || t + JW / 2 > b - 150) return false; if (TW.some(function(w){ return w.ax === r.ax && Math.abs(w.c - r.c) <= 2 && w.b > t - JW / 2 - 1 && w.a < t + JW / 2 + 1; })) return false;
        return !P1.some(function(p){ var c = r.ax === "x" ? p.y : p.x, u = r.ax === "x" ? p.x : p.y; return Math.abs(c - r.c) <= 2 && Math.abs(u - t) < ((strict && heavy(p.x, p.y)) ? JW / 2 + 300 : JW / 2 + 60); }); };
      /* CAD-1226：土台の端（立ち上がりの線の端＝T字・角の仕口）のすぐ横に人通口を開けると、端のアンカー（仕口の上木の端・端から200）が入らなくなる
         （アンカーは人通口の端から100以内に置けない。確認の家・くじの家で「端から 950〜1,110」。見回りの記録 D13e）。
         端から 600 より近い所（＝端から200のアンカーの所まで塞ぐ）は後回し（endBlk）。ドアが壁の端にある時は、ドアの下のまま、端から 610 の所へずらした所（0.5）を先に当たる（ずらすのは 300 まで）。
         ほかに開けられる所が無い時（910 のますなど）だけ、今まで通り端のすぐ横に開ける */
      var endBlk = function(t){ return t < r.a + 600 - 0.5 || t > r.b - 600 + 0.5; }, doorC = function(t){ cand.push([0, t]); if (!endBlk(t) || r.b - r.a < 1200) return; var sh = (S.modul === "1000") ? 600 : 610, ts = Math.min(Math.max(t, r.a + sh), r.b - sh); if (Math.abs(ts - t) <= 300 && ts > a && ts < b) cand.push([0.5, ts]); };   /* 610＝人通口（幅600）の端が、端から 910 の通り芯にそろう（図面の数字が半端にならない） */
      var cand = []; W1.forEach(function(w){ if (w.ax !== r.ax || Math.abs(w.c - r.c) > 2) return; w.ops.forEach(function(o){ var t = (o[0] + o[1]) / 2; if (t > a && t < b) doorC(t); }); });
      Z.forEach(function(z){ if (z.door && z.door.ax === r.ax && Math.abs(z.door.c - r.c) <= 2 && z.door.t > a && z.door.t < b) doorC(z.door.t); });   /* 浴室の入口の下 */
      for (var t2 = a + 455; t2 < b; t2 += 227.5) cand.push([1, t2]);
      var fj1198 = fOf(r.ax); cand.sort(function(u, v){ if (u[0] !== v[0]) return u[0] - v[0]; var du = Math.abs(u[1] - m), dv = Math.abs(v[1] - m); return Math.abs(du - dv) > 0.5 ? du - dv : fj1198 * u[1] - fj1198 * v[1]; });
      for (var ps1226 = 0; ps1226 < 2; ps1226++) for (var k = 0; k < cand.length; k++){ var t1226 = cand[k][1]; if ((ps1226 || !endBlk(t1226)) && okAt(t1226)) return {t: t1226, door: cand[k][0] < 1}; }
      return null; };
    var crawlOK = S.floor !== "doma" && S.floor !== "oki", crawl = function(i){ return i >= 0 && (CG.regs[i].kind === "floor" || CG.regs[i].kind === "ub"); };
    var hatch = null, TK = (sn1.tenken || []).filter(function(o){ return o && isFinite(o.x) && isFinite(o.y); }), RN = (sn1.roomNames || []).filter(function(q){ return q && q.p && q.name; });
    /* CAD-1224（見回りのくじの家 #20813028）：点（床下点検口・部屋の名前の字）が立ち上がりの線の真上にある時、どちらのますに入れるかを
       「画面の右下」（x+0.5・y+0.5）で決めていた。家を180°回すと反対側のますが起点になり、人通口のつなぎ方が変わって、
       地中梁の数・土台の継ぎ目・小つなぎの本数まで変わっていた（地中梁 1か所⇄2か所）。家の形から決めた向き（MK）の先の方から順に、まわりの4つのますを当たる
       （向きが +,+ の家は、今までと同じます。右下が床のますでない時は、ほかの3つの中の床のます） */
    var tryPt = function(x, y, how, placed){ if (hatch) return; var id = -1, ds1224 = [[MK.fx, MK.fy], [-MK.fx, MK.fy], [MK.fx, -MK.fy], [-MK.fx, -MK.fy]];
      for (var k1224 = 0; k1224 < 4 && id < 0; k1224++){ var c1224 = CG.at(x + 0.5 * ds1224[k1224][0], y + 0.5 * ds1224[k1224][1]); if (c1224 >= 0 && CG.regs[c1224].kind === "floor") id = c1224; }
      if (id >= 0) hatch = {x: x, y: y, cell: id, how: how, placed: !!placed}; };
    TK.forEach(function(o){ if (o.k === "yukaten" || o.k === "floor" || o.k === "yukashu") tryPt(o.x, o.y, "床下点検口", true); });
    RN.forEach(function(q){ if (/洗面|脱衣/.test(q.name)) tryPt(q.p[0], q.p[1], "洗面所"); });
    TK.forEach(function(o){ if (o.k === "senmen" || o.k === "senpan") tryPt(o.x, o.y, "洗面所"); });
    RN.forEach(function(q){ if (/キッチン|台所|DK/.test(q.name)) tryPt(q.p[0], q.p[1], "キッチン"); });
    TK.forEach(function(o){ if (o.k === "kitchen") tryPt(o.x, o.y, "キッチン"); });
    if (!hatch){ var bigc = null; CG.regs.forEach(function(r){ if (r.kind !== "floor") return; if (!bigc || r.area > bigc.area + 1 || (Math.abs(r.area - bigc.area) <= 1 && cLess(cKey((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2), cKey((bigc.x0 + bigc.x1) / 2, (bigc.y0 + bigc.y1) / 2)))) bigc = r; }); if (bigc) hatch = {x: bigc.cut ? bigc.cx : (bigc.x0 + bigc.x1) / 2, y: bigc.cut ? bigc.cy : (bigc.y0 + bigc.y1) / 2, cell: bigc.id, how: "広い床下", placed: false}; }
    out.hatch = crawlOK ? hatch : null;
    /* CAD-1227（翔伍 12/29「全部やって」の3）：床下点検口・床下収納庫が、基礎の立ち上がり（幅150・上に土台）の上に掛かっている時は、チェックに出す（赤）。
       土台は切れないので、そこには付かない。立ち上がりは壁の下だけでなく、アプリが足した線（ますを割る・重さを受ける柱の下・つなぎ）にもある
       ＝平面図では見えないので、置けてしまって、何も言われなかった。置いた時・動かした時は、その場で理由も出す（下の hatchSay1227）。
       hatchTk＝床の点検口・収納庫の四角（見回りの網6 D15r が、自分で重なりを確かめる） */
    out.hatchOn = []; out.hatchTk = [];
    TK.forEach(function(o){ if (!(o.k === "yukaten" || o.k === "floor" || o.k === "yukashu")) return;
      var ew = (+o.w || 600) / 2, ed = (o.k === "yukaten" ? (+o.d || 560) : (+o.w || 600)) / 2, sw = o.k === "yukaten" && (o.dir === "e" || o.dir === "w"), hx = sw ? ed : ew, hy = sw ? ew : ed, HW = 75, hit = null;
      out.hatchTk.push({k: o.k, x: o.x, y: o.y, hx: hx, hy: hy});
      var band = function(ax, c, a, b){ if (hit) return; var cc = ax === "x" ? o.y : o.x, tt = ax === "x" ? o.x : o.y, hc = ax === "x" ? hy : hx, ht = ax === "x" ? hx : hy; if (Math.abs(cc - c) < hc + HW - 0.5 && tt + ht > a - HW + 0.5 && tt - ht < b + HW - 0.5) hit = {ax: ax, c: c}; };
      out.rises.forEach(function(r){ band(r.ax, r.c, r.a, r.b); }); PE.forEach(function(e){ if (!e.house) band(e.ax, e.c, e.a, e.b); });
      PD.forEach(function(e){ if (hit || e.house) return; for (var s1227 = 0; s1227 <= e.L && !hit; s1227 += 50){ var px = e.A[0] + e.ux * s1227, py = e.A[1] + e.uy * s1227; if (Math.abs(px - o.x) < hx + HW - 0.5 && Math.abs(py - o.y) < hy + HW - 0.5) hit = {ax: "d", c: e.i}; } });
      if (!hit) return; var nm = o.k === "yukashu" ? "床下収納庫" : "床下点検口";
      out.hatchOn.push({k: o.k, x: o.x, y: o.y, ax: hit.ax, c: hit.c, say: nm + "が、基礎の立ち上がり（土台）の上に掛かっています", say2: "土台は切れないので、ここには付きません。立ち上がり（壁の下と、アプリが足した線）をよけた所へ動かしてください。線の場所は、図面集の基礎伏図で見られます"});
      out.warn.push({lv: 2, t: nm + "が、基礎の立ち上がり（土台）の上に掛かっています：土台は切れないので、ここには付きません。立ち上がりの芯から 75mm 以上 離して、床下に入れる所へ動かしてください", p: [o.x, o.y]}); });
    var NR = CG.regs.length, dist = [], par = [], via = [], fin = [], adj = [];
    for (var ci = 0; ci < NR; ci++){ dist.push(Infinity); par.push(-1); via.push(null); fin.push(false); adj.push([]); }
    SUBS.forEach(function(sb){ if (!crawl(sb.A) || !crawl(sb.B)) return; adj[sb.A].push({sb: sb, to: sb.B}); adj[sb.B].push({sb: sb, to: sb.A}); });
    /* CAD-1198：重さを受ける通り（耐力壁・柱・2階の壁・屋根の梁の下）を切る人通口は、地中梁の補強が要る（kisoJin の B）。
       同じ近さで行ける道が2つある時は、補強の軽い道を取る（前は ますの番号順＝画面の左上から、で決まっていて、鏡に映した家で地中梁の数が変わった） */
    var hv1198 = function(r){ return (r.why || []).some(function(w){ return /耐力壁|柱|2階|屋根/.test(w); }) ? 1 : 0; };
    var edgeOf = function(sb){ if (sb.e === undefined){ var s1 = posOf(sb, true), s2 = s1 ? null : posOf(sb, false), hv = hv1198(sb.r); sb.e = s1 ? {t: s1.t, door: s1.door, cost: 1, near: false, hv: hv} : s2 ? {t: s2.t, door: s2.door, cost: 2, near: true, hv: hv} : null; } return sb.e; };
    var jk1198 = function(sb, t){ return sb.r.ax === "x" ? cKey(t, sb.r.c) : cKey(sb.r.c, t); };
    var runJ = function(thruUb){ for (;;){ var u = -1; for (var i = 0; i < NR; i++) if (!fin[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0) break; fin[u] = true;
        if (CG.regs[u].kind === "ub" && !thruUb) continue;
        adj[u].forEach(function(e){ var v = e.to; if (fin[v]) return; var b = edgeOf(e.sb); if (!b) return; var d = dist[u] + b.cost, better = d < dist[v] - 1e-9;
          /* 同じ近さの時：①地中梁の要らない通り ②起点に近いますから ③ドアの下 ④家の形から決めた向きの手前（CAD-1198。①④を足した） */
          if (!better && Math.abs(d - dist[v]) < 1e-9 && par[v] >= 0){ if (b.hv !== via[v].hv) better = b.hv < via[v].hv; else if (dist[u] < dist[par[v]] - 1e-9) better = true; else if (Math.abs(dist[u] - dist[par[v]]) < 1e-9){ if (b.door && !via[v].door) better = true; else if (!!b.door === !!via[v].door && cLess(jk1198(e.sb, b.t), jk1198(via[v].sb, via[v].t))) better = true; } }
          if (better){ dist[v] = d; par[v] = u; via[v] = {sb: e.sb, t: b.t, door: b.door, near: b.near, hv: b.hv}; } }); } };
    if (crawlOK && hatch){ dist[hatch.cell] = 0; runJ(false);
      if (CG.regs.some(function(r, i){ return crawl(i) && dist[i] === Infinity; })){ CG.regs.forEach(function(r, i){ if (r.kind === "ub" && fin[i]) fin[i] = false; }); runJ(true); } }
    var lost = 0; CG.regs.forEach(function(r, i){ if (!crawlOK || !hatch || !crawl(i) || i === hatch.cell) return; if (par[i] < 0){ lost++; return; } var vv = via[i], rr = vv.sb.r; out.jin.push({ax: rr.ax, c: rr.c, t: vv.t, w: JW, door: vv.door, near: vv.near, A: par[i], B: i}); });
    out.jinGroups = lost + 1;
    if (lost) out.warn.push({lv: 1, t: "床下で、人通口でつながらない所が " + lost + " か所あります（耐力壁や重い柱の下しか無く、人通口を開けられない）：その部屋に床下点検口を付けてください", p: null});
    /* 底盤（スラブ）の配筋：いちばん大きいますの短い辺（内のり）と屋根の重さから（保険の設計施工基準の配筋表・一般の地域） */
    var maxShort = 0; CG.regs.forEach(function(r){ maxShort = Math.max(maxShort, r.short - 150); }); var hv = !(S.roofW === "light" || S.roofW === "slate") || S.gaiheki === "nuri", ms = maxShort / 1000;   /* CAD-901：重い住宅＝瓦屋根（900N/㎡）か モルタルの外壁（1000N/㎡）。配筋表の荷重の条件 */
    out.slab = ms <= 3.0 ? {t: 150, bar: "D13", pitch: 200, tbl: 250, layer: "シングル"} : ms <= 4.0 ? {t: 150, bar: "D13", pitch: hv ? 150 : 200, layer: "シングル"} : ms <= 5.0 ? {t: 200, bar: "D13", pitch: hv ? 150 : 250, layer: "ダブル"} : {t: 200, bar: "D13", pitch: 150, layer: "ダブル", over: true};
    out.slab.row = "一般地・" + (hv ? "重い住宅" : "軽い住宅") + "・短辺" + (ms <= 3.0 ? "3.0m以下" : ms <= 4.0 ? "3.0m超〜4.0m" : ms <= 5.0 ? "4.0m超〜5.0m" : "5.0m超（表の範囲外）"); out.slab.maxShort = maxShort; out.slab.heavy = hv; out.slab.txt = "t" + out.slab.t + " " + out.slab.bar + " @" + out.slab.pitch + "（" + out.slab.layer + "）";
    if (out.slab.over) out.warn.push({lv: 2, t: "基礎の1ますの短い辺が5mを超えます：配筋は構造計算で決めてください", p: null});
    /* 土台：外まわり（母屋側を除く）＋内部の立ち上がり */
    out.perim.forEach(function(e){ out.dodai.push({ax: e.ax, c: e.c, a: e.a, b: e.b, ext: true}); }); out.dodaiD = out.perimD.map(function(e){ return {ax: "d", di: e.i, A: e.A, B: e.B, L: e.L, ux: e.ux, uy: e.uy, a: 0, b: e.L, ext: true}; });   /* CAD-1211：斜めの辺の土台（位置は、始まりの角からの長さ） */ out.rises.forEach(function(r){ out.dodai.push({ax: r.ax, c: r.c, a: r.a, b: r.b, ext: false}); });
    /* CAD-915（Fable）：玄関（土間へ出入りするドア）の所は、土台が切れる。アンカーは開口の中に置かず、切れた土台の端（ドアの脇の柱の芯から200）にも入れる。
       玄関＝建具の種類が「玄関」か、ドアの内側が土間の所。外まわりだけ（entDoors＝図面にも書く） */
    out.entDoors = [];
    try { var SA915 = sash1f915(); W1.forEach(function(w){ if (!w.ext) return; (w.ops || []).forEach(function(o){ var hz = w.ax === "x", m = (o[0] + o[1]) / 2, hit = 0, gk = 0;
          SA915.forEach(function(q){ var c = hz ? q.y : q.x, t = hz ? q.x : q.y; if (Math.abs(c - w.c) <= 120 && t >= o[0] - 100 && t <= o[1] + 100 && q.low){ hit = 1; if (q.gk) gk = 1; } });
          if (!hit) return; var dm = [150, -150].some(function(dd){ var z = hz ? inZone(m, w.c + dd) : inZone(w.c + dd, m); return !!(z && z.k === "doma"); });
          if (gk || dm) out.entDoors.push({ax: w.ax, c: w.c, a: o[0], b: o[1]}); }); });
      if (out.entDoors.length){ var nd915 = []; out.dodai.forEach(function(d){ var sg = [[d.a, d.b]]; out.entDoors.forEach(function(o){ if (o.ax !== d.ax || Math.abs(o.c - d.c) > 2) return; var nx = []; sg.forEach(function(v){ if (o.b <= v[0] + 1 || o.a >= v[1] - 1){ nx.push(v); return; } if (o.a > v[0] + 1) nx.push([v[0], o.a]); if (o.b < v[1] - 1) nx.push([o.b, v[1]]); }); sg = nx; });
          sg.forEach(function(v){ nd915.push({ax: d.ax, c: d.c, a: v[0], b: v[1], ext: d.ext}); }); }); out.dodai = nd915; } } catch(e){ out.entDoors = out.entDoors || []; }
    /* CAD-987（翔伍 12/08）：土台の継ぎ目（4mを超える土台）。柱の真下を避けて柱の芯から350で継ぎ、アンカーは継手の上木の端（柱のある側の材・柱の芯から200）。
       直交の土台が当たる所・人通口の上は避ける。見積（土台の長さ）・立体・基礎伏図・1階床伏図は、この d.js（継ぎ目）・d.jA（アンカー）から */
    try { if (window.TSUGI987) out.dodai.forEach(function(d){ d.js = []; d.jA = [];
        var ps = []; P1.forEach(function(p){ var c = d.ax === "x" ? p.y : p.x, t = d.ax === "x" ? p.x : p.y; if (Math.abs(c - d.c) <= 2 && t >= d.a - 2 && t <= d.b + 2) ps.push(t); });
        var jx = []; out.dodai.forEach(function(o){ if (o === d || o.ax === d.ax) return; if (o.c > d.a + 2 && o.c < d.b - 2 && d.c >= o.a - 2 && d.c <= o.b + 2) jx.push(o.c); });
        var av = function(t){ return jx.some(function(v){ return Math.abs(v - t) < 200; }) || out.jin.some(function(j){ return j.ax === d.ax && Math.abs(j.c - d.c) <= 2 && Math.abs(j.t - t) < j.w / 2 + 150; }); };
        var gp1075 = (S.modul === "1000") ? 1000 : 910, go1075 = d.ax === "x" ? bb.x0 : bb.y0, gl1075 = []; for (var gk1075 = Math.ceil((d.a - go1075) / gp1075 - 1e-6); go1075 + gk1075 * gp1075 <= d.b + 1; gk1075++) gl1075.push(go1075 + gk1075 * gp1075);   /* CAD-1075：柱の無い土台は通り芯から350で継ぐ */
        (TSUGI987.dodai2 ? TSUGI987.dodai2(d.a, d.b, ps, av, gl1075, fOf(d.ax) < 0) : TSUGI987.dodai(d.a, d.b, ps, av, gl1075)).forEach(function(q){ d.js.push(q.t); d.jA.push(q.anc == null ? null : q.anc); if (q.bad) (d.jBad = d.jBad || []).push(q.t); }); }); } catch(e){}
    /* CAD-1211：斜めの辺の土台の継ぎ目。決まりは縦横の土台と同じ（柱の真下を避けて柱の芯から350・直交の土台の取り合いは避ける）。位置は、辺の始まりの角からの長さ */
    try { if (window.TSUGI987) out.dodaiD.forEach(function(d){ d.js = []; d.jA = [];
        var ps = []; P1.forEach(function(p){ if (onD(d, p.x, p.y)) ps.push(dT(d, p.x, p.y)); });
        var jx = []; out.dodai.forEach(function(o){ var h = dHit(d, o.ax, o.c); if (h && h.t >= o.a - 2 && h.t <= o.b + 2 && h.s > 2 && h.s < d.L - 2) jx.push(h.s); });
        var av = function(t){ return jx.some(function(v){ return Math.abs(v - t) < 200; }); }, gl = []; for (var g1211 = 910; g1211 < d.L - 1; g1211 += 910) gl.push(g1211);
        (TSUGI987.dodai2 ? TSUGI987.dodai2(0, d.L, ps, av, gl, false) : TSUGI987.dodai(0, d.L, ps, av, gl)).forEach(function(q){ d.js.push(q.t); d.jA.push(q.anc == null ? null : q.anc); if (q.bad) (d.jBad = d.jBad || []).push(q.t); }); }); } catch(e){}
    /* アンカーボルト M12（告示・フラット35の仕様書の決まり）：
       ①耐力壁の両端の柱の近く（柱の芯から200）。筋交いの入った壁は1間ごと、面材だけの壁は続いている分をまとめて、その両端。
       ②土台の端（端から200）と、継手の上木の端（継手の位置は TSUGI987）
       ③そのほかは2.7m以内。人通口の所には置かない
       CAD-1075（Fable・翔伍 12/11「見つけたところは全部直してほしい」）：置き方を作り直した。
         前は ⓐ「柱の芯から200」が、直交する土台の真上（T字の仕口）や、半端な位置の柱の 70mm 横に来る ⓑ 近い物（450未満）を1本にまとめて、
         耐力壁の端のアンカーが消える ⓒ 人通口と直交の立ち上がりの間の、短い切れ端（150mm ほど）にも置く、が起きていた（確認の家で 9 か所）。
       置けない所（ban）：柱の芯から150未満（柱のほぞ・座彫りに当たる）／直交する土台の芯から150未満（T字・十字・角の仕口）／
         継ぎ目から145未満（鎌継ぎの中。上木の端の1本だけは別）／間柱の芯から60未満／人通口の端から100未満／土台の切れた端（玄関）から100未満
       置く順（先に置いた物が優先）：継手の上木の端 → 耐力壁の端の柱（芯から200。だめなら 175・225・150・250。壁の中側が先。もう 150〜250 に1本あれば足さない）
         → 土台の端 → 2.7m以内。動かす時は、通り芯・柱・取り合いから 200 の「きりのいい所」が先、無ければ 25 きざみ。
       150・145・60・100 の数字は Fable の線引き（柱105角の半分 52.5＋座彫り φ60 の半分 30＋逃げ、など）。プレカット・設計者の決まりがある時はそちらを優先 */
    var jinNear = function(d, t){ return out.jin.filter(function(j){ return j.ax === d.ax && Math.abs(j.c - d.c) <= 2 && Math.abs(j.t - t) < j.w / 2 + 100; })[0] || null; };
    out.ancNeed = []; out.ancFar = []; out.tsugiBad = [];
    var ANC_E = 200, GPIT = (S.modul === "1000") ? 1000 : 910, ST1075 = R1.studs || [];
    /* CAD-1211：斜めの辺の土台（dg）にも、同じ決まりでアンカーを置く。位置（t）は辺の始まりの角からの長さ。直交の土台＝辺に当たる縦横の土台・角でつながる土台。
       「きりのいい所」は、柱・取り合いから 200（通り芯は使わない）。出来たアンカーは out.anchorsD（x・y と、辺の番号 di・角からの長さ t） */
    out.dodai.concat(out.dodaiD).forEach(function(d){ var L = d.b - d.a; if (L < 300) return;
      var dg = d.ax === "d", hz = d.ax === "x", o = dg ? 0 : (hz ? bb.x0 : bb.y0), farG = dg ? d.L : o + (hz ? bb.w : bb.h); if (!isFinite(farG)) farG = Infinity;
      var onL = dg ? function(p){ return onD(d, p.x, p.y) ? Math.max(0, Math.min(d.L, dT(d, p.x, p.y))) : null; } : function(p){ var c = hz ? p.y : p.x, t = hz ? p.x : p.y; return (Math.abs(c - d.c) <= 2 && t >= d.a - 2 && t <= d.b + 2) ? t : null; };
      var XY = function(t){ return dg ? {x: d.A[0] + d.ux * t, y: d.A[1] + d.uy * t} : hz ? {x: t, y: d.c} : {x: d.c, y: t}; };
      var cols = [], studs = [], cross = [];
      P1.forEach(function(p){ var t = onL(p); if (t !== null) cols.push(t); });
      ST1075.forEach(function(p){ var t = onL(p); if (t !== null && !cols.some(function(v){ return Math.abs(v - t) < 30; })) studs.push(t); });
      if (dg){ out.dodai.forEach(function(q){ var h = dHit(d, q.ax, q.c); if (h && h.t >= q.a - 2 && h.t <= q.b + 2 && !cross.some(function(v){ return Math.abs(v - h.s) <= 2; })) cross.push(h.s); });
        out.dodaiD.forEach(function(q){ if (q === d) return; [q.A, q.B].forEach(function(p){ if (!onD(d, p[0], p[1])) return; var s = Math.max(0, Math.min(d.L, dT(d, p[0], p[1]))); if (!cross.some(function(v){ return Math.abs(v - s) <= 2; })) cross.push(s); }); }); }
      else { out.dodai.forEach(function(q){ if (q === d || q.ax === d.ax) return; if (q.c >= d.a - 2 && q.c <= d.b + 2 && d.c >= q.a - 2 && d.c <= q.b + 2 && !cross.some(function(v){ return Math.abs(v - q.c) <= 2; })) cross.push(q.c); });
        out.dodaiD.forEach(function(q){ var h = dHit(q, d.ax, d.c); if (h && h.t >= d.a - 2 && h.t <= d.b + 2 && !cross.some(function(v){ return Math.abs(v - h.t) <= 2; })) cross.push(h.t); }); }   /* 斜めの土台が当たる所・角 */
      var freeA = !cross.some(function(v){ return Math.abs(v - d.a) <= 2; }), freeB = !cross.some(function(v){ return Math.abs(v - d.b) <= 2; });
      var ban = function(t, isJ){
        if (t < d.a + 50 || t > d.b - 50 || jinNear(d, t)) return true;
        if ((freeA && t - d.a < 99.5) || (freeB && d.b - t < 99.5)) return true;
        if (cols.some(function(p){ return Math.abs(p - t) < 149.5; }) || cross.some(function(v){ return Math.abs(v - t) < 149.5; })) return true;
        if (!isJ && (d.js || []).some(function(j){ return Math.abs(j - t) < 144.5; })) return true;
        return studs.some(function(p){ return Math.abs(p - t) < 60; }); };
      var u = [], kind = {}, put = function(t, k){ u.push(t); kind[Math.round(t * 2)] = k; }, clear = function(t, gap){ return !u.some(function(v){ return Math.abs(v - t) < gap - 0.5; }); };
      /* きりのいい所：通り芯・柱・取り合いから 200 */
      var nice = []; if (!dg) for (var gk = Math.floor((d.a - o) / GPIT) - 1; o + gk * GPIT <= d.b + GPIT; gk++){ var gl = Math.min(farG, o + gk * GPIT); nice.push(gl + 200, gl - 200); }
      cols.forEach(function(p){ nice.push(p + 200, p - 200); }); cross.forEach(function(v){ nice.push(v + 200, v - 200); });
      /* t0 にいちばん近い、置ける所（lo〜hi の中・ほかのアンカーから gap 以上）。25 きざみで探した所（ps）と、きりのいい所（pn。t0 から nr 以内）を比べて、
         きりのいい所が slack 以内の遠回りで済むなら、そちらにする（図面の数字が 200 でそろう） */
      var nearOK = function(t0, lo, hi, gap, nr, slack){
        var ok = function(c){ return !(c < lo - 0.5 || c > hi + 0.5 || ban(c) || !clear(c, gap)); }, nearer = function(a, c){ return a === null || Math.abs(c - t0) < Math.abs(a - t0) - 0.5; };
        var ps = ok(t0) ? t0 : null; for (var k = 1; k <= 120 && ps === null; k++){ if (ok(t0 + k * 25)) ps = t0 + k * 25; if (ok(t0 - k * 25) && nearer(ps, t0 - k * 25)) ps = t0 - k * 25; }
        var pn = null; if (nr > 0) nice.forEach(function(c){ if (Math.abs(c - t0) <= nr && ok(c) && nearer(pn, c)) pn = c; });
        if (pn !== null && (ps === null || Math.abs(pn - t0) <= Math.abs(ps - t0) + (slack || 0) + 0.5)) return pn;
        return ps; };
      /* 継手の上木の端。柱・間柱・取り合いに当たる時だけ、継ぎ目から 150〜300 の中で送る（上木の側が先、だめなら反対の側＝上木と下木を入れ替える）。
         TSUGI987 が決まり通りに置けなかった継ぎ目（bad）・300 までに置けない継ぎ目は、450 までで探して、チェックに出す（tsugiBad） */
      (d.jA || []).forEach(function(t, i){ var j = (d.js || [])[i], pk = null, isBad = (d.jBad || []).some(function(v){ return j != null && Math.abs(v - j) <= 1; });
        if (t != null && !ban(t, true)) pk = t;
        else if (j != null){ var sg = (t != null && t < j) ? -1 : 1;
          [sg, -sg].some(function(s2){ return [150, 175, 200, 225, 250, 275, 300].some(function(dd){ var c = j + s2 * dd; if (!ban(c, true)){ pk = c; return true; } return false; }); });
          if (pk === null) pk = nearOK(j + sg * 150, j - 450, j + 450, 100, 0, 0);   /* 300 までに置けない時は、450 までで探す（チェックに出す） */
          if (pk === null || Math.abs(pk - j) > 300.5) isBad = true; }
        if (isBad && j != null) out.tsugiBad.push(XY(j));
        d.jA[i] = pk; if (pk !== null && clear(pk, 100)) put(pk, "j"); });
      /* 耐力壁の両端の柱 */
      var req = [], run = [];
      (dg ? TWD.filter(function(w){ return onD(d, w.A[0], w.A[1]) && onD(d, w.B[0], w.B[1]); }).map(function(w){ var t0 = dT(d, w.A[0], w.A[1]), t1 = dT(d, w.B[0], w.B[1]); return {a: Math.max(0, Math.min(t0, t1)), b: Math.min(d.L, Math.max(t0, t1)), kind: w.kind}; }) : TW.filter(function(w){ return w.ax === d.ax && Math.abs(w.c - d.c) <= 2 && w.b > d.a - 1 && w.a < d.b + 1; })).sort(function(p, q){ return p.a - q.a; }).forEach(function(w){ if (w.kind && w.kind !== "menzai"){ req.push([w.a, 1], [w.b, -1]); return; } var last = run[run.length - 1]; if (last && w.a <= last[1] + 1) last[1] = Math.max(last[1], w.b); else run.push([w.a, w.b]); });
      run.forEach(function(v){ req.push([v[0], 1], [v[1], -1]); });
      req.sort(function(p, q){ return p[0] - q[0]; });
      req.forEach(function(q){ var col = q[0]; if (col < d.a - 1 || col > d.b + 1) return; out.ancNeed.push(dg ? {ax: "d", di: d.di, t: col, x: XY(col).x, y: XY(col).y} : {ax: d.ax, c: d.c, t: col});
        var has = function(lim){ return u.some(function(v){ var dd = Math.abs(v - col); return dd >= 149 && dd <= lim + 0.5; }); }; if (has(250)) return;
        var pk = null, tryO = function(list){ return [q[1], -q[1]].some(function(sg){ return list.some(function(dd){ var c = col + sg * dd; if (!ban(c) && clear(c, 150)){ pk = c; return true; } return false; }); }); };
        if (!tryO([200, 175, 225, 150, 250])){ if (!has(300)) tryO([275, 300]); out.ancFar.push(XY(col)); }
        if (pk !== null) put(pk, "w"); });
      /* 土台の端：端から200。置けない時は、いちばん近い置ける所（人通口が端にある時は、その先）。そこにもう1本あれば足さない */
      [[d.a, 1], [d.b, -1]].forEach(function(e){ var lim = Math.min(L - 300, 1500), lo = e[1] > 0 ? e[0] + 100 : e[0] - lim, hi = e[1] > 0 ? e[0] + lim : e[0] - 100;
        if (u.some(function(v){ var dd = (v - e[0]) * e[1]; return dd >= 99.5 && dd <= 300.5; })) return;
        var pk = nearOK(e[0] + e[1] * ANC_E, lo, hi, 0, lim, 75); if (pk === null || !clear(pk, 300)) return; put(pk, "e"); });
      /* そのほか 2.7m 以内 */
      u.sort(function(p, q){ return p - q; });
      for (var pass = 0; pass < 4; pass++){ var add = [], f = [d.a].concat(u, [d.b]);
        for (var i = 0; i + 1 < f.length; i++){ var first = i === 0, lastG = i + 2 === f.length, gap = f[i + 1] - f[i], lim2 = (first || lastG) ? 2700 + ANC_E : 2700; if (!(gap > lim2 + 1)) continue; var n = Math.ceil(gap / 2700);
          for (var k = 1; k < n; k++){ var c2 = nearOK(f[i] + gap * k / n, f[i] + (first ? 100 : 300), f[i + 1] - (lastG ? 100 : 300), 300, 600, 600); if (c2 !== null && !add.some(function(v){ return Math.abs(v - c2) < 300; })) add.push(c2); } }
        if (!add.length) break; add.forEach(function(t){ put(t, "f"); }); u.sort(function(p, q){ return p - q; }); }
      u.forEach(function(t){ var tr = o + Math.round((t - o) / 5) * 5, k = kind[Math.round(t * 2)] || ""; if (dg){ var pa1211 = XY(tr); out.anchorsD.push({x: pa1211.x, y: pa1211.y, ax: "d", di: d.di, t: tr, k: k}); return; } out.anchors.push(hz ? {x: tr, y: d.c, ax: "x", t: tr, k: k} : {x: d.c, y: tr, ax: "y", t: tr, k: k}); }); });
    if (out.tsugiBad.length) out.warn.push({lv: 1, t: "土台の継ぎ目を決まり通り（柱の芯から350・上木の端にアンカー）に置けない所が " + out.tsugiBad.length + " か所あります（柱が455おきに並ぶ・人通口が近い）：継ぎ目の位置をプレカットと決めてください", p: [out.tsugiBad[0].x, out.tsugiBad[0].y]});
    if (out.ancFar.length) out.warn.push({lv: 1, t: "耐力壁の端の柱の近く（芯から250以内）にアンカーボルトを置けない所が " + out.ancFar.length + " か所あります（人通口・継手・ほかの柱が近い）：基礎伏図で位置を確かめてください", p: [out.ancFar[0].x, out.ancFar[0].y]});
    /* 図面と見積に出ている「内部の柱・柱か壁の提案」（1階）。基礎の上に無い物は、下に大引を1本通して束で受ける */
    var OLDP = []; try { OLDP = withSnap(pure(1), function(){ return (intPostList().list || []).concat(intGirderH().prop || []).map(function(q){ return {x: q.x, y: q.y}; }); }); } catch(e){ OLDP = []; }
    /* 大引・束・小つなぎ：床のますごと */
    var wood = S.floor !== "doma" && S.floor !== "oki", goushou = S.floorKoho !== "neda", o910 = function(lo, hi, org){ var a = [], k0 = Math.ceil((lo - org) / PIT - 1e-6); for (var k = k0; org + k * PIT < hi - 1; k++){ var v = org + k * PIT; if (v > lo + 1) a.push(v); } return a; };
    var riseAt = function(ax, c, t){ return out.rises.some(function(r){ return r.ax === ax && Math.abs(r.c - c) <= 2 && t > r.a + 1 && t < r.b - 1; }); };
    /* 立ち上がり（外まわり・内部）の上か。重さを受けない間仕切りの柱か（2階建て＝KOZO が「受けない壁」とした壁の柱。平屋＝外まわり・立ち上がりの上に無い柱）。CAD-1225：大引を組む前に決める（柱の下の受けに使う） */
    var under = function(x, y){ return onPerim(x, y) || out.rises.some(function(r){ var c = r.ax === "x" ? y : x, t = r.ax === "x" ? x : y; return Math.abs(c - r.c) <= 2 && t >= r.a - 2 && t <= r.b + 2; }); };
    var twoK = !!(K && K.two), isLt1225 = function(p){ return (twoK ? (K.ok && p.bear === false) : true) && !under(p.x, p.y) && !inZone(p.x, p.y); };
    if (wood) CG.regs.forEach(function(r){ if (r.kind !== "floor") return; var wf = r.w - 105 + 30, hf = r.h - 105 + 30, alongX = wf >= hf; if (S.obikiDir === "short") alongX = !alongX; var al = alongX ? wf : hf, ac = alongX ? hf : wf; if (al > 4000 && ac <= 4000) alongX = !alongX;   /* 切る長さ（土台の内面間＋大入れ両端30）が4mを超え、短い方が4m以内なら短い方へ */
      var dax = alongX ? "x" : "y", cs = alongX ? o910(r.y0, r.y1, bb.y0) : o910(r.x0, r.x1, bb.x0), lo = alongX ? r.x0 : r.y0, hi = alongX ? r.x1 : r.y1, org = alongX ? bb.x0 : bb.y0, mine = [];
      /* ますが四角でない時（立ち上がりが途中で止まっている所）は、その線がますの中を通る区間だけ */
      var segOn = function(ax, c){ var iv = []; r.cells.forEach(function(q){ var u0 = ax === "x" ? CG.ys[q[1]] : CG.xs[q[0]], u1 = ax === "x" ? CG.ys[q[1] + 1] : CG.xs[q[0] + 1]; if (!(c > u0 + 1 && c < u1 - 1) && !(Math.abs(c - u0) <= 1 && false)) return; iv.push(ax === "x" ? [CG.xs[q[0]], CG.xs[q[0] + 1]] : [CG.ys[q[1]], CG.ys[q[1] + 1]]); });
        iv.sort(function(a, b){ return a[0] - b[0]; }); var m = []; iv.forEach(function(v){ var last = m[m.length - 1]; if (last && v[0] <= last[1] + 1) last[1] = Math.max(last[1], v[1]); else m.push([v[0], v[1]]); }); return PD.length ? clipIv(ax, c, m) : m; };
      var inner = function(ax, c){ var u0 = ax === "x" ? r.y0 : r.x0, u1 = ax === "x" ? r.y1 : r.x1; if (Math.abs(c - u0) <= 1 || Math.abs(c - u1) <= 1) return []; var ys2 = ax === "x" ? CG.ys : CG.xs; if (ys2.some(function(v){ return Math.abs(v - c) <= 1; })){ /* 格子の線の上：両側のセルがこのますなら通る */
          var iv = []; r.cells.forEach(function(q){ var v1 = ax === "x" ? CG.ys[q[1] + 1] : CG.xs[q[0] + 1]; if (Math.abs(v1 - c) > 1) return; var t0 = ax === "x" ? CG.xs[q[0]] : CG.ys[q[1]], t1 = ax === "x" ? CG.xs[q[0] + 1] : CG.ys[q[1] + 1], tm = (t0 + t1) / 2, oth = ax === "x" ? CG.at(tm, c + 30) : CG.at(c + 30, tm); if (oth === r.id && !riseAt(ax, c, tm)) iv.push([t0, t1]); });
          iv.sort(function(a, b){ return a[0] - b[0]; }); var m = []; iv.forEach(function(v){ var last = m[m.length - 1]; if (last && v[0] <= last[1] + 1) last[1] = Math.max(last[1], v[1]); else m.push([v[0], v[1]]); }); return PD.length ? clipIv(ax, c, m) : m; }
        return segOn(ax, c); };
      var inner2 = function(ax, c){ var gs = ax === "x" ? CG.ys : CG.xs; return gs.some(function(v){ return Math.abs(v - c) <= 1; }) ? inner(ax, c) : segOn(ax, c); };
      cs.forEach(function(c){ inner(dax, c).forEach(function(v){ if (PD.length && v[1] - v[0] < 300) return;   /* CAD-1211：斜めの角の、300 より短い切れ端には大引を入れない */ mine.push({ax: dax, c: c, a: v[0], b: v[1], len: v[1] - v[0], reg: r.id}); }); });
      /* 大引と平行で、大引の線から外れた所にある軽い間仕切り（下に立ち上がりが無い）の下にも大引を1本 */
      W1.forEach(function(w){ if (w.ext || w.ax !== dax) return; var cc = w.c, u0 = alongX ? r.y0 : r.x0, u1 = alongX ? r.y1 : r.x1; if (cc <= u0 + 50 || cc >= u1 - 50) return; if (w.b <= lo + 1 || w.a >= hi - 1) return; if (out.rises.some(function(q){ return q.ax === dax && Math.abs(q.c - cc) <= 2; })) return; if (mine.some(function(q){ return Math.abs(q.c - cc) < 60; })) return;
        inner(dax, cc).forEach(function(v){ if (w.b > v[0] + 1 && w.a < v[1] - 1) mine.push({ax: dax, c: cc, a: v[0], b: v[1], len: v[1] - v[0], reg: r.id, wall: true}); }); });
      var oldHere = OLDP.filter(function(p){ return CG.at(p.x + 1, p.y + 1) === r.id && !onPerim(p.x, p.y) && !out.rises.some(function(q){ var c = q.ax === "x" ? p.y : p.x, t = q.ax === "x" ? p.x : p.y; return Math.abs(c - q.c) <= 2 && t >= q.a - 2 && t <= q.b + 2; }); });
      oldHere.forEach(function(p){ var cc = alongX ? p.y : p.x, t = alongX ? p.x : p.y; if (mine.some(function(q){ return Math.abs(q.c - cc) < 60 && t >= q.a - 1 && t <= q.b + 1; })) return;
        inner2(dax, cc).forEach(function(v){ if (t >= v[0] - 1 && t <= v[1] + 1) mine.push({ax: dax, c: cc, a: v[0], b: v[1], len: v[1] - v[0], reg: r.id, post: true}); }); });
      /* CAD-1225：重さを受けない間仕切りの柱で、下に土台も大引も無い物の下に、受けの大引を1本（見回りの くじの家 12/28・8軒「1階の柱の下に、土台も大引も無い」）。
         大引と直角の間仕切りは、910 の線（大引と交わる所）に立つ柱は大引の上だが、455 ずれた所（ドアの脇など）に立つ柱は、大引と大引の間に浮いていた
         （剛床で壁が 910 の線なら小つなぎの上・それ以外は何も無いのに、図面の凡例は「柱（大引の上）」）。
         受けは、間仕切りの線に沿って、両どなりの大引（無ければ土台）から大引まで。材は大引と同じ（uke: true）。同じ所の小つなぎは、この受けに替える（二重にしない） */
      var uke = [], pax0 = alongX ? "y" : "x", orgP = alongX ? bb.y0 : bb.x0;
      P1.forEach(function(p){ if (p.dgp || !isLt1225(p)) return; if (![[1, 1], [-1, 1], [1, -1], [-1, -1]].some(function(dd){ return CG.at(p.x + dd[0], p.y + dd[1]) === r.id; })) return;
        var cc = alongX ? p.y : p.x, t = alongX ? p.x : p.y;
        if (mine.some(function(q){ return Math.abs(q.c - cc) <= 40 && t >= q.a - 40 && t <= q.b + 40; })) return;
        if (uke.some(function(u){ return Math.abs(u.c - t) <= 40 && cc >= u.a - 40 && cc <= u.b + 40; })) return;
        inner2(pax0, t).forEach(function(v){ if (!(cc > v[0] + 1 && cc < v[1] - 1)) return; var lo2 = v[0], hi2 = v[1];
          mine.forEach(function(q){ if (t < q.a - 1 || t > q.b + 1) return; if (q.c < cc && q.c > lo2) lo2 = q.c; if (q.c > cc && q.c < hi2) hi2 = q.c; });
          uke.push({ax: pax0, c: t, a: lo2, b: hi2, len: hi2 - lo2, reg: r.id, uke: true}); }); });
      /* CAD-1211：端が斜めの土台に当たる大引は、斜めに切る分（sk）を長さに足す。
         束は、斜めの立ち上がりの芯から 150（立ち上がりの半分 75＋束の台の半分 75）より近い所には立てない（大引に沿った長さでは 150÷sin）。
         それで束の間（土台〜束）が 910 を超えた所は、等分で足す（翔伍の決まり：束は 910 以内） */
      mine.forEach(function(q){ var dz = PD.length ? dEnds(q) : null; if (dz){ q.sk = dz.sk; q.dA = !!dz.a; q.dB = !!dz.b; } out.obiki.push(q); var ts = o910(q.a, q.b, org);
        if (dz){ var sn = function(e){ return Math.max(0.05, Math.abs(dax === "x" ? e.uy : e.ux)); }, cA = dz.a ? 150 / sn(dz.a) : 0, cB = dz.b ? 150 / sn(dz.b) : 0;
          ts = ts.filter(function(t){ return !(dz.a && t - q.a < cA) && !(dz.b && q.b - t < cB); });
          var al = [q.a].concat(ts, [q.b]), ad = []; for (var gi = 0; gi + 1 < al.length; gi++){ var gp = al[gi + 1] - al[gi]; if (gp <= 915) continue; var gn = Math.ceil(gp / 910 - 1e-6); for (var gk = 1; gk < gn; gk++){ var gt = al[gi] + gp * gk / gn; if (!(dz.a && gt - q.a < cA) && !(dz.b && q.b - gt < cB)) ad.push(gt); } }
          ts = ts.concat(ad).sort(function(a, b){ return a - b; }); }
        ts.forEach(function(t){ out.tsuka.push(dax === "x" ? {x: t, y: q.c} : {x: q.c, y: t}); }); });
      uke.forEach(function(q){ var dz = PD.length ? dEnds(q) : null; if (dz){ q.sk = dz.sk; q.dA = !!dz.a; q.dB = !!dz.b; } out.obiki.push(q);   /* CAD-1225：受けが 910 より長い時（となりに大引が無い所）は、束も 910 ごと */
        o910(q.a, q.b, orgP).forEach(function(t){ var pt1225 = pax0 === "x" ? {x: t, y: q.c} : {x: q.c, y: t}; if (!out.tsuka.some(function(k2){ return Math.hypot(k2.x - pt1225.x, k2.y - pt1225.y) < 60; })) out.tsuka.push(pt1225); }); });
      oldHere.forEach(function(p){ if (!out.tsuka.some(function(t){ return Math.hypot(t.x - p.x, t.y - p.y) < 60; })) out.tsuka.push({x: p.x, y: p.y, col: true}); });
      if (!goushou){ var nax = alongX ? "y" : "x", np = S.joistP === 455 ? 455 : 303, n0 = alongX ? r.x0 : r.y0, n1 = alongX ? r.x1 : r.y1; for (var nc = n0 + np; nc < n1 - 1; nc += np) inner2(nax, nc).forEach(function(v){ out.neda.push({ax: nax, c: nc, a: v[0], b: v[1], len: v[1] - v[0]}); }); }
      /* 剛床：小つなぎ（大引と直交・910ごと・大引と大引の間） */
      if (goushou){ var pax = alongX ? "y" : "x", ps = alongX ? o910(r.x0, r.x1, bb.x0) : o910(r.y0, r.y1, bb.y0);
        ps.forEach(function(pc){ inner(pax, pc).forEach(function(v){ var cut = [v[0], v[1]]; mine.forEach(function(q){ if (q.c > v[0] + 1 && q.c < v[1] - 1 && pc > q.a - 1 && pc < q.b + 1) cut.push(q.c); }); cut.sort(function(a, b){ return a - b; });
            for (var i = 0; i + 1 < cut.length; i++) if (cut[i + 1] - cut[i] - 105 > 100 && !uke.some(function(u){ return Math.abs(u.c - pc) < 60 && u.a < cut[i + 1] - 1 && u.b > cut[i] + 1; })) out.ko.push({ax: pax, c: pc, a: cut[i], b: cut[i + 1], len: cut[i + 1] - cut[i]}); }); }); }   /* CAD-1225：柱の下の受け（大引）がある所は、小つなぎを入れない */
    });
    if (PD.length) out.ko.concat(out.neda).forEach(function(q){ var dz = dEnds(q); if (dz){ q.sk = dz.sk; q.dA = !!dz.a; q.dB = !!dz.b; } });   /* CAD-1211：小つなぎ・根太も、斜めに切る分 */
    /* CAD-897：重さを受ける柱は、もう立ち上がりの上にしか無い（前は「5kN以上の柱の下に束」を足していた）。受けない間仕切りの柱は壁の重さだけなので、大引（束910ごと）のままでよい */
    /* 点検：耐力壁の下・重さを受ける柱（重さの大小に関係なく）の下に、立ち上がりがあるか */
    out.twNo = TW.filter(function(w){ var m = w.ax === "x" ? [(w.a + w.b) / 2, w.c] : [w.c, (w.a + w.b) / 2]; return !under(m[0], m[1]); }).length;
    out.colNo = P1.filter(function(p){ return NC(p.x, p.y) > 0.05 && !under(p.x, p.y); }).map(function(p){ return {x: p.x, y: p.y, N: NC(p.x, p.y)}; });
    out.colNo.forEach(function(q){ out.warn.push({lv: 2, t: "重さを受ける柱（約" + (Math.round(q.N * 10) / 10) + "kN）の下に基礎がありません：この柱の下に立ち上がりと土台が要ります", p: [q.x, q.y]}); });
    /* 重さを受けない間仕切りの柱で、大引の上に立つ物。2階建て＝KOZO が「受けない壁」とした壁の柱。平屋＝屋根を受ける通り・外まわり・立ち上がりの上に無い柱（小屋梁は通りと通りの間を飛ぶ） */
    out.lightCols = P1.filter(isLt1225).map(function(p){ return p.dgp ? {x: p.x, y: p.y, dgp: true} : {x: p.x, y: p.y}; });
    out.light = (K && K.ok && K.light) || [];
    out.w1 = W1.map(function(w){ return {ax: w.ax, c: w.c, a: w.a, b: w.b, ext: w.ext, ops: w.ops}; }); out.diag = PD.length; out.oldp = OLDP; out.p1 = P1; out.nuno = S.kisoType === "nuno"; out.wood = wood; out.goushou = goushou; out.ok = true;
    return out;
  }
  /* 見積へ：内部の基礎の長さ・土台（内部の分）・大引・小つなぎ・根太・束 */
  function floorLumber(){
    /* 部分2階は、見積が階ごとに「平屋として」回る（S.floors を1にして、階を順に読み込む）。
       基礎は建物に1つなので、1階の番の時に、本当の1階・2階（2階の重さ込み）で計算する。2階の番では何も返さない（前のままの計算）。 */
    var PF = window.__pf775;
    if (PF){ if (PF.i !== 0) return null; var kf = S.floors, rr = null; PFON = PF; S.floors = PF.floors; try { rr = floorLumber0(); } catch(e){ rr = null; } finally { S.floors = kf; PFON = null; } return rr; }
    return floorLumber0();
  }
  function floorLumber0(){
    var Q = kiso(); if (!Q || !Q.ok) return null; var why = {}; Q.rises.forEach(function(r){ r.why.forEach(function(w){ why[w] = 1; }); });
    var parts = []; if (why["耐力壁"]) parts.push("耐力壁の下"); if (why["2階の壁の下"]) parts.push("2階の壁の下"); if (why["梁を受ける柱"]) parts.push("梁を受ける柱の下"); if (why["屋根の梁"]) parts.push("屋根の梁を受ける通り"); if (why["浴室のふち"] || why["土間のふち"]) parts.push("浴室・土間のふち"); if (why["ますを割る"] || why["ますを割る（間仕切りの下）"]) parts.push("1ますを割る線");
    return {riseM: Q.riseM, riseN: Q.rises.length, riseSpec: parts.join("・") + " 計" + Q.riseM.toFixed(1) + "m（人通口 " + Q.jin.length + "か所・1ますは短い辺3.64m・長い辺5.46m・20㎡まで）",
      dodaiInt: Q.rises.map(function(r){ return Math.round(r.b - r.a); }), dodaiPcs987: (window.TSUGI987 ? (function(){ var o = [], nj = 0; Q.dodai.concat(Q.dodaiD || []).forEach(function(d){ nj += (d.js || []).length; TSUGI987.pcs(d.a, d.b, d.js, "dodai", !!S.precut).forEach(function(v){ o.push(v); }); }); o.nj = nj; return o; })() : null), obiki: Q.obiki.map(function(q){ return Math.round(q.len - 105 + 30 + (q.sk || 0)); }), ko: Q.ko.map(function(q){ return Math.round(q.len - 105 + (q.sk || 0)); }), neda: Q.neda.map(function(q){ return Math.round(q.len + 105 + (q.sk || 0)); }),   /* CAD-1211：sk＝端が斜めの土台に当たる材の、斜めに切る分 */
      obikiUke: Q.obiki.filter(function(q){ return q.uke; }).length,   /* CAD-1225：間仕切りの柱の下の受け（大引と同じ材・obiki の中に入っている） */
      tsuka: Q.tsuka.length, jin: Q.jin.length, anchors: Q.anchors.length + (Q.anchorsD || []).length, slab: Q.slab, wood: Q.wood, goushou: Q.goushou,
      zoneA: Q.cells.reduce(function(m, c){ return m + (c.kind !== "floor" ? c.area : 0); }, 0) / 1e6};   /* CAD-897：床組の無い所（浴室・土間）の広さ㎡＝床合板を張らない */
  }
  /* ---- CAD-915（Fable）：基礎伏図・基礎配筋図を、紙に入る家は 1/50 で描く ----
     アンカーの寸法を1本ずつ図面に書く（翔伍 12/05）には、1/100 では字が入らない。
     図の 1px＝紙の 1/3mm（今までの伏図と同じ字の割合）になる大きさ s＝0.06 で描くと、紙の縮尺がちょうど 1/50 になる。
     凡例は図の右（入らなければ下）。どちらも紙（図の枠 386×228mm）に入らない大きい家は null を返し、今までどおり（1/100）。
     b＝建物の外形（x0・y0・w・h）、tblH＝凡例の表の高さ（px）、area＝紙の図の枠（mm）、wide＝広い凡例の表 */
  function kisoFrame(b, tblH, area, wide){
    if (!b || !(b.w > 0) || !(b.h > 0)) return null;
    var A = area || {w: 386, h: 228}, s = 0.06, kp = 1 / (50 * s), mL = 94, mT = 94, mR = 42, mB = 38, lw = (wide ? 352 : 216) + 10, pw = b.w * s, ph = b.h * s, maxW = A.w / kp - 2, maxH = A.h / kp - 2;
    var Wr = mL + pw + mR + lw, Hr = Math.max(mT + ph + mB, mT + (tblH || 0) + 10);
    if (Wr <= maxW && Hr <= maxH) return {s: s, W: Math.ceil(Wr), H: Math.ceil(Hr), lx: Math.round(mL + pw + mR), ly: mT, side: "right"};
    var Wb = Math.max(mL + pw + mR, lw + 8), Hb = mT + ph + mB + (tblH || 0);
    if (Wb <= maxW && Hb <= maxH) return {s: s, W: Math.ceil(Wb), H: Math.ceil(Hb), lx: 0, ly: Math.round(mT + ph + 12), side: "below"};
    return null;
  }
  /* 図面：基礎伏図（fr＝伏図の枠。H＝伏図の部品） */
  function fsKiso(fr, b, H){
    if (hkOn()){ var hk906 = null; try { hk906 = fsHaikin(fr, b, H); } catch(e){ hk906 = null; } if (hk906) return hk906; }
    var Q = kiso(); if (!Q || !Q.ok) return null; var g = "", r2 = H.r2, pt = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; };
    g += H.outline(fr, true, 150, "fsKiso");
    Q.rises.forEach(function(r){ var cuts = Q.jin.filter(function(j){ return j.ax === r.ax && Math.abs(j.c - r.c) <= 2 && j.t > r.a && j.t < r.b; }).sort(function(u, v){ return u.t - v.t; }), t0 = r.a;
      cuts.forEach(function(j){ if (j.t - j.w / 2 > t0 + 1) g += H.band(fr, pt(r.ax, r.c, t0), pt(r.ax, r.c, j.t - j.w / 2), 150, "fsKisoInt"); g += H.line(fr, pt(r.ax, r.c, j.t - j.w / 2), pt(r.ax, r.c, j.t + j.w / 2), "fsJin", "#111", 0.6, "2.2 1.6"); t0 = j.t + j.w / 2; });
      if (r.b > t0 + 1) g += H.band(fr, pt(r.ax, r.c, t0), pt(r.ax, r.c, r.b), 150, "fsKisoInt"); });
    /* CAD-1075：1階の柱（土台の上に立つ物）を細い線の□で描く。アンカーが柱をよけているのが、この図面だけで確かめられる */
    /* CAD-1211：斜めの辺の土台（Q.dodaiD）の上の柱は、壁の向きに回した□。アンカー（Q.anchorsD）・継ぎ目も同じ印 */
    var QD1211 = Q.dodaiD || [], onDg1211 = function(e, x, y){ var t = (x - e.A[0]) * e.ux + (y - e.A[1]) * e.uy; return t >= -2 && t <= e.L + 2 && Math.abs((x - e.A[0]) * e.uy - (y - e.A[1]) * e.ux) <= 2; };
    (Q.p1 || []).forEach(function(p){ var onA1211 = Q.dodai.some(function(e){ var c = e.ax === "x" ? p.y : p.x, t = e.ax === "x" ? p.x : p.y; return Math.abs(c - e.c) <= 2 && t >= e.a - 2 && t <= e.b + 2; }), dg1211 = onA1211 ? null : QD1211.filter(function(e){ return onDg1211(e, p.x, p.y); })[0]; if (!onA1211 && !dg1211) return;
      var c = fr.P([p.x, p.y]), hw = 52.5 * fr.s; g += "<rect class=\"fsCol1075\" x=\"" + r2(c[0] - hw) + "\" y=\"" + r2(c[1] - hw) + "\" width=\"" + r2(hw * 2) + "\" height=\"" + r2(hw * 2) + "\" fill=\"none\" stroke=\"#111\" stroke-width=\"0.35\"" + (dg1211 ? " transform=\"rotate(" + r2(Math.atan2(dg1211.uy, dg1211.ux) * 180 / Math.PI) + " " + r2(c[0]) + " " + r2(c[1]) + ")\"" : "") + "/>"; });
    Q.anchors.forEach(function(q){ var c = fr.P([q.x, q.y]); g += "<circle class=\"fsAnchor\" cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"1.25\" fill=\"#111\"/>"; });
    (Q.anchorsD || []).forEach(function(q){ var c = fr.P([q.x, q.y]); g += "<circle class=\"fsAnchor fsAnchorD1211\" cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"1.25\" fill=\"#111\"/>"; });
    if (window.TSUGI987) Q.dodai.forEach(function(d){ (d.js || []).forEach(function(t){ g += TSUGI987.mark(fr, pt(d.ax, d.c, t), d.ax === "x" ? [1, 0] : [0, 1], 150); }); });   /* CAD-987：土台の継ぎ目（アンカーは上木の端） */
    if (window.TSUGI987) QD1211.forEach(function(d){ (d.js || []).forEach(function(t){ g += TSUGI987.mark(fr, [d.A[0] + d.ux * t, d.A[1] + d.uy * t], [d.ux, d.uy], 150); }); });
    var tx = function(x, y, t, fs, rot){ var c = fr.P([x, y]); return "<text class=\"fsNote775\" x=\"" + r2(c[0]) + "\" y=\"" + r2(c[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:" + fs + "px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2px\"" + (rot ? " transform=\"rotate(-90 " + r2(c[0]) + " " + r2(c[1]) + ")\"" : "") + ">" + t + "</text>"; };
    var BX = [], bx = function(x, y, w, h){ var c = fr.P([x, y]); return {x0: c[0] - w / 2, y0: c[1] - h / 2, x1: c[0] + w / 2, y1: c[1] + h / 2}; }, hitB = function(b){ return BX.some(function(q){ return b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0; }); };
    /* CAD-915：fsc＝紙にした時の字の大きさ（図の上の px）÷ 描いた時の大きさ。画面は 1。紙は、縮尺 1/D の時 0.3×D×s（6px の字が紙の上で 1.8mm） */
    var fsc = 1; try { if (typeof sheetMode410 !== "undefined" && sheetMode410){ var A915 = (typeof sheetArea410 !== "undefined" && sheetArea410) || {w: 386, h: 228}, d915 = 1 / (Math.min(A915.w / fr.W, A915.h / fr.H) * fr.s), D915 = 500; [10, 20, 30, 50, 100, 150, 200, 300, 500].some(function(v){ if (v >= d915 * 0.999){ D915 = v; return true; } return false; }); fsc = Math.max(0.35, Math.min(1.2, 0.3 * D915 * fr.s)); } } catch(e){ fsc = 1; }
    Q.cells.forEach(function(c){ if (c.kind !== "floor"){ g += tx((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, c.kind === "ub" ? "浴室" : "土間", 7.5, false); BX.push(bx((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, 20 * fsc, 10 * fsc)); } });
    if (Q.hatch && Q.jin.length){ var hw0 = Math.max(7, 560 * fr.s), hh0 = Math.max(5.5, 410 * fr.s); BX.push(bx(Q.hatch.x, Q.hatch.y, hw0 + 2, hh0 + 2)); BX.push(bx(Q.hatch.x, Q.hatch.y + (hh0 / 2 + 5) / fr.s, 58 * fsc, 8 * fsc)); }
    var KJ905 = null; try { KJ905 = kisoJin(); } catch(e){ KJ905 = null; }
    Q.jin.forEach(function(j, ji905){ var jb905 = !!(KJ905 && KJ905.list[ji905] && KJ905.list[ji905].type === "B"), off = 5.2 / fr.s, hz = j.ax === "x", sh915 = ((jb905 ? 34 : 21) * fsc * 0.5 + 300 * fr.s + 4) / fr.s, cands = hz ? [[j.t, j.c + off], [j.t, j.c - off], [j.t, j.c + off * 2.4], [j.t, j.c - off * 2.4], [j.t + sh915, j.c + off], [j.t - sh915, j.c + off], [j.t + sh915, j.c - off], [j.t - sh915, j.c - off]] : [[j.c + off, j.t], [j.c - off, j.t], [j.c + off * 2.4, j.t], [j.c - off * 2.4, j.t], [j.c + off, j.t + sh915], [j.c + off, j.t - sh915], [j.c - off, j.t + sh915], [j.c - off, j.t - sh915]], pick = null;   /* CAD-915：壁に沿ってずらした場所も試す（人通口の端の外） */
      for (var k = 0; k < cands.length; k++){ var b = bx(cands[k][0], cands[k][1], (hz ? (jb905 ? 34 : 21) : 8) * fsc, (hz ? 8 : (jb905 ? 34 : 21)) * fsc); if (!hitB(b)){ pick = cands[k]; BX.push(b); break; } }
      if (!pick){ pick = cands[0]; BX.push(bx(pick[0], pick[1], (hz ? (jb905 ? 34 : 21) : 8) * fsc, (hz ? 8 : (jb905 ? 34 : 21)) * fsc)); }
      g += tx(pick[0], pick[1], jb905 ? "人通口（梁）" : "人通口", 6, !hz); });
    /* ---- CAD-915（Fable）：ホールダウンの印と付ける側、アンカー1本ずつの寸法 ----
       字（寸法の数字・名札）は、ほかの字・立ち上がりの帯・上と左の寸法の列・凡例に重ねない。FS9＝紙の上で 1.8mm になる字の、図の上の高さ */
    var FS9 = 6 * fsc, pbx = function(cx, cy, w, h){ return {x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2}; }, poly915 = Q.poly || [];
    var inP915 = function(x, y){ var c = false; for (var i = 0, j = poly915.length - 1; i < poly915.length; j = i++){ var p = poly915[i], q = poly915[j]; if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
    var toMM = function(X, Y){ return [b.x0 + (X - fr.mL) / fr.s, b.y0 + (Y - fr.mT) / fr.s]; };
    var onBand = function(X, Y){ var m = toMM(X, Y), tl = 75 + 1.2 / fr.s, on = function(e){ var c = e.ax === "x" ? m[1] : m[0], t = e.ax === "x" ? m[0] : m[1]; return Math.abs(c - e.c) <= tl && t >= e.a - tl && t <= e.b + tl; }; return Q.perim.some(on) || Q.rises.some(on) || (Q.perimD || []).some(function(e){ var t = Math.max(0, Math.min(e.L, (m[0] - e.A[0]) * e.ux + (m[1] - e.A[1]) * e.uy)); return Math.hypot(m[0] - e.A[0] - e.ux * t, m[1] - e.A[1] - e.uy * t) <= tl; }); };   /* CAD-1211：斜めの辺の帯にも字を重ねない */
    var bandHit = function(B){ for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (onBand(B.x0 + (B.x1 - B.x0) * i / 2, B.y0 + (B.y1 - B.y0) * j / 2)) return true; return false; };
    (function(){ var pr = fr.P([b.x1, b.y1]), pl = fr.P([b.x0, b.y0]);   /* 上と左の寸法の列・通り芯の丸、凡例の表 */
      BX.push({x0: 0, y0: 0, x1: pr[0] + 30, y1: fr.mT - 20.5}); BX.push({x0: 0, y0: 0, x1: fr.mL - 20.5, y1: pr[1] + 30});
      if (fr.k915){ if (fr.k915.side === "right") BX.push({x0: fr.k915.lx - 2, y0: fr.k915.ly - 2, x1: fr.W, y1: fr.H}); else BX.push({x0: 0, y0: fr.k915.ly - 2, x1: fr.W, y1: fr.H}); }
      else BX.push({x0: 0, y0: pr[1] + 38 - 27, x1: fr.W, y1: fr.H}); })();
    var HDL915 = []; try { HDL915 = hdList(); } catch(e){ HDL915 = []; }
    HDL915.forEach(function(h){ var q = fr.P([h.x, h.y]), sd = h.side || null;   /* ◉＝ホールダウンの柱。▲＝アンカーを付ける側（部屋側へ寄せる柱は、▲も部屋側へずらして描く） */
      g += "<g class=\"fsHd\"><circle cx=\"" + r2(q[0]) + "\" cy=\"" + r2(q[1]) + "\" r=\"3.6\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\"/><circle cx=\"" + r2(q[0]) + "\" cy=\"" + r2(q[1]) + "\" r=\"1.4\" fill=\"#111\"/>";
      if (sd && !sd.warn && (sd.ux || sd.uy)){ var ox = sd.in ? sd.in.ux * 3 : 0, oy = sd.in ? sd.in.uy * 3 : 0, nx = -sd.uy, ny = sd.ux, a0 = 5.6, a1 = 9.8, hw = 2.3;
        g += "<polygon class=\"fsHdSide915\" points=\"" + [[q[0] + ox + sd.ux * a1, q[1] + oy + sd.uy * a1], [q[0] + ox + sd.ux * a0 + nx * hw, q[1] + oy + sd.uy * a0 + ny * hw], [q[0] + ox + sd.ux * a0 - nx * hw, q[1] + oy + sd.uy * a0 - ny * hw]].map(function(p){ return r2(p[0]) + "," + r2(p[1]); }).join(" ") + "\" fill=\"#111\"/>"; }
      g += "</g>"; BX.push(pbx(q[0], q[1], 9, 9)); });
    HDL915.forEach(function(h){ var q = fr.P([h.x, h.y]), sd = h.side || null, wn = !!(sd && sd.warn), t = h.nm + (h.off ? "・芯から" + h.off : "") + (wn ? "（付ける側は要確認）" : (sd && sd.in) ? "・" + sd.in.nm + "へ" : ""), tw = 2, i;   /* CAD-917：柱芯からの寄り（hdOff）も名札に書く */
      for (i = 0; i < t.length; i++) tw += /[ -~]/.test(t.charAt(i)) ? FS9 * 0.6 : FS9;
      var cands = []; [13, 20.5, 28].forEach(function(dy){ [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function(d){ var c = [q[0] + d[0] * (tw / 2 + 6), q[1] + d[1] * dy], m = toMM(c[0], c[1]); cands.push({c: c, in: inP915(m[0], m[1]) ? 0 : 1, k: cands.length}); }); });
      cands.sort(function(u, v){ return (u.in - v.in) || (u.k - v.k); });   /* 建物の中が先（外は寸法の列がある） */
      var pk = null; for (i = 0; i < cands.length && !pk; i++){ var B = pbx(cands[i].c[0], cands[i].c[1], tw, FS9 + 1.4); if (!hitB(B) && !bandHit(B) && B.x0 > 2 && B.y0 > 2 && B.x1 < fr.W - 2 && B.y1 < fr.H - 2){ pk = cands[i].c; BX.push(B); } }
      if (!pk){ pk = cands[0].c; BX.push(pbx(pk[0], pk[1], tw, FS9 + 1.4)); }
      g += "<text class=\"fsHdNm915\" x=\"" + r2(pk[0]) + "\" y=\"" + r2(pk[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:6px;fill:" + (wn ? "#ea580c" : "#111") + ";paint-order:stroke;stroke:#fff;stroke-width:1.6px\">" + t + "</text>"; });
    /* アンカーの寸法：紙が 1/50 の時は、1本ずつ「いちばん近い通り芯からの寸法」を、小さい寸法線つきで書く（外まわりの壁は外側）。
       1/100 の時は字が入らないので、今までどおり、通り芯から200でない物（人通口をよけた物など）だけ数字を書く（CAD-907） */
    /* CAD-1075：人通口も、通り芯から近い方の端までの寸法を書く（幅は凡例の600）。基礎屋が図面を測らずに作れるように */
    var JD1075 = []; try { var TJ1075 = tori(); if (TJ1075 && fr.k915) Q.jin.forEach(function(j){ var hzj = j.ax === "x", best = null; [j.t - j.w / 2, j.t + j.w / 2].forEach(function(e){ var gj = TJ1075.near(hzj, e), dj = Math.abs(e - gj); if (dj > 1 && (best === null || dj < best.d)) best = {e: e, g: gj, d: dj}; });
        if (best) JD1075.push(hzj ? {x: best.e, y: j.c, ax: "x", jin: 1, o: {g: best.g, off: Math.round(best.e - best.g), std: false}} : {x: j.c, y: best.e, ax: "y", jin: 1, o: {g: best.g, off: Math.round(best.e - best.g), std: false}}); }); } catch(e){ JD1075 = []; }
    try { var T907 = tori(); if (T907) Q.anchors.concat(JD1075).forEach(function(a){ var o = a.jin ? a.o : ancOff(a, T907), hz7 = a.ax === "x", txt = String(Math.abs(o.off));
        if (!fr.k915){ if (o.std || a.jin) return; var d7 = 5.4 / fr.s, cs0 = hz7 ? [[a.x, a.y - d7], [a.x, a.y + d7], [a.x, a.y - d7 * 2], [a.x, a.y + d7 * 2]] : [[a.x + d7, a.y], [a.x - d7, a.y], [a.x + d7 * 2, a.y], [a.x - d7 * 2, a.y]], p0 = null;
          for (var k0 = 0; k0 < cs0.length && !p0; k0++){ var w0 = txt.length * 1.8 / 0.3 * fsc * 0.6 + 1.6, h0 = 1.8 / 0.3 * fsc + 1, b0 = bx(cs0[k0][0], cs0[k0][1], hz7 ? w0 : h0, hz7 ? h0 : w0); if (!hitB(b0)){ p0 = cs0[k0]; BX.push(b0); } }
          if (!p0) p0 = cs0[0];
          var c0 = fr.P(p0); g += "<text class=\"fsAncDim907\" x=\"" + r2(c0[0]) + "\" y=\"" + r2(c0[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:4.6px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:1.6px\"" + (hz7 ? "" : " transform=\"rotate(-90 " + r2(c0[0]) + " " + r2(c0[1]) + ")\"") + ">" + txt + "</text>"; return; }
        var A0 = fr.P([a.x, a.y]), G0 = fr.P(hz7 ? [o.g, a.y] : [a.x, o.g]), tw = txt.length * FS9 * 0.6 + 1.6, th = FS9 + 1.2, d1 = 7.6, d2 = d1 + 1.6 + th / 2;
        var pIn = hz7 ? inP915(a.x, a.y + 300) : inP915(a.x + 300, a.y), mIn = hz7 ? inP915(a.x, a.y - 300) : inP915(a.x - 300, a.y), sides = (pIn && !mIn) ? [-1, 1] : [1, -1];
        var mid = [(A0[0] + G0[0]) / 2, (A0[1] + G0[1]) / 2], cs = []; [d2, d2 + th + 1].forEach(function(dd){ sides.forEach(function(sg){ cs.push([sg, dd]); }); });
        /* 字は寸法線の真ん中。通り芯の所に直交する壁がある時は、その帯に掛からない所まで、アンカーの側へずらす（sh＝ずらす量） */
        var dir7 = hz7 ? (A0[0] >= G0[0] ? 1 : -1) : (A0[1] >= G0[1] ? 1 : -1), fb7 = 0;
        var at = function(c, sh){ var cx = hz7 ? mid[0] + dir7 * sh : mid[0] + c[0] * c[1], cy = hz7 ? mid[1] + c[0] * c[1] : mid[1] + dir7 * sh; return {x: cx, y: cy, sg: c[0], B: hz7 ? pbx(cx, cy, tw, th) : pbx(cx, cy, th, tw)}; }, pk = null;
        [0, 3, 5.6, 8.4].forEach(function(sh){ for (var k7 = 0; k7 < cs.length && !pk; k7++){ var q7 = at(cs[k7], sh); if (!hitB(q7.B) && !bandHit(q7.B)) pk = q7; } });
        if (!pk){ pk = at(cs[0], 0); fb7 = 1; }
        BX.push(pk.B);
        var sg7 = pk.sg, e0 = hz7 ? [G0[0], G0[1] + sg7 * d1] : [G0[0] + sg7 * d1, G0[1]], e1 = hz7 ? [A0[0], A0[1] + sg7 * d1] : [A0[0] + sg7 * d1, A0[1]], x1 = hz7 ? [A0[0], A0[1] + sg7 * 2.4] : [A0[0] + sg7 * 2.4, A0[1]], x2 = hz7 ? [A0[0], A0[1] + sg7 * (d1 + 1.6)] : [A0[0] + sg7 * (d1 + 1.6), A0[1]];
        var ln = function(p, q, w){ return "<line x1=\"" + r2(p[0]) + "\" y1=\"" + r2(p[1]) + "\" x2=\"" + r2(q[0]) + "\" y2=\"" + r2(q[1]) + "\" stroke=\"#111\" stroke-width=\"" + w + "\"/>"; }, tk = function(p){ return ln([p[0] - 1.5, p[1] + 1.5], [p[0] + 1.5, p[1] - 1.5], 0.6); };
        g += "<g class=\"fsAncDimL915\">" + ln(e0, e1, 0.5) + tk(e0) + tk(e1) + ln(x1, x2, 0.4) + "</g>";
        g += "<text class=\"" + (a.jin ? "fsJinDim1075" : "fsAncDim907") + (fb7 ? " fsAncFb915" : "") + "\" x=\"" + r2(pk.x) + "\" y=\"" + r2(pk.y) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:4.6px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:1.6px\"" + (hz7 ? "" : " transform=\"rotate(-90 " + r2(pk.x) + " " + r2(pk.y) + ")\"") + ">" + txt + "</text>"; }); } catch(e){ try { console.warn("anc915", e); } catch(e2){} }
    /* CAD-1211：斜めの辺のアンカーの寸法。辺の外側に、壁と平行の寸法線を引いて、角 → アンカー → アンカー → 角 の間の長さ（壁に沿って測る）を書く。
       通り芯からの寸法では、斜めの壁の上の位置が出せないため。紙が 1/50 の時だけ（1/100 は字が入らない。点だけ） */
    try { if (fr.k915) QD1211.forEach(function(d){ var as = (Q.anchorsD || []).filter(function(a){ return a.di === d.di; }).map(function(a){ return a.t; }).sort(function(p, q){ return p - q; }); if (!as.length) return;
        var nx = -d.uy, ny = d.ux, mx = (d.A[0] + d.B[0]) / 2, my = (d.A[1] + d.B[1]) / 2; if (inP915(mx + nx * 300, my + ny * 300)){ nx = -nx; ny = -ny; }   /* 外へ向く向き */
        var ts = [0].concat(as, [d.L]), off = 150 * fr.s / 2 + 7.6, PP = function(t, k){ var c = fr.P([d.A[0] + d.ux * t, d.A[1] + d.uy * t]); return [c[0] + nx * k, c[1] + ny * k]; }, ang = Math.atan2(d.uy, d.ux) * 180 / Math.PI; if (ang > 90 || ang <= -90) ang += 180;
        var ln2 = function(p, q, w){ return "<line x1=\"" + r2(p[0]) + "\" y1=\"" + r2(p[1]) + "\" x2=\"" + r2(q[0]) + "\" y2=\"" + r2(q[1]) + "\" stroke=\"#111\" stroke-width=\"" + w + "\"/>"; };
        var s = "<g class=\"fsAncDimD1211\">" + ln2(PP(0, off), PP(d.L, off), 0.5);
        ts.forEach(function(t){ var c0 = PP(t, off); s += ln2([c0[0] - 1.5, c0[1] + 1.5], [c0[0] + 1.5, c0[1] - 1.5], 0.6); s += ln2(PP(t, (t > 0.5 && t < d.L - 0.5) ? 2.4 : 150 * fr.s / 2 + 1.2), PP(t, off + 1.6), 0.4); });
        g += s + "</g>";
        for (var i = 0; i + 1 < ts.length; i++){ var sgL = ts[i + 1] - ts[i]; if (sgL < 1) continue; var m9 = PP((ts[i] + ts[i + 1]) / 2, off + 1.6 + FS9 / 2), tx9 = String(Math.round(sgL)).replace(/(\d)(?=(\d{3})+$)/g, "$1,");
          g += "<text class=\"fsAncDimT1211\" x=\"" + r2(m9[0]) + "\" y=\"" + r2(m9[1]) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:4.6px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:1.6px\" transform=\"rotate(" + r2(ang) + " " + r2(m9[0]) + " " + r2(m9[1]) + ")\">" + tx9 + "</text>"; BX.push(pbx(m9[0], m9[1], tx9.length * FS9 * 0.6 + 2, tx9.length * FS9 * 0.6 + 2)); }
      }); } catch(e){ try { console.warn("anc1211", e); } catch(e2){} }
    /* 玄関ドア（土台が切れる所）：範囲を細い線で示して、名札を付ける */
    (Q.entDoors || []).forEach(function(o){ var hz = o.ax === "x", m = (o.a + o.b) / 2, pIn = hz ? inP915(m, o.c + 300) : inP915(o.c + 300, m), sg = pIn ? -1 : 1, t = "玄関ドア（土台なし）", tw = t.length * FS9 + 2, th = FS9 + 1.4, pk = null;
      var P0 = fr.P(hz ? [o.a, o.c] : [o.c, o.a]), P1 = fr.P(hz ? [o.b, o.c] : [o.c, o.b]), C0 = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2], cs = [[sg, 12.4], [sg, 19.6], [sg, 26.8], [-sg, 12.4], [-sg, 19.6]];
      var at = function(c){ var cx = hz ? C0[0] : C0[0] + c[0] * c[1], cy = hz ? C0[1] + c[0] * c[1] : C0[1]; return {x: cx, y: cy, B: hz ? pbx(cx, cy, tw, th) : pbx(cx, cy, th, tw)}; };
      for (var k = 0; k < cs.length && !pk; k++){ var q = at(cs[k]); if (!hitB(q.B) && !bandHit(q.B) && q.B.x0 > 2 && q.B.y0 > 2 && q.B.x1 < fr.W - 2 && q.B.y1 < fr.H - 2) pk = q; }
      if (!pk) pk = at(cs[0]); BX.push(pk.B);
      var e0 = hz ? [P0[0], P0[1] + sg * 5.9] : [P0[0] + sg * 5.9, P0[1]], e1 = hz ? [P1[0], P1[1] + sg * 5.9] : [P1[0] + sg * 5.9, P1[1]], cap = function(p){ return hz ? "<line x1=\"" + r2(p[0]) + "\" y1=\"" + r2(p[1] - 1.6) + "\" x2=\"" + r2(p[0]) + "\" y2=\"" + r2(p[1] + 1.6) + "\" stroke=\"#111\" stroke-width=\"0.5\"/>" : "<line x1=\"" + r2(p[0] - 1.6) + "\" y1=\"" + r2(p[1]) + "\" x2=\"" + r2(p[0] + 1.6) + "\" y2=\"" + r2(p[1]) + "\" stroke=\"#111\" stroke-width=\"0.5\"/>"; };
      g += "<g class=\"fsEnt915\"><line x1=\"" + r2(e0[0]) + "\" y1=\"" + r2(e0[1]) + "\" x2=\"" + r2(e1[0]) + "\" y2=\"" + r2(e1[1]) + "\" stroke=\"#111\" stroke-width=\"0.5\" stroke-dasharray=\"2.4 1.4\"/>" + cap(e0) + cap(e1) + "</g>";
      g += "<text class=\"fsEntNm915\" x=\"" + r2(pk.x) + "\" y=\"" + r2(pk.y) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:6px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:1.6px\"" + (hz ? "" : " transform=\"rotate(-90 " + r2(pk.x) + " " + r2(pk.y) + ")\"") + ">" + t + "</text>"; });
    if (Q.hatch && Q.jin.length){ var hc = fr.P([Q.hatch.x, Q.hatch.y]), hw = Math.max(7, 560 * fr.s), hh = Math.max(5.5, 410 * fr.s), hx = hc[0] - hw / 2, hy = hc[1] - hh / 2, hs = "stroke=\"#111\" stroke-width=\"0.6\"";
      g += "<g class=\"fsHatch775\"><rect x=\"" + r2(hx) + "\" y=\"" + r2(hy) + "\" width=\"" + r2(hw) + "\" height=\"" + r2(hh) + "\" fill=\"#fff\" " + hs + (Q.hatch.placed ? "" : " stroke-dasharray=\"2 1.4\"") + "/><line x1=\"" + r2(hx) + "\" y1=\"" + r2(hy) + "\" x2=\"" + r2(hx + hw) + "\" y2=\"" + r2(hy + hh) + "\" " + hs + "/><line x1=\"" + r2(hx) + "\" y1=\"" + r2(hy + hh) + "\" x2=\"" + r2(hx + hw) + "\" y2=\"" + r2(hy) + "\" " + hs + "/></g>";
      g += tx(Q.hatch.x, Q.hatch.y + (hh / 2 + 5) / fr.s, "床下点検口" + (Q.hatch.placed ? "" : "（想定）"), 6, false); }
    try { g += H.outlineLbl393(fr, true, "幅150"); } catch(e){}
    return {g: g, legend: "基礎伏図：立ち上がりは、外まわりと、耐力壁の下・" + (Q.rises.some(function(r){ return r.why.indexOf("屋根の梁") >= 0; }) ? "屋根の梁を受ける通り" : "重さを受ける柱（梁・2階の柱を受ける柱）の下") + "・浴室と土間のふちに通しています（見積と同じ長さ）。人通口は " + Q.jin.length + " か所（床下点検口＝" + (Q.hatch ? Q.hatch.how : "―") + " から全部の床下へ行ける向き）、アンカーボルト（●）は " + (Q.anchors.length + (Q.anchorsD || []).length) + " 本。底盤は " + Q.slab.txt + "。"};
  }

  /* ---- CAD-906（Fable）：基礎配筋図（S-15）。基礎伏図と同じ形の上に、底盤の鉄筋の記号（S1・ますごとの内のりの短い辺）・
     立ち上がりの種類（A＝外まわり・B＝内部）・人通口の補強の種類を書く。図面集が window.__hk906 を立てて、基礎伏図の描き方（fsRender の "kiso"）を借りる ---- */
  function hkOn(){ try { return !!window.__hk906; } catch(e){ return false; } }
  function fsHaikin(fr, b, H){
    var Q = kiso(); if (!Q || !Q.ok) return null; var KJ = null; try { KJ = kisoJin(); } catch(e){ KJ = null; }
    var g = "", r2 = H.r2, nuno = !!Q.nuno, pt = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; };
    g += H.outline(fr, true, 150, "fsKiso");
    Q.rises.forEach(function(r){ var cuts = Q.jin.filter(function(j){ return j.ax === r.ax && Math.abs(j.c - r.c) <= 2 && j.t > r.a && j.t < r.b; }).sort(function(u, v){ return u.t - v.t; }), t0 = r.a;
      cuts.forEach(function(j){ if (j.t - j.w / 2 > t0 + 1) g += H.band(fr, pt(r.ax, r.c, t0), pt(r.ax, r.c, j.t - j.w / 2), 150, "fsKisoInt"); g += H.line(fr, pt(r.ax, r.c, j.t - j.w / 2), pt(r.ax, r.c, j.t + j.w / 2), "fsJin", "#111", 0.6, "2.2 1.6"); t0 = j.t + j.w / 2; });
      if (r.b > t0 + 1) g += H.band(fr, pt(r.ax, r.c, t0), pt(r.ax, r.c, r.b), 150, "fsKisoInt"); });
    var T = function(X, Y, t, fs, rot){ return "<text class=\"fsNote775 hkTx906\" x=\"" + r2(X) + "\" y=\"" + r2(Y) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:" + fs + "px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2px\"" + (rot ? " transform=\"rotate(-90 " + r2(X) + " " + r2(Y) + ")\"" : "") + ">" + t + "</text>"; };
    var BX = [], box = function(X, Y, w, h){ return {x0: X - w / 2, y0: Y - h / 2, x1: X + w / 2, y1: Y + h / 2}; }, hit = function(q){ return BX.some(function(o){ return q.x0 < o.x1 && q.x1 > o.x0 && q.y0 < o.y1 && q.y1 > o.y0; }); };
    var mark = function(X, Y, t, cls){ return "<g class=\"hkMark906 " + cls + "\"><circle cx=\"" + r2(X) + "\" cy=\"" + r2(Y) + "\" r=\"4.3\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.7\"/><text x=\"" + r2(X) + "\" y=\"" + r2(Y + 0.2) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:5.2px;font-weight:700;fill:#111\">" + t + "</text></g>"; };
    var arrow = function(X, Y, L, hz){ var a = hz ? [X - L, Y, X + L, Y] : [X, Y - L, X, Y + L], s = "<line x1=\"" + r2(a[0]) + "\" y1=\"" + r2(a[1]) + "\" x2=\"" + r2(a[2]) + "\" y2=\"" + r2(a[3]) + "\" stroke=\"#111\" stroke-width=\"0.6\"/>";
      var hd = function(x, y, dx, dy){ return "<path d=\"M" + r2(x) + " " + r2(y) + "L" + r2(x - dx * 2.6 - dy * 1.2) + " " + r2(y - dy * 2.6 - dx * 1.2) + "L" + r2(x - dx * 2.6 + dy * 1.2) + " " + r2(y - dy * 2.6 + dx * 1.2) + "Z\" fill=\"#111\"/>"; };
      return s + (hz ? hd(X + L, Y, 1, 0) + hd(X - L, Y, -1, 0) : hd(X, Y + L, 0, 1) + hd(X, Y - L, 0, -1)); };
    /* ますごと：底盤の記号（縦横の矢印＋S1）と、内のりの短い辺。★＝いちばん大きいます（底盤の鉄筋を決めたます） */
    var maxS = 0, cellTx = []; Q.cells.forEach(function(c){ maxS = Math.max(maxS, c.short - 150); });
    Q.cells.forEach(function(c){ var C = fr.P(c.cut ? [c.cx, c.cy] : [(c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2]), wp = c.w * fr.s, hp = c.h * fr.s, L = Math.min(11, wp * 0.3, hp * 0.3), nm = c.kind === "ub" ? "浴室" : c.kind !== "floor" ? "土間" : "", up = 0, dn = 0;
      if (!nuno){
        if (L >= 7){ g += "<g class=\"hkSlab906\">" + arrow(C[0], C[1], L, true) + arrow(C[0], C[1], L, false) + "</g>"; up = dn = L; BX.push(box(C[0], C[1], L * 2 + 1, L * 2 + 1)); } else { up = dn = 4.3; BX.push(box(C[0], C[1], 9.4, 9.4)); }
        g += mark(C[0], C[1], "S1", "hkS906");
        var st = "短辺" + ((c.short - 150) / 1000).toFixed(2) + "m" + (Math.abs(c.short - 150 - maxS) < 1 ? "★" : ""), sw = st.length * 3.6 + 6;
        var named = !!(nm && hp / 2 > up + 9 && wp > 20); if (named){ g += T(C[0], C[1] - up - 5, nm, 6.5); BX.push(box(C[0], C[1] - up - 5, 16, 8)); }
        if (wp > sw + 4 && hp / 2 > dn + 9) cellTx.push({x: C[0], y1: C[1] + dn + 4.6, y2: named ? null : C[1] - up - 4.6, st: st, sw: sw});
      } else {
        var lb = nm || ((wp > 60 && hp > 16) ? "防湿コンクリート" : ""); if (lb){ g += T(C[0], C[1], lb, nm ? 7 : 6); BX.push(box(C[0], C[1], nm ? 18 : 52, 9)); }
      } });
    /* 人通口：補強の種類（補強筋＝人通口／地中梁＝人通口（梁））。字は人通口の横。ほかの字・記号・立ち上がりの線に重ならない所を探す（無ければ、いちばん重なりの少ない所） */
    var WB = []; Q.perim.concat(Q.rises).forEach(function(r){ var A = fr.P(pt(r.ax, r.c, r.a)), B = fr.P(pt(r.ax, r.c, r.b)), h = 75 * fr.s + 0.6; WB.push({x0: Math.min(A[0], B[0]) - h, y0: Math.min(A[1], B[1]) - h, x1: Math.max(A[0], B[0]) + h, y1: Math.max(A[1], B[1]) + h}); });
    Q.jin.forEach(function(j, ji){ var jb = !!(KJ && KJ.list[ji] && KJ.list[ji].type === "B"), off = 75 + 5.6 / fr.s, hz = j.ax === "x", lw = jb ? 34 : 21, sh = (lw / 2 + 4) / fr.s + j.w / 2, cands = [], pick = null, best = null;
      var hl = (lw / 2) / fr.s, inB = function(c){ return [-hl, 0, hl].every(function(u){ return inPoly(Q.poly, hz ? c[0] + u : c[0], hz ? c[1] : c[1] + u); }); };   /* 字は建物の中に（外まわりの外へ出さない） */
      [0, sh, -sh, sh * 0.5, -sh * 0.5, sh * 1.7, -sh * 1.7].forEach(function(d){ [off, -off, off * 2.2, -off * 2.2].forEach(function(o){ var c = hz ? [j.t + d, j.c + o] : [j.c + o, j.t + d]; if (inB(c)) cands.push(c); }); });
      if (!cands.length) cands.push(hz ? [j.t, j.c + off] : [j.c + off, j.t]);
      for (var k = 0; k < cands.length && !pick; k++){ var P = fr.P(cands[k]), q = box(P[0], P[1], hz ? lw : 8, hz ? 8 : lw), ov = 0;
        BX.concat(WB).forEach(function(o){ var w = Math.min(q.x1, o.x1) - Math.max(q.x0, o.x0), h = Math.min(q.y1, o.y1) - Math.max(q.y0, o.y0); if (w > 0 && h > 0) ov += w * h; });
        if (!ov){ pick = P; BX.push(q); } else if (!best || ov < best.ov) best = {P: P, q: q, ov: ov}; }
      if (!pick){ pick = best.P; BX.push(best.q); }
      g += T(pick[0], pick[1], jb ? "人通口（梁）" : "人通口", 6, !hz); });
    cellTx.forEach(function(o){ var ys = [o.y1].concat(o.y2 === null ? [] : [o.y2]); for (var i = 0; i < ys.length; i++){ var q = box(o.x, ys[i], o.sw, 6.5); if (!hit(q)){ g += T(o.x, ys[i], o.st, 5.2); BX.push(q); break; } } });
    /* 立ち上がりの種類：線の上に ○A（外まわり）・○B（内部）。人通口・交点・ほかの字をよける */
    var onJin = function(ax, c, t){ return Q.jin.some(function(j){ return j.ax === ax && Math.abs(j.c - c) <= 2 && Math.abs(j.t - t) < j.w / 2 + 5 / fr.s; }); };
    var nearX = function(ax, c, t){ return Q.rises.concat(Q.perim).some(function(q){ return q.ax !== ax && Math.abs(q.c - t) < 5.5 / fr.s && c >= q.a - 80 && c <= q.b + 80; }); };
    var putMark = function(ax, c, a, e, letter){ if ((e - a) * fr.s < 14) return; var fs = [0.5, 0.36, 0.64, 0.25, 0.75, 0.15, 0.85], done = false;
      for (var i = 0; i < fs.length && !done; i++){ var t = a + (e - a) * fs[i]; if (onJin(ax, c, t) || nearX(ax, c, t)) continue; var P = fr.P(pt(ax, c, t)), q = box(P[0], P[1], 9.4, 9.4); if (hit(q)) continue; BX.push(q); g += mark(P[0], P[1], letter, "hk" + letter + "906"); done = true; } };
    Q.perim.forEach(function(e){ putMark(e.ax, e.c, e.a, e.b, "A"); });
    (Q.perimD || []).forEach(function(e){ if (e.L * fr.s < 14) return; var fs = [0.5, 0.36, 0.64, 0.25, 0.75]; for (var i = 0; i < fs.length; i++){ var P = fr.P([e.A[0] + e.ux * e.L * fs[i], e.A[1] + e.uy * e.L * fs[i]]), q = box(P[0], P[1], 9.4, 9.4); if (hit(q)) continue; BX.push(q); g += mark(P[0], P[1], "A", "hkA906"); break; } });   /* CAD-1211：斜めの辺も外まわり（A） */
    Q.rises.forEach(function(r){ putMark(r.ax, r.c, r.a, r.b, "B"); });
    return {g: g, legend: "基礎配筋図：" + (nuno ? "布基礎です。底盤（フーチング）は立ち上がりの下に通ります。" : "底盤はどのますも " + Q.slab.txt + "（縦横）。") + "○の字は立ち上がりの種類（A＝外まわり・B＝内部）で、断面は基礎断面詳細図（S-11）。人通口は " + Q.jin.length + " か所" + ((KJ && KJ.nB) ? "（うち地中梁で補強 " + KJ.nB + " か所）" : "") + "。"};
  }
  function haikinLegend(){
    var Q = kiso(); if (!Q || !Q.ok) return null; var sp = kisoSpec(), KJ = null; try { KJ = kisoJin(); } catch(e){ KJ = null; }
    var nuno = !!Q.nuno, vp = nuno ? 300 : 200, rows = [];
    if (!nuno) rows.push({sw: "mk906", mk: "S1", nm: "底盤", sz: "t" + Q.slab.t + "・" + Q.slab.bar + "@" + Q.slab.pitch + " 縦横（" + Q.slab.layer + "）"});
    else rows.push({sw: "", nm: "底盤（フーチング）", sz: "幅" + sp.footW + "・厚150・D10@300"});
    rows.push({sw: "mk906", mk: "A", nm: "外まわりの立ち上がり", sz: "幅150・主筋上下各1-D13・縦筋D10@" + vp});
    if (Q.rises.length) rows.push({sw: "mk906", mk: "B", nm: "内部の立ち上がり", sz: "幅150・主筋上下各1-D13・縦筋D10@" + vp});
    if (KJ && KJ.nA) rows.push({sw: "dash", nm: "人通口 " + KJ.nA + "か所", sz: "幅600・横筋2-D13・縦筋D13・斜めD10"});
    if (KJ && KJ.nB){ rows.push({sw: "dash", nm: "人通口（梁）" + KJ.nB + "か所", sz: "地中梁 幅300・底盤の下へ250"}); rows.push({sw: "", nm: "　地中梁の鉄筋", sz: "主筋 上下各2-D13・あばら筋 D10@150"}); }
    if (nuno) rows.push({sw: "", nm: "床下", sz: "防湿コンクリート t60・防湿シート"});
    rows.push({sw: "", nm: "縦筋の上端", sz: "フック付き（主筋に緊結）"});
    rows.push({sw: "", nm: "継手・定着", sz: "40d以上（D13＝520・D10＝400）"});
    rows.push({sw: "", nm: "かぶり厚さ", sz: "立ち上がり40以上・底盤60以上"});
    rows.wide906 = true; return rows;
  }
  function haikinNotes(){
    var Q = kiso(); if (!Q || !Q.ok) return []; var n = [];
    if (Q.nuno) n.push("布基礎。底盤（フーチング）の幅は、告示1347号の表（地耐力と階数）による。床下は防湿コンクリート。");
    else { n.push("底盤の鉄筋は、いちばん大きいます（★・内のりの短い辺" + (Q.slab.maxShort / 1000).toFixed(2) + "m）と建物の重さから、べた基礎配筋表で決めた。どのますも同じ。");
      if (Q.slab.tbl && Q.slab.tbl > Q.slab.pitch) n.push("配筋表では@" + Q.slab.tbl + "でよい大きさだが、標準の@" + Q.slab.pitch + "にしている（細かい方＝安全側）。"); }
    n.push("○の字は立ち上がりの種類（A＝外まわり・B＝内部）。断面と人通口の補強の形は、S-11 基礎断面詳細図による。");
    n.push("立ち上がりの縦筋は、フック付きの鉄筋で主筋に緊結する（フック付きと同等の性能が認められた組立鉄筋でもよい）。");
    n.push("出隅・入隅・T字の所は、横筋を折り曲げて相手の立ち上がりへ40d以上定着する。鉄筋SD295。スペーサーでかぶりを確保する。");
    n.push("標準の目安。配筋は構造計算・設計者の確認で決める。単位はmm。");
    return n;
  }

  /* ---- CAD-907（Fable）：通り芯（図面の番付と同じ並び）。xs＝いろはの通り（縦の線）、ys＝数字の通り（横の線） ---- */
  /* ホールダウンのアンカー（M16）：柱のどちら側に付けるか・柱芯からの寄りは、採用する金物と筋交いの向きで決まる。アプリは決めない（図面には書き入れる欄を出す）。
     S.hdOff（柱芯からの寄り mm）が入っている家だけ、その数字を書く（今は入れる画面が無い。翔伍さんのいつもの寸法が分かったら足す） */
  /* CAD-914（Opus）：翔伍さん（12/05）「タナカを標準にして、お客さんも選べる様に。わかりやすく」
     標準＝タナカのホールダウン（柱芯から HD_TANAKA914 mm）。ほかのメーカー＝構造の設定で寸法を入れる（S.hdOff）
     CAD-1075（Fable・翔伍 12/11「ビス止め、タナカ合ってる」）：タナカ「ビスどめホールダウンU」（15・20・25・35kN用。U字の寸法はどれも同じ）の製品図で確かめた。
       背板 厚6・U字の出 38.5（板厚4.5・内のりの幅17）。M16（太さ16）の芯が入るのは、柱の面から およそ 22（座金が背板に当たらない）〜31.5（U字の奥）。
       真ん中の 27.5 を標準にする：柱芯から＝柱の半分（105角は 52.5）＋27.5＝80。前の 90 は仮の数字で、柱の面から 37.5＝U字の奥（40）に当たって入らなかった。
       動かせるのは前後 5mm ほど。埋込みは 360 以上（35kN用は 375 以上。タナカの性能認定の条件・Zマークのホールダウン専用アンカー） */
  var HD_FACE1075 = 27.5, HD_COL1075 = 105, HD_TANAKA914 = Math.round(HD_COL1075 / 2 + HD_FACE1075);
  function hdMk(){ return S.hdMk === "other" ? "ほかのメーカー" : "タナカ"; }
  /* CAD-1080（翔伍 12/12「じゅうちゃんにたのんで」）：ほかのメーカーのホールダウンの寸法の表。じゅうちゃんが data 枝の data/catalog/kanamono/holddown.json に入れると、
     仕様の画面の「ほかのメーカー」に、メーカーと製品が自動で出る（選ぶと S.hdOff＝柱の半分＋face、S.hdMaker・S.hdProd・S.hdFace・S.hdEmbed に入る）。
     face（柱の面からアンカーM16の芯まで）が入っていない製品は出さない（数字を作らない）。届く前・読めない時は、今まで通り数字で入れる */
  var HDM1080 = {items: null, asked: false}, HDM_URL1080 = (window.DATA1212 || "data/") + "catalog/kanamono/holddown.json", HDM_KEY1080 = "hdm1080";
  function hdmClean(d){ var a = (d && Array.isArray(d.items)) ? d.items : []; return a.filter(function(q){ return q && q.maker && q.name && isFinite(+q.face) && +q.face >= 5 && +q.face <= 150; }).map(function(q){ return {maker: String(q.maker).slice(0, 30), name: String(q.name).slice(0, 60), face: +q.face, embed: (isFinite(+q.embed) && +q.embed > 0) ? +q.embed : null, note: q.note ? String(q.note).slice(0, 120) : ""}; }); }
  function hdMakers(cb){ if (HDM1080.items === null){ try { HDM1080.items = hdmClean(JSON.parse(localStorage.getItem(HDM_KEY1080) || "null")); } catch(e){ HDM1080.items = []; } }
    if (!HDM1080.asked && typeof fetch === "function"){ HDM1080.asked = true;
      try { fetch(HDM_URL1080, {cache: "no-cache"}).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){ if (!d) return; var it = hdmClean(d), old = JSON.stringify(HDM1080.items); HDM1080.items = it; try { localStorage.setItem(HDM_KEY1080, JSON.stringify({items: it})); } catch(e){} if (JSON.stringify(it) !== old && typeof cb === "function") cb(); }).catch(function(){}); } catch(e){} }
    return HDM1080.items.filter(function(q){ return q.maker !== "タナカ"; }); }
  function hdNm(){ return (S.hdMk === "other" && S.hdMaker && S.hdProd) ? String(S.hdMaker) + " " + String(S.hdProd) : ""; }
  function hdOff(){ if (S.hdMk !== "other") return HD_TANAKA914; var v = +S.hdOff; return (v >= 30 && v <= 300) ? Math.round(v) : 0; }
  function tori(){
    var Q = kiso(); if (!Q || !Q.ok || !Q.bb) return null; var bb = Q.bb, P = (S.modul === "1000") ? 1000 : 910;
    var ax = function(o, len){ var a = [o]; for (var d = P; d < len - 1; d += P) a.push(o + d); if (len > 1 && a[a.length - 1] < o + len - 1) a.push(o + len); return a; }, xs = ax(bb.x0, bb.w), ys = ax(bb.y0, bb.h);
    var IRO = (typeof IROHA345 === "string" && IROHA345) || "いろはにほへとちりぬるをわかよたれそつねならむうのおくやまけふこえてあさきゆめみしひもせす";
    var lab = function(isX, k){ return isX ? (IRO.charAt(k) || ("X" + (k + 1))) : String(k + 1); };
    var nm = function(isX, v){ var a = isX ? xs : ys, j = 0; for (var k = 0; k < a.length; k++){ if (Math.abs(a[k] - v) <= 2) return lab(isX, k); if (a[k] < v) j = k; } return lab(isX, j) + "+" + Math.round(v - a[j]); };
    var near = function(isX, v){ var a = isX ? xs : ys, b = a[0]; a.forEach(function(g){ if (Math.abs(g - v) < Math.abs(b - v) - 0.5) b = g; }); return b; };
    var next = function(isX, v, dir){ var a = isX ? xs : ys, r = null; a.forEach(function(g){ if (dir > 0 ? g > v + 2 : g < v - 2){ if (r === null || Math.abs(g - v) < Math.abs(r - v)) r = g; } }); return r === null ? "" : nm(isX, r); };
    return {xs: xs, ys: ys, nm: nm, near: near, next: next, fmt: function(v){ return String(Math.round(v)).replace(/(\d)(?=(\d{3})+$)/g, "$1,"); }};
  }
  /* アンカー1本ずつ：いちばん近い通り芯からの寄り（off）。200 なら決まり通り（図面に数字を書かない） */
  function ancOff(a, T){ var isX = a.ax === "x", t = isX ? a.x : a.y, g = T.near(isX, t); return {g: g, off: Math.round(t - g), std: Math.abs(Math.abs(t - g) - 200) <= 1}; }
  /* ホールダウン（1階の柱脚）：柱の位置・金物の名前・柱芯からの寄り（S.hdOff が入っている時だけ）。
     CAD-914（Fable）：柱のどちら側に付けるかを決める（翔伍 12/05）。
       ・筋交いの下の端（柱脚）が来る側には付けない（金物と、筋交い・筋かいプレートが当たる）。
       ・床の近くまである開口（玄関・勝手口・掃き出し・ドア）の側には付けない（金物が開口に出る。玄関は土台も切れる）。
       ・筋交いの下が両側とも来る柱は、壁の線の上でずらしても当たるので、部屋側（筋交いの入っていない面の側）へ寄せる。
       ・どの側も開口で付けられない柱は、決めずにオレンジで知らせる。
     柱芯から何ミリかは、使う金物で決まる（アプリは決めない）。
     返す物（柱と同じ並び）：{ux, uy＝柱から付ける側へ, nm＝「は」通り側, in＝部屋側へ寄せる時 {ux, uy, nm}, why, warn, cand＝調べた側} */
  /* 1階の建具：だいたいの真ん中と、下端の高さ。low＝床の近くまである（下端 700 未満）、ent＝出入口（玄関・勝手口）、gk＝玄関 */
  function sash1f915(){
    return withSnap(pure(1), function(){ var a = []; (S.sashes || []).forEach(function(o){ try { if (!o || (o.st || "new") === "remove") return; var sg = hostSeg(o.host || {t: "e", i: o.wall}); if (!sg) return;
        var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, ux = (sg[1][0] - sg[0][0]) / L, uy = (sg[1][1] - sg[0][1]) / L, w = +o.w || 0, m = Math.max(0, Math.min(Math.max(0, L - w), +o.pos || 0)) + w / 2;
        var cat = String(o.cat || ""), door = /玄関|勝手口|室内ドア|クローゼット|開口|掃き出し/.test(cat) || /掃き出し/.test(String(o.name || "")), sill = (o.sill != null && isFinite(+o.sill)) ? +o.sill : (door ? 0 : Math.max(0, 2030 - (+o.h || 0)));
        a.push({x: sg[0][0] + ux * m, y: sg[0][1] + uy * m, low: sill < 700, ent: /玄関|勝手口/.test(cat), gk: /玄関/.test(cat)}); } catch(e){} }); return a; });
  }
  function hdSides914(cols){
    var out = cols.map(function(){ return null; });
    try {
      var Q = kiso(), T = tori(), WS = wallSegs406(1), KK = function(p){ return Math.round(p.x * 2) + "," + Math.round(p.y * 2); }, poly = Q.poly || [];
      var inP = function(x, y){ var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++){ var a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
      /* 1階の建具：だいたいの真ん中と、下端の高さ。low＝床の近くまである（下端 700 未満）、ent＝土台が切れる出入口 */
      var SA = sash1f915();
      /* 構造が見ている開口の範囲（壁ごと）に、建具の種類を合わせる。合う建具が無い開口は、床まである物として扱う */
      var OPS = []; (Q.w1 || []).forEach(function(w){ (w.ops || []).forEach(function(o){ var hz = w.ax === "x", hit = 0, low = 0, ent = 0;
          SA.forEach(function(s){ var c = hz ? s.y : s.x, t = hz ? s.x : s.y; if (Math.abs(c - w.c) > 120 || t < o[0] - 100 || t > o[1] + 100) return; hit = 1; if (s.low) low = 1; if (s.ent) ent = 1; });
          OPS.push({ax: w.ax, c: w.c, a: o[0], b: o[1], low: hit ? !!low : true, ent: !!ent}); }); });
      cols.forEach(function(c, i){
        var k = KK(c), cand = [];
        WS.segs.forEach(function(sg){ var me = sg.a === k ? sg.A : sg.b === k ? sg.B : null; if (!me) return; var ot = me === sg.A ? sg.B : sg.A, L = Math.hypot(ot.x - me.x, ot.y - me.y); if (!(L > 1)) return;
          var ux = (ot.x - me.x) / L, uy = (ot.y - me.y) / L, hz = Math.abs(ux) > Math.abs(uy), sgn = (hz ? ux : uy) > 0 ? 1 : -1;
          var kata = sg.kind === "kata" || sg.kind === "menzaiKata", head = kata ? (sg.head || sg.a) : null, foot = sg.kind === "tasuki" || (kata && head !== k);
          var t0 = hz ? c.x : c.y, lc = hz ? c.y : c.x, lo = sgn > 0 ? t0 : t0 - 300, hi = sgn > 0 ? t0 + 300 : t0, op = null;
          OPS.forEach(function(o){ if (o.ax === (hz ? "x" : "y") && Math.abs(o.c - lc) <= 2 && o.low && o.b > lo + 1 && o.a < hi - 1) op = o; });
          var dg1216 = Math.abs(ux) > 0.02 && Math.abs(uy) > 0.02; if (dg1216 && !op && !sg.solid) op = {ent: false};   /* CAD-1216：斜めの壁は、開口のある区間の側には付けない（開口の高さは見ていない＝安全側） */
          /* 筋交いの入る面（図面の三角と同じ決まり：外まわりは外側、間仕切りは A→B の左）。部屋側＝その反対 */
          var nx = -(sg.B.y - sg.A.y) / L, ny = (sg.B.x - sg.A.x) / L, mx = (sg.A.x + sg.B.x) / 2, my = (sg.A.y + sg.B.y) / 2;
          if (sg.ext && inP(mx + nx * 300, my + ny * 300)){ nx = -nx; ny = -ny; }
          cand.push({ux: ux, uy: uy, hz: hz, sgn: sgn, L: L, foot: !!foot, top: !!(kata && head === k), bear: sg.kind !== "none", kind: sg.kind, ext: !!sg.ext, solid: !!sg.solid, op: op ? (op.ent ? "ent" : "low") : null, inx: -nx, iny: -ny, dg: dg1216});
        });
        var nameOf = function(q){ if (q.dg) return "斜めの壁の側"; var nm = T ? T.next(q.hz, q.hz ? c.x : c.y, q.sgn) : ""; return nm ? "「" + nm + "」通り側" : (q.hz ? (q.sgn > 0 ? "図の右側" : "図の左側") : (q.sgn > 0 ? "図の下側" : "図の上側")); };
        var rank = function(q){ return (q.solid ? 8 : 0) + (q.bear ? 4 : 0) + (q.ext ? 2 : 0) + Math.min(1, q.L / 10000); }, byRank = function(a, b){ return rank(b) - rank(a); };
        var free = cand.filter(function(q){ return !q.foot && !q.op; }).sort(byRank), ft = cand.filter(function(q){ return q.foot && !q.op; }).sort(byRank), pick = null, inn = null, why = "", warn = null;
        if (free.length){ pick = free[0]; why = cand.some(function(q){ return q.foot; }) ? "筋交いの下の端が無い側" : cand.some(function(q){ return q.op; }) ? "開口の無い側" : ""; }
        else if (ft.length){ pick = ft[0]; why = cand.filter(function(q){ return q.foot; }).length > 1 ? "筋交いの下の端が両側に来る" : "反対の側は開口";
          var n2 = pick.ext ? "" : (T ? T.next(!pick.hz, pick.hz ? c.y : c.x, (pick.hz ? pick.iny : pick.inx) > 0 ? 1 : -1) : "");
          inn = {ux: pick.inx, uy: pick.iny, nm: pick.ext ? "部屋側" : (n2 ? "「" + n2 + "」通り側の面" : "筋交いと反対の面")}; }
        else warn = cand.length ? "どの側も開口で、付ける側を決められません" : "壁の線が取れず、付ける側を決められません";
        out[i] = pick ? {ux: pick.ux, uy: pick.uy, nm: nameOf(pick), in: inn, why: why, warn: null, cand: cand} : {ux: 0, uy: 0, nm: "", in: null, why: "", warn: warn, cand: cand};
      });
    } catch(e){ try { console.warn("hdSides914", e); } catch(e2){} }
    return out;
  }
  function hdList(){
    var Q = kiso(); if (!Q || !Q.ok) return []; var cols = []; try { cols = nValue406().cols.filter(function(c){ return c.t1 >= 5; }); } catch(e){ cols = []; }
    var sd = hdSides914(cols);
    return cols.map(function(c, i){ var nm = "HD"; try { nm = String(NTYPES406[c.t1][2]).replace("ホールダウン", "HD").replace("kN", ""); } catch(e){}
      return {x: c.x, y: c.y, nm: nm, off: hdOff(), side: sd[i] || null}; });
  }
  /* 通りごとの表の中身（図面の紙 S-16 と試験で使う）。rows＝[{nm:"1", isX:false…, list:[追い出し寸法…]}] */
  function ancTable(){
    var Q = kiso(), T = tori(); if (!Q || !Q.ok || !T) return null; var L = {};
    Q.anchors.forEach(function(a){ var horiz = a.ax === "x", c = horiz ? a.y : a.x, k = a.ax + "|" + Math.round(c); (L[k] = L[k] || {horiz: horiz, c: c, list: []}).list.push(horiz ? a.x - T.xs[0] : a.y - T.ys[0]); });
    var rows = Object.keys(L).map(function(k){ var r = L[k]; r.list.sort(function(a, b){ return a - b; }); r.nm = T.nm(!r.horiz, r.c); return r; }).sort(function(a, b){ return (a.horiz === b.horiz) ? a.c - b.c : (a.horiz ? -1 : 1); });
    var hd = hdList().map(function(h){ var sd = h.side, wn = (sd && sd.warn) || null, s1 = (sd && !wn) ? "柱の" + sd.nm + (sd.in ? "・" + sd.in.nm + "へ寄せる" : "") : "柱の（　　　　）側";   /* CAD-914：付ける側は自動 */
      return {pos: T.nm(true, h.x) + "-" + T.nm(false, h.y), nm: h.nm, off: h.off, side: sd || null, warn: wn, txt: wn ? "⚠ " + wn + "（設計者・現場で確認）" : s1 + "　・　柱芯から（　" + (h.off ? " " + h.off + " " : "　　　") + "　）mm" + ((sd && sd.in) ? "　※" + sd.why : "")}; });
    return {rows: rows, hd: hd, n: Q.anchors.length, T: T};
  }
  function ancNotes(){ return ["アンカーボルトM12は、通り芯から200の位置（柱・間柱をよける）。半端な位置の柱のそばと、人通口をよけた所は、表に＊。埋込み250以上。",
    "表の寸法は、数字の通り（横の線）は「い」通りから、いろはの通り（縦の線）は「1」通りからの寸法（通り芯＝柱の芯）。単位はmm。",
    "ホールダウンのアンカーM16：標準はタナカの金物（ビスどめホールダウンU）で、柱芯から" + HD_TANAKA914 + "。ほかのメーカーの時は、構造の設定で寸法を入れる。付ける側は、筋交いの下の端と、玄関など床までの開口の側をよけて決める。両側とも当たる柱は部屋側へ寄せる。",
    "土台の継手の位置はプレカット図で決まる。継手がアンカーに当たる時は、継手の方を動かす（上木の端から150内外に1本要る）。",
    "アンカーは、耐力壁の両端の柱の近く・土台の端・そのほか2.7m以内。構造計算・設計者の確認で変わることがある。"]; }
  /* 紙 S-16：アンカーボルト位置表。h＝{ln, tx, table}（図面集の道具）。
     CAD-913（Opus 12/04「細長い帯になって、字がとても小さく見える」）：紙（A3 横）の図の枠 386×228mm いっぱいの幅に作る。1px＝紙の1mm。
     行の高さは、表が枠に収まる中でいちばん大きく（11〜6.5mm）。字もそれに合わせる（3.6〜2.2mm）。位置の欄は、通りごとに折り返す。ホールダウンの表も同じ紙。 */
  function ancSheet(h){
    var A = ancTable(); if (!A) return null; var T = A.T, W = 386, X0 = 3, CW = [46, 304, 30], HW = [72, 46, 262], g = "", rh, Lq, y, i;
    var lay = function(r0){   /* その行の高さで組んでみる：字の大きさ・1行に入る数・行の並び・全体の高さ */
      var f = Math.max(7.4, Math.min(12, r0 * 1.15)), mx = 1, R = [];
      A.rows.forEach(function(r){ r.list.forEach(function(v){ mx = Math.max(mx, T.fmt(v).length + 1); }); });
      var per = Math.max(4, Math.floor((CW[1] - 8) / ((mx * .64 + 1.3) * f * .3)));
      A.rows.forEach(function(r){ var isX = r.horiz, vs = r.list.map(function(v){ var abs = v + (isX ? T.xs[0] : T.ys[0]), off = Math.abs(abs - T.near(isX, abs)); return T.fmt(v) + (Math.abs(off - 200) <= 1 ? "" : "＊"); });
        for (var k = 0; k < vs.length; k += per) R.push({nm: k ? "" : "「" + r.nm + "」通り", vs: vs.slice(k, k + per), n: k ? "" : String(vs.length), top: !k}); });
      return {f: f, per: per, R: R, H: 24 + (R.length + 1) * r0 + (A.hd.length ? 15 + (A.hd.length + 1) * r0 : 0) + 4};
    };
    for (rh = 11; rh > 6.5; rh -= .5){ if (lay(rh).H <= 228) break; }
    Lq = lay(rh); var f = Lq.f, fh = Math.min(f, 10.5), base = function(top){ return top + rh / 2 + f * .3 * .36; }, wT = CW[0] + CW[1] + CW[2];
    g += h.tx(X0, 8.5, "アンカーボルト M12 の位置（通りごと・" + A.n + "本）", 13, "start", ";font-weight:700");
    g += h.tx(X0, 16, "数字の通り（横の線）は「い」通りから、いろはの通り（縦の線）は「1」通りからの寸法（mm）。通り芯から200が決まり。＊＝200でない物（半端な位置の柱のそば・人通口をよけた所）", 8, "start", ";fill:#333");
    y = 20;
    var mxN = 1; Lq.R.forEach(function(r){ mxN = Math.max(mxN, r.vs.length); });
    var y0 = y, n = Lq.R.length + 1, pit = Math.min(34, (CW[1] - 8) / Math.min(Lq.per, mxN));   /* 数が少ない時は、間をあけて読みやすく（あけすぎない） */
    g += '<rect x="' + X0 + '" y="' + y0 + '" width="' + wT + '" height="' + (rh * n).toFixed(1) + '" fill="#fff" stroke="#111" stroke-width="0.5"/>';
    g += h.ln(X0 + CW[0], y0, X0 + CW[0], y0 + rh * n, 0.25) + h.ln(X0 + CW[0] + CW[1], y0, X0 + CW[0] + CW[1], y0 + rh * n, 0.25);
    g += h.tx(X0 + CW[0] / 2, base(y0), "通り", fh, "middle", ";font-weight:700") + h.tx(X0 + CW[0] + CW[1] / 2, base(y0), "位置（mm）", fh, "middle", ";font-weight:700") + h.tx(X0 + CW[0] + CW[1] + CW[2] / 2, base(y0), "本数", fh, "middle", ";font-weight:700");
    Lq.R.forEach(function(r, k){ var yy = y0 + rh * (k + 1);
      if (r.top) g += h.ln(X0, yy, X0 + wT, yy, k ? 0.2 : 0.45); else g += h.ln(X0 + CW[0], yy, X0 + CW[0] + CW[1], yy, 0.1, "1 1.2");   /* 折り返しの行は、位置の欄だけ点線 */
      if (r.nm) g += h.tx(X0 + CW[0] / 2, base(yy), r.nm, f, "middle", ";font-weight:700");
      r.vs.forEach(function(v, j){ g += h.tx(X0 + CW[0] + 4 + pit * (j + .5), base(yy), v, f, "middle"); });
      if (r.n) g += h.tx(X0 + CW[0] + CW[1] + CW[2] / 2, base(yy), r.n, f, "middle"); });
    y = y0 + rh * n;
    if (A.hd.length){
      y += 11; g += h.tx(X0, y, "ホールダウン（1階の柱脚・" + A.hd.length + "か所）と、そのアンカーボルト M16 の位置（柱芯からの寸法は、金物を決めてから書き入れる）", 11, "start", ";font-weight:700"); y += 4;
      var hn = A.hd.length + 1, hT = HW[0] + HW[1] + HW[2], hy = y;
      g += '<rect x="' + X0 + '" y="' + hy + '" width="' + hT + '" height="' + (rh * hn).toFixed(1) + '" fill="#fff" stroke="#111" stroke-width="0.5"/>';
      g += h.ln(X0 + HW[0], hy, X0 + HW[0], hy + rh * hn, 0.25) + h.ln(X0 + HW[0] + HW[1], hy, X0 + HW[0] + HW[1], hy + rh * hn, 0.25);
      g += h.tx(X0 + HW[0] / 2, base(hy), "柱の位置（通り）", fh, "middle", ";font-weight:700") + h.tx(X0 + HW[0] + HW[1] / 2, base(hy), "金物", fh, "middle", ";font-weight:700") + h.tx(X0 + HW[0] + HW[1] + HW[2] / 2, base(hy), "付ける側　・　柱芯からの寸法（採用する金物の指定の寸法）", fh, "middle", ";font-weight:700");
      A.hd.forEach(function(o, k){ var yy = hy + rh * (k + 1); g += h.ln(X0, yy, X0 + hT, yy, k ? 0.2 : 0.45);
        g += h.tx(X0 + HW[0] / 2, base(yy), o.pos, f, "middle") + h.tx(X0 + HW[0] + HW[1] / 2, base(yy), o.nm, f, "middle") + h.tx(X0 + HW[0] + HW[1] + 6, base(yy), o.txt, f, "start", o.warn ? ";fill:#ea580c;font-weight:700" : ""); });
      y = hy + rh * hn;
    }
    return {g: g, W: W, H: Math.round(y + 4), info: {title: "アンカーボルト位置表", fit: true}, rh: rh, f: f, per: Lq.per, lines: Lq.R.length};
  }
  function kisoLegend(){
    if (hkOn()){ var hl906 = null; try { hl906 = haikinLegend(); } catch(e){ hl906 = null; } if (hl906) return hl906; }
    var Q = kiso(); if (!Q || !Q.ok) return null; var rows = [{sw: "band", nm: "立ち上がり", sz: "幅150"}];
    if (Q.rises.length) rows.push({sw: "band", nm: "内部の立ち上がり", sz: "幅150・" + Q.riseM.toFixed(1) + "m"});
    if (Q.jin.length) rows.push({sw: "dash", nm: "人通口（点線）", sz: "幅600・" + Q.jin.length + "か所"});
    try { var kj905 = kisoJin(); if (kj905 && kj905.nB) rows.push({sw: "dash", nm: "人通口（梁）", sz: "地中梁で補強・" + kj905.nB + "か所"}); } catch(e){}
    if (Q.hatch && Q.jin.length) rows.push({sw: "hatch", nm: "床下点検口" + (Q.hatch.placed ? "" : "（想定）"), sz: Q.hatch.how === "床下点検口" ? "人通口の起点" : Q.hatch.how + "（起点）"});
    rows.push({sw: "dot", nm: "アンカーボルト", sz: "M12・" + (Q.anchors.length + (Q.anchorsD || []).length) + "本・数字＝通り芯から（無しは200）"});
    if ((Q.anchorsD || []).length) rows.push({sw: "dot", nm: "斜めの壁のアンカー", sz: Q.anchorsD.length + "本・数字＝角から、壁に沿って測る"});   /* CAD-1211 */
    rows.push({sw: "sqO", nm: "柱（1階）", sz: "105×105"});   /* CAD-1075 */
    try { if (Q.dodai.some(function(d){ return (d.js || []).length; })) rows.push({sw: "tsugi", nm: "土台の継ぎ目", sz: "アンカーは上木の端"}); } catch(e){}
    try { var hd907 = hdList(); if (hd907.length) rows.push({sw: "hd", nm: "ホールダウン", sz: "M16・" + hd907.length + "か所・" + (hd907[0].off ? "▲側に柱芯から" + hd907[0].off + (S.hdMk === "other" ? (hdNm() ? "（" + S.hdMaker + "）" : "") : "（タナカ）") : "▲が付ける側・寄りは金物の指定")}); } catch(e){}
    rows.push({sw: "", nm: Q.nuno ? "床下" : "底盤", sz: Q.nuno ? "防湿コンクリート" : "t" + Q.slab.t + " " + Q.slab.bar + "@" + Q.slab.pitch}); rows.wide906 = true; return rows;
  }
  function yukaLegend(){
    var Q = kiso(); if (!Q || !Q.ok) return null; var rows = [{sw: "bandG", nm: "土台（基礎の上）", sz: "105×105"}];
    if (Q.wood){ var nU1225 = Q.obiki.filter(function(q){ return q.uke; }).length; rows.push({sw: "band", nm: "大引 @910", sz: "105×105・" + (Q.obiki.length - nU1225) + "本"});
      if (nU1225) rows.push({sw: "band", nm: "大引（柱の下の受け）", sz: "105×105・" + nU1225 + "本"});   /* CAD-1225 */
      if (Q.goushou){ if (Q.ko.length) rows.push({sw: "line", nm: "小つなぎ @910", sz: "105×105"}); } else rows.push({sw: "line", nm: "根太", sz: "45×" + (jsB840()) + " @" + (S.joistP === 455 ? 455 : 303)});
      rows.push({sw: "cir", nm: "鋼製束", sz: Q.tsuka.length + "本"}); }
    rows.push({sw: "sq", nm: (Q.lightCols && Q.lightCols.length) ? "柱（土台の上）" : "柱", sz: "105×105"});
    if (Q.lightCols && Q.lightCols.length){ var nD1218 = Q.lightCols.filter(function(p){ return p.dgp; }).length;   /* CAD-1218：斜めの間仕切りの柱は、床（剛床の合板）の上 */
      rows.push({sw: "sqH", nm: nD1218 === Q.lightCols.length ? "柱（床の上）" : nD1218 ? "柱（大引・床の上）" : "柱（大引の上）", sz: Q.lightCols.length + "本・間仕切り用"}); }
    try { if (intGirderH().prop.length) rows.push({sw: "sqO", nm: "柱か壁（提案）", sz: "105×105"}); } catch(e){}
    return rows;
  }
  /* 基礎伏図の注記。紙の注記の欄は 7 行・1行 64 字まで（はじめの2行は図面集が入れる）＝ここは 5 行まで。CAD-1075：字が欄からはみ出さない長さに書き直した */
  function kisoNotes(){ var Q = kiso(); if (!Q || !Q.ok) return [];
    var sup = Q.rises.some(function(r){ return r.why.indexOf("屋根の梁") >= 0; }), n = [];
    n.push("内部の立ち上がりは、耐力壁の下・" + (sup ? "屋根の梁を受ける通り" : "重さを受ける柱の下（令42条）") + "・浴室と土間のふち。1ますは短い辺3.64m・20㎡まで。");
    n.push("●アンカーM12：耐力壁の両端の柱の近く・土台の端・継ぎ目の上木の端・2.7m以内。数字は通り芯から（無しは200）。");
    n.push("アンカーは、柱（□）・間柱・土台の取り合い・継ぎ目・人通口をよけた位置。" + (Q.nuno ? "" : "底盤 " + Q.slab.txt + "（べた基礎配筋表）。"));
    try { var h1075 = hdList(); if (h1075.length) n.push(S.hdMk === "other" ? (hdNm() && hdOff() ? "◉ホールダウン（" + hdNm() + "）：▲が付ける側。M16は柱芯から" + hdOff() + (+S.hdFace > 0 ? "（柱の面から" + (+S.hdFace) + "。メーカーの製品図の寸法）" : "") + "。" : "◉ホールダウン：▲が付ける側。「芯から」の数字は、柱芯からアンカーM16までの寸法（金物のカタログの寸法）。") : "◉ホールダウン（タナカ ビスどめホールダウンU）：▲が付ける側。M16は柱芯から" + HD_TANAKA914 + "（柱の面から" + HD_FACE1075 + "・前後5mmまで）。"); } catch(e){}
    if (Q.jin.length){ var nB = 0; try { var kj = kisoJin(); nB = (kj && kj.nB) || 0; } catch(e){ nB = 0; }
      n.push("点線は人通口（幅600・D13で補強）。数字は通り芯から端まで。" + (nB ? "「人通口（梁）」は地中梁で補強（基礎断面詳細図のC）。" : "床下点検口から全部の床下へ行ける向き。土間には開けない。")); }
    return n; }
  /* 図面：1階床伏図 */
  function fsYuka(fr, b, H){
    var Q = kiso(); if (!Q || !Q.ok) return null; var F = framePos(), g = "", pt = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; };
    try { g += H.partRef(fr, F); } catch(e){}
    var gray = function(t){ return t.replace(/fill="#fff"/g, 'fill="#dcdcdc"'); };   /* 土台（基礎の上）はうすい灰色。大引（白）と見分ける */
    g += gray(H.outline(fr, true, 105, "fsDodai")); Q.rises.forEach(function(r){ g += gray(H.band(fr, pt(r.ax, r.c, r.a), pt(r.ax, r.c, r.b), 105, "fsDodai")); });
    if (window.TSUGI987) Q.dodai.forEach(function(d){ (d.js || []).forEach(function(t){ g += TSUGI987.mark(fr, pt(d.ax, d.c, t), d.ax === "x" ? [1, 0] : [0, 1], 105); }); });   /* CAD-987：土台の継ぎ目（柱の真下を避ける・見積・立体と同じ） */
    if (window.TSUGI987) (Q.dodaiD || []).forEach(function(d){ (d.js || []).forEach(function(t){ g += TSUGI987.mark(fr, [d.A[0] + d.ux * t, d.A[1] + d.uy * t], [d.ux, d.uy], 105); }); });   /* CAD-1211：斜めの辺の土台 */
    try { g += H.outlineLbl393(fr, true, "105×105"); } catch(e){}
    Q.neda.forEach(function(q){ g += H.line(fr, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), "fsNeda", "#111", Math.max(1, 45 * fr.s)); });
    Q.ko.forEach(function(q){ g += H.line(fr, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), "fsKotsunagi", "#111", 0.8); });   /* 小つなぎは1本線（大引＝2本線の向きが分かるように） */
    Q.obiki.forEach(function(q){ g += "<g class=\"fsObiki\">" + H.band(fr, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), 105, "fsObikiSeg") + "</g>"; });
    Q.tsuka.forEach(function(t){ g += H.bunMk(fr, t.x, t.y); });
    try { g += H.postsDraw(fr, F); g += H.intPostsDraw(fr); } catch(e){}
    (Q.lightCols || []).forEach(function(p){ var c = fr.P([p.x, p.y]), h = Math.max(2.4, 105 * fr.s / 2); g += "<rect class=\"fsPostLight\" x=\"" + H.r2(c[0] - h) + "\" y=\"" + H.r2(c[1] - h) + "\" width=\"" + H.r2(h * 2) + "\" height=\"" + H.r2(h * 2) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/><line class=\"fsPostLight\" x1=\"" + H.r2(c[0] - h) + "\" y1=\"" + H.r2(c[1] + h) + "\" x2=\"" + H.r2(c[0] + h) + "\" y2=\"" + H.r2(c[1] - h) + "\" stroke=\"#111\" stroke-width=\"0.6\"/>"; });   /* CAD-897：☒の上に「斜め1本の四角」を重ねる（重さを受けない柱） */
    var tx = function(x, y, t, dy, fs){ var c = fr.P([x, y]); return "<text class=\"fsNote775\" x=\"" + H.r2(c[0]) + "\" y=\"" + H.r2(c[1] + dy) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:" + fs + "px;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2px\">" + t + "</text>"; };
    Q.cells.forEach(function(c){ if (c.kind !== "floor") g += tx((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, c.kind === "ub" ? "浴室" : "土間", -4.5, 7.5) + tx((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, "床組なし", 4.5, 6); });
    return {g: g, legend: "1階床伏図：土台は外まわりと内部の基礎の上。大引は、基礎で囲まれた1ますごとに土台から土台まで（4m以内・継がない向き）910間隔で、浴室と土間には入れていません。" + (Q.goushou ? "小つなぎ・鋼製束" : "根太・鋼製束") + "・柱は見積と同じ本数です。" + ((Q.lightCols && Q.lightCols.length) ? "梁や屋根・2階を受ける柱（☒）は、すべて土台（基礎の上）に立てています。□は重さを受けない間仕切りの柱で、大引の上です（梁はこの柱なしで持つ大きさ）。" + (Q.obiki.some(function(q){ return q.uke; }) ? "大引と大引の間に立つ柱の下には、受けの大引を入れています。" : "") : "")};
  }
  watch(); install897();
  
  /* ---- CAD-901（Fable）：基礎の仕様。根拠＝平12建告1347号（基礎の種類・立ち上がり・根入れ・鉄筋の最小）、保険の設計施工基準（立ち上がり300以上・べた基礎配筋表）、フラット35（立ち上がり400以上） ---- */
  var JT901 = {10: "20未満", 20: "20〜30", 30: "30〜50", 50: "50〜70", 70: "70以上"};
  function kisoSpec(){
    var Q = null; try { Q = kiso(); } catch(e){ Q = null; }
    var nuno = S.kisoType === "nuno", two = (S.floors || 1) >= 2, jt = +S.jitai || 0, H = +S.kiso || 400;
    var sp = {ok: !!(Q && Q.ok), nuno: nuno, two: two, jitai: jt, jitaiTxt: jt ? JT901[jt] + "kN/㎡" : "", H: H, riseW: 150, neire: nuno ? 390 : 270, slab: (Q && Q.ok && Q.slab) || null, warn: []};
    /* 布基礎の底盤の幅（告示の表・木造）：地耐力30〜50＝平家300・2階450／50〜70＝240・360／70以上＝180・240。図面は450で描く（表より狭くしない） */
    sp.footMin = jt >= 70 ? (two ? 240 : 180) : jt >= 50 ? (two ? 360 : 240) : (two ? 450 : 300); sp.footW = Math.max(450, sp.footMin);
    if (!jt) sp.warn.push({lv: 1, t: "地盤調査の結果（地盤の強さ）がまだ入っていません：ベタ基礎は 20kN/㎡以上、布基礎は 30kN/㎡以上の地盤でないと使えません（告示1347号）。分かったら［仕様］の「細かい設定」→「地盤の強さ」で入れてください"});
    else if (jt < 20) sp.warn.push({lv: 2, t: "地盤の強さが 20kN/㎡ 未満です：ベタ基礎・布基礎のままでは建てられません。杭か地盤改良が要ります（告示1347号）。見積に地盤改良を入れてください"});
    else if (jt < 30 && nuno) sp.warn.push({lv: 2, t: "地盤の強さが 20〜30kN/㎡ です：布基礎は使えません。ベタ基礎か杭にしてください（告示1347号）"});
    if (H < 300) sp.warn.push({lv: 2, t: "基礎の立ち上がりが地面から " + H + "mm です：300mm 以上が決まりです（告示1347号・保険の設計施工基準）"});
    else if (H < 400) sp.warn.push({lv: 1, t: "基礎の立ち上がりが地面から " + H + "mm です：フラット35・長期優良住宅では 400mm 以上が要ります"});
    return sp;
  }

  /* ---- CAD-905（Fable）：人通口の補強。立ち上がりは梁の役目をしているので、人通口で切る所は補強が要る（告示1347号：開口のまわりに補強筋）。
     B＝地中梁（耐力壁・重さを受ける柱・2階の壁・屋根を受ける通りを切る所。下を掘り下げて梁を続ける）／A＝補強筋だけ（ますを割るだけの通り・浴室や土間のふち）。布基礎は底盤が下で続いているので A。
     どちらにするかの線引きは Fable の判断（設計者が決める所）。list は Q.jin と同じ順 ---- */
  function kisoJin(){
    var Q = kiso(); if (!Q || !Q.ok) return null; var nuno = !!Q.nuno, out = {list: [], nA: 0, nB: 0};
    Q.jin.forEach(function(j){ var r = null; Q.rises.forEach(function(q){ if (!r && q.ax === j.ax && Math.abs(q.c - j.c) <= 2 && j.t >= q.a - 2 && j.t <= q.b + 2) r = q; });
      var why = (r && r.why) || [], ty = (!nuno && why.some(function(w){ return /耐力壁|柱|2階|屋根/.test(w); })) ? "B" : "A";
      out.list.push({ax: j.ax, c: j.c, t: j.t, w: j.w, type: ty, why: why.slice()}); if (ty === "B") out.nB++; else out.nA++; });
    return out;
  }
  /* 見積：底盤の鉄筋・厚みが「標準（t150・D13@200 シングル）」より多い分の数量。area＝底盤の面積（㎡）。D13＝0.995kg/m、縦横に入る */
  function kisoQty(area){
    var Q = kiso(); if (!Q || !Q.ok || Q.nuno || !Q.slab || !(area > 0)) return null;
    var s = Q.slab, per = function(pit, lay){ return 2 * (1000 / pit) * 0.995 * (lay === "ダブル" ? 2 : 1); }, kg = per(s.pitch, s.layer), base = per(200, "シングル");
    var dKg = Math.max(0, Math.round((kg - base) * area)), dM3 = Math.max(0, Math.round((s.t - 150) / 1000 * area * 10) / 10);
    if (!dKg && !dM3) return null;
    return {dKg: dKg, dM3: dM3, kg: Math.round(kg * 10) / 10, base: Math.round(base * 10) / 10, slab: s.txt, row: s.row};
  }
  function kisoDanNotes(){
    var sp = kisoSpec(), n = [];
    if (sp.nuno) n.push("布基礎。底盤の幅 " + sp.footW + "（告示1347号の表：地耐力" + (sp.jitai >= 30 ? sp.jitaiTxt : "30〜50kN/㎡") + "・" + (sp.two ? "2階建て" : "平家") + "は " + sp.footMin + " 以上）。根入れ240以上・底盤の厚さ150以上。");
    else n.push("底盤の配筋は、保険の設計施工基準の「べた基礎配筋表」により決定（" + (sp.slab ? sp.slab.row : "一般地") + "）。");
    n.push("立ち上がり・根入れ・鉄筋の最小は、平12建告1347号による。立ち上がりの高さは地上300以上（フラット35は400以上）。");
    n.push("立ち上がりの縦筋は、フック付きの鉄筋で主筋に緊結する（フック付きと同等の性能が認められた組立鉄筋でもよい）。");
    n.push("コンクリート 設計基準強度21N/㎟以上・スランプ18・鉄筋SD295。かぶり厚さ：立ち上がり40以上・底盤60以上。継手・定着は40d以上。");
    n.push(sp.jitai ? "地盤：地耐力 " + sp.jitaiTxt + "（地盤調査の結果）。" + (sp.jitai < 20 ? "杭か地盤改良が要る。" : sp.jitai < 30 ? "べた基礎は可・布基礎は不可。" : "べた基礎・布基礎とも可。") : "地盤調査がまだ。べた基礎は地耐力20kN/㎡以上、布基礎は30kN/㎡以上を確かめてから着工する。");
    n.push("一般地の表による（多雪区域・表の範囲外は構造計算）。人通口の補強（補強筋・地中梁）は標準の例で、大きさと鉄筋は設計者が決める。");
    return n;
  }
  /* 基礎断面詳細図（S-11）：外まわり・内部の立ち上がり・人通口の補強・仕様表。h＝{ln, tx, table}（図面集の線・字・表の道具）。1/10 で描く */
  function kisoDan(h){
    var sp = kisoSpec(), sc = 0.32, g = "", ln = h.ln, tx = h.tx, H = sp.H, nuno = sp.nuno, slab = sp.slab || {t: 150, bar: "D13", pitch: 200, layer: "シングル", txt: "t150 D13 @200（シングル）", row: "一般地"};
    var sB = 30 - slab.t, sT = 30, bB = -sp.neire, fB = -390, fT = -240, fw = sp.footW, f2 = function(v){ return (+v).toFixed(1); };
    function mk(ox, oy){ return {X: function(x){ return ox + x * sc; }, Z: function(z){ return oy - z * sc; }}; }
    function box(o, x0, z0, x1, z1, fill, sw){ return '<rect x="' + f2(o.X(x0)) + '" y="' + f2(o.Z(z1)) + '" width="' + f2((x1 - x0) * sc) + '" height="' + f2((z1 - z0) * sc) + '" fill="' + (fill || "#fff") + '" stroke="#111" stroke-width="' + (sw || 1) + '"/>'; }
    function dot(o, x, z, r){ return '<circle cx="' + f2(o.X(x)) + '" cy="' + f2(o.Z(z)) + '" r="' + (r || 2.2) + '" fill="#111"/>'; }
    function seg(o, x0, z0, x1, z1, w, dash, col){ return ln(o.X(x0), o.Z(z0), o.X(x1), o.Z(z1), w, dash, col); }
    function lead(o, x, z, tx2, t){ var a = [o.X(x), o.Z(z)], b = [o.X(tx2), o.Z(z)]; return '<circle cx="' + f2(a[0]) + '" cy="' + f2(a[1]) + '" r="1.4" fill="#111"/>' + ln(a[0], a[1], b[0], b[1], 0.5) + tx(b[0] + (tx2 > x ? 3 : -3), b[1] + 2.5, t, 7, tx2 > x ? "start" : "end"); }
    function rt(x, y, t){ return '<text x="' + f2(x) + '" y="' + f2(y) + '" transform="rotate(-90 ' + f2(x) + ' ' + f2(y) + ')" text-anchor="middle" style="font-size:7px;fill:#111">' + t + '</text>'; }
    function vdim(o, z0, z1, x, t){ var X = o.X(x), a = o.Z(z0), b = o.Z(z1); return ln(X, a, X, b, 0.5) + ln(X - 3, a + 3, X + 3, a - 3, 0.6) + ln(X - 3, b + 3, X + 3, b - 3, 0.6) + rt(X - 4, (a + b) / 2, t); }
    function hdim(o, x0, x1, z, t){ var Y = o.Z(z), a = o.X(x0), b = o.X(x1); return ln(a, Y, b, Y, 0.5) + ln(a - 3, Y + 3, a + 3, Y - 3, 0.6) + ln(b - 3, Y + 3, b + 3, Y - 3, 0.6) + tx((a + b) / 2, Y - 3, t, 7, "middle"); }
    function ttl(x, y, t, sub){ return tx(x, y, t, 9.5, "start", ";font-weight:700") + (sub ? tx(x, y + 10, sub, 6.5, "start", ";fill:#444") : ""); }
    var HC = "url(#hc901)", GR = "url(#gr901)";
    g += '<defs><pattern id="hc901" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#999" stroke-width="0.6"/></pattern><pattern id="gr901" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="#999"/><circle cx="5" cy="5" r="0.6" fill="#bbb"/></pattern></defs>';
    function sill(o, x0){ return seg(o, x0 + 75, H + 100, x0 + 75, H - 250, 1.4) + box(o, x0 - 10, H + 20, x0 + 160, H + 125, "#f4ead9", 0.8) + box(o, x0, H, x0 + 150, H + 20, "#bbb", 0.5); }
    function slabBars(o, x0, x1){ var s = seg(o, x0, sB + 62, x1, sB + 62, 0.8, "4 2"); for (var x = x0 + 40; x < x1 - 10; x += slab.pitch) s += dot(o, x, sB + 74, 1.6); if (slab.layer === "ダブル"){ s += seg(o, x0, sT - 50, x1, sT - 50, 0.8, "4 2"); for (var x2 = x0 + 40; x2 < x1 - 10; x2 += slab.pitch) s += dot(o, x2, sT - 62, 1.6); } return s; }
    /* ---- A：外まわりの立ち上がり ---- */
    var A = mk(215, 205);
    g += ttl(12, 16, "A　外まわりの立ち上がり", nuno ? "布基礎" : "ベタ基礎");
    if (!nuno){
      g += box(A, -150, bB - 150, 300, bB - 50, GR, 0.4) + box(A, -100, bB - 50, 250, bB, "#ddd", 0.4) + box(A, 250, sB - 150, 900, sB - 50, GR, 0.4) + box(A, 150, sB - 50, 900, sB, "#ddd", 0.4);
      g += box(A, 0, bB, 150, sT, HC) + box(A, 150, sB, 900, sT, HC) + box(A, 0, sT, 150, H, HC) + seg(A, 150, sB - 2, 900, sB - 2, 1, "", "#06c");
      g += dot(A, 60, H - 50) + dot(A, 60, bB + 70) + seg(A, 46, H - 78, 46, H - 40, 0.8, "4 2") + seg(A, 46, H - 40, 75, H - 40, 0.8, "4 2") + seg(A, 75, H - 40, 75, bB + 60, 0.8, "4 2") + seg(A, 75, bB + 60, 110, bB + 60, 0.8, "4 2") + slabBars(A, 30, 890) + sill(A, 0);
      g += lead(A, 75, H + 70, -260, "土台 105×105・基礎パッキン t20") + lead(A, 60, H - 50, -260, "主筋 1-D13（上端）") + lead(A, 75, 170, -260, "縦筋 D10 @200（上端フック）") + lead(A, 60, bB + 70, -260, "主筋 1-D13（下端）")
        + lead(A, 75, H - 210, 420, "アンカーボルト M12（埋込み250以上）") + lead(A, 760, sB + 62, 1000, "底盤 " + slab.txt) + lead(A, 800, sB - 2, 1000, "防湿シート t0.15") + lead(A, 800, sB - 100, 1000, "捨てコン t50・砕石 t100");
      g += vdim(A, 0, H, -90, "GL+" + H) + vdim(A, bB, 0, -90, "根入れ" + sp.neire) + vdim(A, sB, sT, 950, String(slab.t)) + hdim(A, 0, 150, H + 190, "150");
      g += seg(A, -200, 0, 930, 0, 1.2) + tx(A.X(-205), A.Z(0) + 3, "GL", 7, "end") + tx(A.X(330), A.Z(bB - 110), "かぶり厚さ：立ち上がり40以上・底盤（下）60以上", 6.5, "start", ";fill:#444");
    } else {
      g += box(A, -250, fB - 150, fw - 50, fB - 50, GR, 0.4) + box(A, -200, fB - 50, fw - 100, fB, "#ddd", 0.4) + box(A, 75 - fw / 2, fB, 75 + fw / 2, fT, HC) + box(A, 0, fT, 150, H, HC) + box(A, 150, 0, 900, 60, "#e8e8e8", 0.6) + seg(A, 150, -2, 900, -2, 1, "", "#06c");
      g += dot(A, 60, H - 50) + dot(A, 60, fT + 40) + seg(A, 46, H - 78, 46, H - 40, 0.8, "4 2") + seg(A, 46, H - 40, 75, H - 40, 0.8, "4 2") + seg(A, 75, H - 40, 75, fB + 60, 0.8, "4 2") + seg(A, 75 - fw / 2 + 40, fB + 60, 75 + fw / 2 - 40, fB + 60, 0.8, "4 2") + dot(A, 75 - fw / 2 + 50, fB + 72, 1.6) + dot(A, 75 + fw / 2 - 50, fB + 72, 1.6) + sill(A, 0);
      g += lead(A, 75, H + 70, -260, "土台 105×105・基礎パッキン t20") + lead(A, 60, H - 50, -260, "主筋 1-D13（上端）") + lead(A, 75, 100, -260, "縦筋 D10 @300（上端フック）") + lead(A, 60, fT + 40, -260, "主筋 1-D13（下端）")
        + lead(A, 75, H - 210, 420, "アンカーボルト M12（埋込み250以上）") + lead(A, 200, fB + 60, 560, "底盤 幅" + fw + "・厚150 D10 @300") + lead(A, 800, 30, 1000, "防湿コンクリート t60・防湿シート") + lead(A, 250, fB - 100, 560, "捨てコン t50・砕石 t100");
      g += vdim(A, 0, H, -230, "GL+" + H) + vdim(A, fB, 0, -230, "根入れ390") + hdim(A, 0, 150, H + 190, "150");
      g += seg(A, -300, 0, 930, 0, 1.2) + tx(A.X(-305), A.Z(0) + 3, "GL", 7, "end");
    }
    /* ---- B：内部の立ち上がり ---- */
    var B = mk(880, 205);
    g += ttl(690, 16, "B　内部の立ち上がり", "耐力壁の下・重さを受ける柱の下・浴室と土間のふち");
    if (!nuno){
      g += box(B, -600, sB - 150, 600, sB - 50, GR, 0.4) + box(B, -600, sB - 50, 600, sB, "#ddd", 0.4) + box(B, -600, sB, 600, sT, HC) + box(B, 0, sT, 150, H, HC) + seg(B, -600, sB - 2, 600, sB - 2, 1, "", "#06c");
      g += dot(B, 60, H - 50) + dot(B, 60, sB + 50) + seg(B, 46, H - 78, 46, H - 40, 0.8, "4 2") + seg(B, 46, H - 40, 75, H - 40, 0.8, "4 2") + seg(B, 75, H - 40, 75, sB + 50, 0.8, "4 2") + seg(B, 75, sB + 50, 110, sB + 50, 0.8, "4 2") + slabBars(B, -590, 590) + sill(B, 0);
      g += lead(B, 60, H - 50, 420, "主筋 1-D13（上端）") + lead(B, 75, 200, 420, "縦筋 D10 @200（底盤に定着）") + lead(B, 60, sB + 50, 640, "主筋 1-D13（下端）");
      g += vdim(B, sT, H, -90, String(H - sT)) + hdim(B, 0, 150, H + 190, "150") + tx(B.X(-600), B.Z(sB - 190), "内部は、底盤の上に立ち上げる。人通口のほかは切らない", 6.5, "start", ";fill:#444");
    } else {
      g += box(B, -250, fB - 150, fw - 50, fB - 50, GR, 0.4) + box(B, -200, fB - 50, fw - 100, fB, "#ddd", 0.4) + box(B, 75 - fw / 2, fB, 75 + fw / 2, fT, HC) + box(B, 0, fT, 150, H, HC) + box(B, -600, 0, 0, 60, "#e8e8e8", 0.6) + box(B, 150, 0, 600, 60, "#e8e8e8", 0.6);
      g += dot(B, 60, H - 50) + dot(B, 60, fT + 40) + seg(B, 46, H - 78, 46, H - 40, 0.8, "4 2") + seg(B, 46, H - 40, 75, H - 40, 0.8, "4 2") + seg(B, 75, H - 40, 75, fB + 60, 0.8, "4 2") + seg(B, 75 - fw / 2 + 40, fB + 60, 75 + fw / 2 - 40, fB + 60, 0.8, "4 2") + sill(B, 0);
      g += lead(B, 60, H - 50, 420, "主筋 1-D13（上端）") + lead(B, 75, 150, 420, "縦筋 D10 @300") + lead(B, 60, fT + 40, 420, "主筋 1-D13（下端）") + lead(B, 200, fB + 60, 420, "底盤 幅" + fw + "・厚150 D10 @300") + seg(B, -600, 0, 620, 0, 1.2);
    }
    /* ---- C：人通口の補強（立ち上がりを横から見た図） ---- */
    var C = mk(200, 590), zb = nuno ? 0 : sT, zl = nuno ? -150 : sB;   /* 布基礎は、地面から下の立ち上がりを帯で描く（底盤は省く） */
    g += ttl(12, 392, "C　人通口の補強", nuno ? "立ち上がりを横から見た図・標準の納まりの例" : "立ち上がりを横から見た図・標準の納まりの例。点線の箱＝地中梁（重さを受ける通りを切る所）");
    g += box(C, -250, zl, 1200, zb, HC) + box(C, -250, zb, 300, H, HC) + box(C, 900, zb, 1200, H, HC) + box(C, -260, H + 20, 1210, H + 125, "#f4ead9", 0.8);
    g += seg(C, -100, zb - 50, 1200, zb - 50, 1.6, "5 2") + seg(C, -100, zb - 70, 1200, zb - 70, 1.6, "5 2") + seg(C, 260, zl + 40, 260, H - 40, 1.6, "5 2") + seg(C, 940, zl + 40, 940, H - 40, 1.6, "5 2");
    g += seg(C, 60, zb + 190, 420, zb - 100, 1.1, "3 2") + seg(C, 1140, zb + 190, 780, zb - 100, 1.1, "3 2") + seg(C, -250, H - 50, 300, H - 50, 0.8, "4 2") + seg(C, 900, H - 50, 1200, H - 50, 0.8, "4 2");
    g += hdim(C, 300, 900, zb + 150, "人通口 600") + lead(C, 600, H + 70, 1250, "土台（切らない）") + lead(C, 1100, zb - 60, 1250, "横筋 2-D13（両側400〜）") + lead(C, 940, zb + 220, 1250, "両わきの縦筋 D13") + lead(C, 1010, zb + 90, 1250, "斜めの補強筋 D10");
    if (!nuno){   /* 地中梁：人通口の下を掘り下げて、梁を続ける（幅300・底盤の下へ250・人通口＋両側600以上） */
      g += '<rect x="' + f2(C.X(-250)) + '" y="' + f2(C.Z(zl)) + '" width="' + f2(1450 * sc) + '" height="' + f2(250 * sc) + '" fill="url(#hc901)" fill-opacity="0.5" stroke="#111" stroke-width="1" stroke-dasharray="6 3"/>';
      g += seg(C, -250, zl - 190, 1200, zl - 190, 1.6, "5 2"); for (var xs = -200; xs <= 1150; xs += 150) g += seg(C, xs, zl - 215, xs, zb - 25, 0.6);
      g += lead(C, 1150, zl - 70, 1250, "地中梁 幅300・底盤の下へ250（人通口＋両側600以上）") + lead(C, 1100, zl - 190, 1250, "主筋 上下 各2-D13") + lead(C, 1000, zl - 130, 1250, "あばら筋 D10@150");
    }
    g += tx(C.X(-250), 722, "人通口は幅600。柱と耐力壁の下、アンカーボルトの所を避ける（告示：開口のまわりに径9以上の補強筋）。地中梁の大きさと鉄筋は標準の例", 6.5, "start", ";fill:#444");
    /* ---- 仕様表 ---- */
    var HDR1075 = null; try { var hdl1075 = hdList(); if (hdl1075.length) HDR1075 = S.hdMk === "other" ? ["ホールダウン", "M16・埋込み" + (hdNm() && +S.hdEmbed > 0 ? (+S.hdEmbed) + "以上" : "は金物の指定") + "・" + (hdl1075[0].off ? "柱芯から" + hdl1075[0].off : "位置は金物の指定"), hdNm() ? hdNm() + "（メーカーの製品図の寸法）" : "金物のカタログの寸法（位置・埋込み）"]
        : ["ホールダウン", "M16・埋込み360以上・" + (hdl1075[0].off ? "柱芯から" + hdl1075[0].off + "±5" : "位置は金物の指定"), "タナカ ビスどめホールダウンU（35kN用は埋込み375）"]; } catch(e){ HDR1075 = null; }
    var rows = [["部位", "寸法・鉄筋", "根拠"],
      ["立ち上がり", "幅150・地上" + H, "告示1347号：幅120以上・地上300以上"],
      ["　主筋・縦筋", "上下 各1-D13・縦筋 D10@" + (nuno ? 300 : 200), "告示1347号：主筋 径12以上・縦筋 径9以上@300以下"],
      nuno ? ["底盤（フーチング）", "幅" + fw + "・厚150・D10@300", "告示1347号の表：" + (sp.two ? "2階建て" : "平家") + "は幅" + sp.footMin + "以上"] : ["底盤", "t" + slab.t + "・" + slab.bar + "@" + slab.pitch + " " + slab.layer, "べた基礎配筋表（" + slab.row + "）"],
      ["根入れ", String(sp.neire), "告示1347号：" + (nuno ? "布基礎240以上" : "べた基礎120以上") + "・凍結深度より深く"],
      ["人通口", "幅600・横筋2-D13・縦筋D13・斜めD10", "告示1347号：開口のまわりに径9以上の補強筋"],
      ["アンカーボルト", "M12・埋込み250以上・2.7m以内", "フラット35の仕様書"],
      HDR1075,
      ["かぶり", "立ち上がり40・底盤60 以上", "施行令79条"],
      ["コンクリート", "設計基準強度21以上・スランプ18", "配筋表の前提は 設計基準強度18以上"],
      ["地盤", sp.jitai ? "地耐力 " + sp.jitaiTxt : "地盤調査がまだ", "告示1347号：べた20kN/㎡以上・布30kN/㎡以上"]];
    rows = rows.filter(function(r){ return !!r; });
    if (!nuno) rows.splice(6, 0, ["人通口（梁）", "地中梁 300×下がり250・上下2-D13", "あばら筋D10@150。重さを受ける通りを切る所（標準の例）"]);
    g += ttl(700, 392, "基礎の仕様と根拠") + h.table(rows, [80, 170, 226], 700, 400, 13.5);
    return {g: g, W: 1180, H: 728, info: {title: "基礎断面詳細図（" + (nuno ? "布基礎" : "ベタ基礎") + "）", scale: "", s: sc}};
  }
  window.KOZO = {ver: 10, kisoFrame: kisoFrame, hdSides: function(){ return hdList(); }, tori: tori, ancTable: ancTable, ancSheet: ancSheet, ancNotes: ancNotes, hdList: hdList, fsHaikin: fsHaikin, haikinLegend: haikinLegend, haikinNotes: haikinNotes, kisoJin: kisoJin, kisoSpec: kisoSpec, kisoQty: kisoQty, kisoDan: kisoDan, kisoDanNotes: kisoDanNotes, naname: naname, nanameNote: nanameNote, nanameTxt: nanameTxt, colCheck: colCheck, checksAll: checksAll, muki: muki, koya: koya, koyaRows: koyaRows, koyaUkeRows: koyaUkeRows, koyaSz: koyaSz, koyaLbl: koyaLbl, koyaLblOut: koyaLblOut, koyaNote: koyaNote, _koya1: koya1, kiso: kiso, hdMakers: hdMakers, hdNm: hdNm, floorLumber: floorLumber, fsKiso: fsKiso, fsYuka: fsYuka, kisoLegend: kisoLegend, yukaLegend: yukaLegend, kisoNotes: kisoNotes, build: build, extraFor: extraFor, lumber: lumber, checks: checks, fs2: fs2, legendRows: legendRows, notes: notes, pure: pure, watch: watch, _T: T, _build1: function(d, bm){ FORCE = d; BM = bm || null; TWC = null; try { return build1(); } finally { FORCE = null; BM = null; TWC = null; } }, _solveDir: function(d){ TWC = null; INB++; try { return solveDir(d); } finally { TWC = null; INB--; } }, _kiso1: kiso1, MATS: MATS, mat: mat, loads: loads, _raw: raw, _walls: walls, _wallAt: wallAt, _beamCalc: beamCalc, _needH: needH, _inPoly: inPoly, STD: STD, TOL: TOL};
})();

(function(){
  try { var prev = HB.__kozoChk480;
    HB.__kozoChk480 = function(){ var out = []; try { out = prev ? (prev() || []) : []; } catch(e){ out = []; }
      try { if (KOZO.checksAll) out = KOZO.checksAll(out); else { var K = KOZO.build(); if (K && K.ok){ out = out.filter(function(o){ return !/^2階の柱の下に/.test(o.t || ""); }); KOZO.checks().forEach(function(o){ out.push(o); }); } } } catch(e){}   /* CAD-897 */
      return out; };
  } catch(e){}
})();
