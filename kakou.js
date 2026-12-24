/* 加工図（手刻み）— 見積即答CAD の別ファイル。本体（index.html）とは分けて、アプリが開いてから後で読み込む（本体を重くしない）。
   一度読み込むと sw.js が端末にしまうので、電波の無い現場でも使える。
   CAD-1016（翔伍 12/08「手刻みで家を建てるための加工図を現代風に」「使う場所で使う加工は決まってる。それ別に選べるようにしとったらいい」「ファイル分けた方がよくない」）
   ・場所ごとの継手・仕口の初期の形（翔伍OK）。S.kk1016 に選び直した物だけ持つ
   ・図面集の K-01「刻みの一覧（手刻み）」：番付・部材・断面・長さ（芯々）・材の長さ・両端の継手・仕口
   ・図面集の K-01 の［継手・仕口を選ぶ］で場所ごとに選び直す
   ・今は 土台・胴差・2階床梁・桁・内部の桁・小屋梁・柱。大引・母屋・棟木の行は次の版（選ぶ所は先に置いておく） */
(function(){
  if (window.KAKOU) return;
  var J = [
    ["dodaiTsugi", "土台の継手", ["腰掛け鎌継ぎ", "腰掛け蟻継ぎ", "追掛け大栓継ぎ"]],
    ["dodaiSumi", "土台の角とT字", ["大入れ蟻掛け", "片蟻", "相欠き", "小根ほぞ差し割楔締め"]],
    ["obikiTsugi", "大引の継手", ["腰掛け蟻継ぎ", "腰掛け鎌継ぎ", "突き付け"]],
    ["obikiKake", "大引が土台に掛かる所", ["大入れ蟻掛け", "大入れ", "乗せ掛け"]],
    ["ketaTsugi", "桁・胴差の継手", ["追掛け大栓継ぎ", "腰掛け鎌継ぎ", "金輪継ぎ", "台持ち継ぎ"]],
    ["ketaSumi", "桁・胴差の角とT字", ["大入れ蟻掛け", "捻組", "兜蟻掛け"]],
    ["harikake", "床梁が胴差・桁に掛かる所", ["大入れ蟻掛け", "渡りあご", "大入れ"]],
    ["koyaNose", "小屋梁が桁に乗る所", ["渡りあご", "兜蟻掛け", "大入れ蟻掛け"]],
    ["moyaTsugi", "母屋・棟木の継手", ["腰掛け鎌継ぎ", "腰掛け蟻継ぎ", "追掛け大栓継ぎ"]],
    ["hashira", "柱の上と下", ["短ほぞ", "長ほぞ込み栓"]]
  ];
  var AB = { "腰掛け鎌継ぎ": "腰鎌", "腰掛け蟻継ぎ": "腰蟻", "追掛け大栓継ぎ": "追掛", "金輪継ぎ": "金輪", "台持ち継ぎ": "台持", "大入れ蟻掛け": "大入蟻", "片蟻": "片蟻", "相欠き": "相欠",
    "小根ほぞ差し割楔締め": "小根枘", "大入れ": "大入", "乗せ掛け": "乗掛", "捻組": "捻組", "兜蟻掛け": "兜蟻", "渡りあご": "渡腮", "突き付け": "突付", "短ほぞ": "短枘", "長ほぞ込み栓": "長枘込栓" };
  function setOf(){ var o = {}, s = (typeof S !== "undefined" && S && S.kk1016) || {}; J.forEach(function(j){ o[j[0]] = (j[2].indexOf(s[j[0]]) >= 0) ? s[j[0]] : j[2][0]; }); return o; }
  var P = function(){ return (typeof S !== "undefined" && S.modul === "1000") ? 1000 : 910; };
  var IRO = "いろはにほへとちりぬるをわかよたれそつねならむうのおくやまけふこえてあさきゆめみしひもせす";
  function grid(){ var b = bbox(), p = P(); return { x0: b.x0, y0: b.y0, p: p }; }
  function gk(G, v, iro){ var o = iro ? G.y0 : G.x0, k = Math.round((v - o) / G.p - 1e-6), off = Math.round(v - (o + k * G.p)); return { lb: iro ? (IRO.charAt(k) || ("Y" + (k + 1))) : String(k + 1), off: Math.abs(off) <= 2 ? 0 : off }; }
  function nm2(G, x, y){ var a = gk(G, y, true), b = gk(G, x, false), t = a.lb + b.lb, o = [];   /* 横の通り＝いろは（y）、縦の通り＝1・2・3（x）。半端は（ ）に通り芯からの寸法 */
    if (a.off) o.push((a.off > 0 ? "下" : "上") + Math.abs(a.off)); if (b.off) o.push((b.off > 0 ? "右" : "左") + Math.abs(b.off)); return o.length ? t + "(" + o.join("・") + ")" : t; }
  function nmV(G, v, iro){ var a = gk(G, v, iro); return a.lb; }
  function ban(G, ax, c, t){ return ax === "x" ? nm2(G, t, c) : nm2(G, c, t); }
  function stock(L, allow, big){ var n = L + allow; if (n <= 3000) return 3000; if (n <= 4000) return 4000; return big ? 6000 : Math.ceil(n / 1000) * 1000; }
  /* 1本の通り（a〜b）を、4mの材で継いでいく。継ぎ目は支え（柱・受け）の上。土台は柱の芯から350先（翔伍の決まり CAD-987 と同じ） */
  function cut(a, b, sup, dodai){
    var out = [], s = a, lim = 4000 - 150, guard = 0;
    sup = sup.filter(function(t){ return t > a + 1 && t < b - 1; }).sort(function(x, y){ return x - y; });
    while (b - s > 4000 && guard++ < 40){
      var c = null; sup.forEach(function(t){ var j = dodai ? t + 350 : t; if (j > s + 600 && j <= s + lim && j < b - 300) c = j; });
      var noSup = c === null; if (noSup) c = s + lim;
      out.push({ a: s, b: c, jb: true, noSup: noSup }); s = c;
    }
    out.push({ a: s, b: b, jb: false });
    out.forEach(function(p, i){ p.ja = i > 0; });
    return out;
  }
  function postsOn(PT, ax, c){ var r = []; (PT || []).forEach(function(p){ if (ax === "x" ? Math.abs(p.y - c) <= 2 : Math.abs(p.x - c) <= 2) r.push(ax === "x" ? p.x : p.y); }); return r; }
  function rows(){
    var G = grid(), J0 = setOf(), R = [], K = null, two = false, w1, w2, p1, p2, kk = null;
    try { K = KOZO.build(); two = !!(K && K.ok && K.two); } catch(e){}
    try { if (two){ w1 = K.w1; w2 = K.w2; p1 = K.p1; p2 = K.p2; } else { var r1 = KOZO._raw(1); w1 = KOZO._walls(r1, 1, []); p1 = r1.posts; } } catch(e){ w1 = w1 || []; }
    try { kk = KOZO.koya(); if (kk && !kk.ok) kk = null; } catch(e){}
    var add = function(nm, sec, ax, c, list, endJ, tsugi, big){
      list.forEach(function(p){ var L = p.b - p.a, allow = (p.ja ? 150 : 0) + (p.jb ? 150 : 0);
        R.push({ ban: ban(G, ax, c, p.a) + "〜" + ban(G, ax, c, p.b), nm: nm, sec: sec, L: Math.round(L), st: stock(L, allow, big), A: p.ja ? tsugi : endJ, B: p.jb ? tsugi : endJ, warn: p.noSup }); });
    };
    /* 土台：1階の壁の下ぜんぶ（腰壁・垂れ壁・開放以外） */
    (w1 || []).forEach(function(w){ if (w.low) return; add("土台", "105×105", w.ax, w.c, cut(w.a, w.b, postsOn(p1, w.ax, w.c), true), J0.dodaiSumi, J0.dodaiTsugi); });
    /* 2階建て：胴差・2階床梁（受けの上で継ぐ） */
    if (two) (K.lines || []).forEach(function(l){ (l.iv || []).forEach(function(v){
      var sp = (l.spans || []).filter(function(s){ return s.b > v[0] + 1 && s.a < v[1] - 1; }), dosa = sp.some(function(s){ return s.role === "dosa"; }), h = 0, sup = [];
      sp.forEach(function(s){ h = Math.max(h, +s.h || 0); sup.push(s.a, s.b); });
      add(dosa ? "胴差" : "2階床梁", "105×" + (h || 180), l.ax, l.c, cut(v[0], v[1], sup, false), dosa ? J0.ketaSumi : J0.harikake, J0.ketaTsugi);
    }); });
    /* 桁：いちばん上の階の外壁の上 */
    (two ? (w2 || []) : (w1 || [])).forEach(function(w){ if (!w.ext) return; add("桁", "105×" + ((typeof S !== "undefined" && +S.keta) || 150), w.ax, w.c, cut(w.a, w.b, postsOn(two ? p2 : p1, w.ax, w.c), false), J0.ketaSumi, J0.ketaTsugi); });
    /* 内部の桁（小屋梁の受け）と小屋梁 */
    if (kk){
      var ib = kk.bax, hU = {}; (kk.uke || []).forEach(function(g){ hU[g.c] = Math.max(hU[g.c] || 0, g.h); });
      (kk.lines || []).forEach(function(l){ (l.cov || []).forEach(function(v){ add("内部の桁", "105×" + (hU[l.c] || (+S.hari || 180)), ib, l.c, cut(v[0], v[1], postsOn(two ? p2 : p1, ib, l.c), false), J0.harikake, J0.ketaTsugi); }); });
      var bx = ib === "x" ? "y" : "x";
      (kk.beams || []).forEach(function(B){ (B.spans || []).forEach(function(s){ add("小屋梁", "105×" + (s.h || 180), bx, B.c, [{ a: s.a, b: s.b, ja: false, jb: false }], J0.koyaNose, J0.koyaNose, true); }); });
    }
    /* 柱 */
    var cols = [];
    [[1, p1], [2, two ? p2 : null]].forEach(function(q){ if (!q[1] || !q[1].length) return; var bs = q[1].map(function(p){ return nm2(G, p.x, p.y); });
      cols.push({ fl: q[0], n: q[1].length, list: bs }); });
    return { R: R, cols: cols, J: J0, two: two };
  }
  /* 図面集の1枚（drw415 から呼ぶ）：h = {ln, tx, table} */
  function sheet(h){
    var D = rows(), R = D.R, W = 386, Hmax = 228, g = "", X0 = 3, i;
    var colsW = [44, 28, 26, 22, 18, 24, 24], cw = colsW.reduce(function(a, b){ return a + b; }, 0);
    var halves = R.length > 34 ? 2 : 1, per = Math.ceil(R.length / halves), rh = Math.max(4.6, Math.min(7.5, (Hmax - 46) / (per + 1))), f = Math.min(5.6, rh * 0.68);
    g += h.tx(X0, 8.5, "刻みの一覧（手刻み）　部材 " + R.length + "本", 12, "start", ";font-weight:700");
    var leg = J.filter(function(j){ return ["obikiTsugi", "obikiKake", "moyaTsugi"].indexOf(j[0]) < 0; }).map(function(j){ return j[1] + "：" + D.J[j[0]]; });
    g += h.tx(X0, 15.5, leg.slice(0, 4).join("　"), 5.6, "start");
    g += h.tx(X0, 21.5, leg.slice(4).join("　"), 5.6, "start");
    var y0 = 26, hd = ["番付", "部材", "断面", "長さ", "材", "端A", "端B"];
    for (var c = 0; c < halves; c++){
      var x0 = X0 + c * (cw + 6), part = R.slice(c * per, (c + 1) * per), n = part.length + 1;
      g += '<rect x="' + x0 + '" y="' + y0 + '" width="' + cw + '" height="' + (rh * n).toFixed(1) + '" fill="#fff" stroke="#111" stroke-width="0.5"/>';
      var xx = x0; hd.forEach(function(t, k){ if (k) g += h.ln(xx, y0, xx, y0 + rh * n, 0.2); g += h.tx(xx + colsW[k] / 2, y0 + rh / 2 + f * 0.35, t, f, "middle", ";font-weight:700"); xx += colsW[k]; });
      part.forEach(function(r, k){ var yy = y0 + rh * (k + 1), v = [r.ban, r.nm, r.sec, String(r.L), (r.st / 1000) + "m", AB[r.A] || r.A, AB[r.B] || r.B];
        g += h.ln(x0, yy, x0 + cw, yy, k ? 0.15 : 0.4); var x2 = x0;
        v.forEach(function(t, q){ g += h.tx(x2 + colsW[q] / 2, yy + rh / 2 + f * 0.35, t, q === 0 ? Math.min(f, 5.6) : f, "middle", r.warn && q >= 5 ? ";fill:#C62828" : ""); x2 += colsW[q]; }); });
    }
    var yB = y0 + rh * (per + 1) + 7;
    D.cols.forEach(function(cl){ var t = cl.fl + "階 管柱 " + cl.n + "本（上下 " + D.J.hashira + "）：" + cl.list.join("・"); g += h.tx(X0, yB, t.length > 150 ? t.slice(0, 150) + "…" : t, 5.4, "start"); yB += 7; });
    var used = {}; R.forEach(function(r){ used[r.A] = 1; used[r.B] = 1; }); used[D.J.hashira] = 1;
    g += h.tx(X0, yB, "略字：" + Object.keys(used).filter(function(k){ return AB[k]; }).map(function(k){ return AB[k] + "＝" + k; }).join("　") + (R.some(function(r){ return r.warn; }) ? "　赤字＝継ぎ目の下に柱・受けが無い（柱を足すか継ぐ位置を変える）" : ""), 5.4, "start");
    return { g: g, W: W, H: Math.round(Math.min(Hmax, yB + 4)), info: { title: "刻みの一覧（手刻み）", fit: true } };
  }
  function notes(){ return ["継手・仕口は場所ごとの初期の形。この図の下の［継手・仕口を選ぶ］で選び直せる。", "長さは通り芯の寸法（芯々・mm）。材は継ぎ目1か所150を見込んだ定尺（3m・4m。途中で継げない小屋梁は6m）。継ぎ目は支えの上（土台は柱の芯から350先）。",
    "番付：横の通りは い・ろ・は、縦の通りは 1・2・3（通り芯から" + P() + "ごと）。（ ）は通り芯からの寸法（下・右へ＋）。", "大引・母屋・棟木の行は次の版。"].concat(osame1210()); }
  /* CAD-1210：束が立たない母屋の納め方（KOYA985 の osame）で、小屋梁の刻みが変わる所を注記に足す（小屋梁の天を下げる／母屋を掛ける蟻の女木） */
  function osame1210(){ var o = []; try { var K = window.KOYA985 ? KOYA985.calc() : null; if (!K || !K.ok) return o;
      if (K.sage > 0) o.push("小屋梁・飛び梁の天は、桁の天より " + K.sage + "mm 下げる（母屋を梁の上にじかに乗せる納まり。桁に乗る所の刻みは、下げた高さで）。");
      var np = (K.kakeP || []).length; if (np) o.push("母屋を掛ける所 " + np + "か所：小屋梁・桁の側面に、大入れ蟻掛けの女木を刻む（場所は小屋伏図の黒い三角）。"); } catch(e){} return o; }
  /* 選ぶ画面（図面集の中に重ねる） */
  function pick(box, redo){
    var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center";
    var cur = setOf(), h = '<div style="background:#fff;width:100%;max-width:640px;max-height:80vh;overflow:auto;border-radius:14px 14px 0 0;padding:14px 14px 22px;font-size:15px;color:#111"><div style="display:flex;align-items:center;margin-bottom:6px"><b style="flex:1;font-size:17px">継手・仕口（場所ごと）</b><button type="button" data-x style="font-size:15px;padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#fff">閉じる</button></div><div style="font-size:12px;color:#555;margin-bottom:8px">最初は、手刻みでよく使う形が入っています。変えたい所だけ選んでください。</div>';
    J.forEach(function(j){ h += '<div style="margin-top:10px;font-weight:700">' + j[1] + '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">' + j[2].map(function(o){ var on = cur[j[0]] === o; return '<button type="button" data-k="' + j[0] + '" data-v="' + o + '" style="font-size:14px;padding:8px 10px;border-radius:8px;border:1.5px solid ' + (on ? "#1f4e8c" : "#ccc") + ';background:' + (on ? "#e8f0fb" : "#fff") + ';font-weight:' + (on ? 700 : 400) + '">' + o + '</button>'; }).join("") + '</div>'; });
    ov.innerHTML = h + '</div>'; document.body.appendChild(ov);
    ov.querySelector("[data-x]").onclick = function(){ ov.remove(); };
    ov.onclick = function(e){ if (e.target === ov) ov.remove(); };
    ov.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ try { if (typeof pushUndo === "function") pushUndo(); } catch(e){}
      S.kk1016 = S.kk1016 || {}; var j = J.filter(function(q){ return q[0] === b.dataset.k; })[0]; if (j && b.dataset.v === j[2][0]) delete S.kk1016[b.dataset.k]; else S.kk1016[b.dataset.k] = b.dataset.v;
      try { save(); } catch(e){} ov.remove(); try { redo(); } catch(e){} pick(box, redo); }; });
  }
  /* 図面集が開いた時：K-01 の行に［継手・仕口を選ぶ］ */
  function bar(box){
    if (!box) return;
    box.querySelectorAll(".dzAct").forEach(function(a){
      var nmEl = a.querySelector(".dzActName"); if (!nmEl || nmEl.textContent.indexOf("K-01") !== 0 || a.querySelector("[data-kk1016]")) return;
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-kk1016", "1"); b.textContent = "継手・仕口を選ぶ"; b.style.fontWeight = "700";
      a.insertBefore(b, nmEl.nextSibling);
      b.onclick = function(){
        var sh = a.previousElementSibling;
        pick(box, function(){ try { var cap = dzCapture411(function(){ drw415("kakou"); }); if (sh && cap) sh.innerHTML = dzSheet411("K-01", "刻みの一覧（手刻み）", cap, notes()); if (typeof dzCrop477 === "function") dzCrop477(box, true); } catch(e){} });
      };
    });
  }
  window.KAKOU = { ver: 1, J: J, set: setOf, rows: rows, sheet: sheet, notes: notes, bar: bar, pick: pick };
})();
