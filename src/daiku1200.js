// @block daiku1200
/* CAD-1200：メニューの［大工用］（翔伍 12/18「普通に現場やってる時にも見たいから、大工用をメニューの中に作って、そこで見れる様にして。継手とかも一緒に」）
   図面集（A3の紙）を開かなくても、スマホの幅で1つずつ見られる画面。中身は図面集と同じ所から出す（数字がずれない）：
   ・［階段］＝kaidan.js（回り階段の柱の欠き・回りの段板。1段ずつ）
   ・［刻み］＝kakou.js の rows()（番付・長さ・材・両端の継手・仕口。［継手・仕口を選ぶ］も同じ画面）
   ・［補修の継手］＝rk1113.js の list()（リフォームの根継ぎ・柱の取り替え・土台差し替え）
   kakou.js・kaidan.js がまだ読めていない時は、読み込みを急がせて待つ。記録（S）は増やさない。
   CAD-1201：［巻物］を足した（翔伍 12/18「メニューの中に日頃みれる様に。巻物を入れ込む様なイメージ。別アプリとして出すけど、書類みたいに同じ様なアプリにみせる」）
   ・巻物は別アプリのファイル makimono.html のまま（1つだけ）。ここでは fetch して iframe の srcdoc で開く（書類と同じ形。iframe の src で開かない＝sw.js のしまい場所を汚さない）
   ・CADの中で開いた時に白い画面にするのは makimono.html の側（親に DAIKU1200 があれば html.in-cad。黒金の <style id="kurokin"> を外す）
   ・巻物は家に関係なく、いつでも出る。最後に見ていたタブを覚える（localStorage daiku1200-tab。家の記録 S には入れない）
   ・電波の無い現場でも開ける様に、アプリを開いて少ししたら makimono.html を1回取りに行く（sw.js がしまう） */
(function(){
  "use strict";
  if (window.DAIKU1200) return;
  var box = null, tab = null, post = 0, MK = null, mkBusy = null;
  try { tab = localStorage.getItem("daiku1200-tab") || null; } catch(e){}
  function mkLoad(){   /* 巻物のファイルを読む（1回読んだら覚えておく） */
    if (MK) return Promise.resolve(MK);
    if (!mkBusy) mkBusy = fetch("makimono.html").then(function(r){ if (!r.ok) throw new Error("makimono " + r.status); return r.text(); }).then(function(t){ if (t.indexOf("memoView") < 0 && t.indexOf("triView") < 0) throw new Error("makimono"); MK = t; mkBusy = null; return t; }, function(e){ mkBusy = null; throw e; });
    return mkBusy;
  }
  function esc(v){ return String(v == null ? "" : v).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fi(v){ return Math.round(+v || 0).toLocaleString("ja-JP"); }
  function stairs(){ try { return window.KAIDAN ? KAIDAN.posts() : []; } catch(e){ return []; } }
  function kizami(){ try { if (!window.KAKOU || S.mode === "rf") return null; var D = KAKOU.rows(); return D && D.R && D.R.length ? D : null; } catch(e){ return null; } }
  function hosyu(){ try { return window.RK1113 && S.mode === "rf" ? RK1113.list() : []; } catch(e){ return []; } }
  function tabs(){
    var T = [["maki", "巻物"]];
    if (stairs().length) T.push(["kaidan", "階段"]);
    if (kizami()) T.push(["kizami", "刻み（継手・仕口）"]);
    if (hosyu().length) T.push(["hosyu", "補修の継手"]);
    if (T.length === 1) T.push(["hint", "階段・刻み"]);   /* この家にまだ無い時：どうすれば出るかを書く */
    return T;
  }
  function css(){
    if (document.getElementById("daiku1200css")) return;
    var st = document.createElement("style"); st.id = "daiku1200css";
    st.textContent = "#daiku1200{position:fixed;inset:0;z-index:2147483000;background:#fff;color:#18202A;overflow:auto;-webkit-overflow-scrolling:touch;font-size:15px}"
      + "#daiku1200 .dk-top{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #DCE3EB;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px}"
      + "#daiku1200 .dk-hd{display:flex;align-items:center;gap:8px}#daiku1200 .dk-hd b{flex:1;font-size:19px}"
      + "#daiku1200 button{font:inherit;color:#18202A}#daiku1200 .dk-x{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font-size:15px;font-weight:800}"
      + "#daiku1200 .dk-tabs{display:flex;gap:6px;margin-top:8px;overflow-x:auto}#daiku1200 .dk-tabs button,#daiku1200 .dk-seg button{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid #CBD3DC;background:#fff;font-size:15px;font-weight:700}"
      + "#daiku1200 .dk-tabs button[aria-pressed=true],#daiku1200 .dk-seg button[aria-pressed=true]{border-color:#1F4E8C;background:#E8F0FB;color:#1F4E8C;font-weight:900}"
      + "#daiku1200 .dk-body{padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 40px)}#daiku1200 .dk-seg{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}"
      + "#daiku1200 .dk-note{font-size:13px;color:#5B6673;line-height:1.6;margin:4px 0 10px}#daiku1200 .dk-act{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font-size:15px;font-weight:800}"
      + "#daiku1200 .dk-grp{margin:14px 0 6px;font-size:16px;font-weight:900}#daiku1200 .dk-grp small{font-size:13px;font-weight:700;color:#5B6673;margin-left:6px}"
      + "#daiku1200 table.dk-t{width:100%;border-collapse:collapse;font-size:14px}#daiku1200 table.dk-t th{font-size:12px;color:#5B6673;font-weight:700;text-align:left;padding:4px 4px;border-bottom:1.5px solid #9AA6B2}"
      + "#daiku1200 table.dk-t td{padding:7px 4px;border-bottom:1px solid #E4E9EF;vertical-align:top;line-height:1.4}#daiku1200 table.dk-t td.n{text-align:right;white-space:nowrap;font-weight:700}#daiku1200 tr.warn td{color:#C62828}"
      + "#daiku1200 .dk-card{border:1px solid #DCE3EB;border-radius:12px;padding:10px 12px;margin:8px 0}#daiku1200 .dk-card b{font-size:16px}#daiku1200 .dk-card div{font-size:14px;line-height:1.6}"
      + "#daiku1200 .dk-leg{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:14px;background:#F5F6F8;border-radius:10px;padding:8px 10px;margin:6px 0}#daiku1200 .dk-leg span:nth-child(odd){color:#5B6673}"
      + "#daiku1200.mk{overflow:hidden;display:flex;flex-direction:column}#daiku1200.mk .dk-top{position:static;flex:none}#daiku1200.mk .dk-body{flex:1;min-height:0;padding:0 0 env(safe-area-inset-bottom,0px)}"
      + "#daiku1200 iframe.dk-mk{width:100%;height:100%;border:0;display:block;background:#fff}#daiku1200.mk .dk-note{padding:12px}";
    document.head.appendChild(st);
  }
  function close(){ if (box){ box.remove(); box = null; } }
  function draw(){
    if (!box) return;
    var T = tabs(), body = box.querySelector(".dk-body"), tb = box.querySelector(".dk-tabs");
    if (!T.some(function(t){ return t[0] === tab; })) tab = T.length ? T[0][0] : null;
    tb.innerHTML = T.map(function(t){ return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + "</button>"; }).join("");
    tb.querySelectorAll("[data-t]").forEach(function(b){ b.onclick = function(){ tab = b.dataset.t; try { localStorage.setItem("daiku1200-tab", tab); } catch(e){} draw(); box.scrollTop = 0; }; });
    box.classList.toggle("mk", tab === "maki");
    if (tab === "maki") return drawMaki(body);
    if (tab === "hint"){
      body.innerHTML = '<div class="dk-note" style="font-size:15px">この家には、まだ階段・刻みの図がありません。<br>・階段：図面に回り階段（2段廻り・3段廻り）を置くと、柱の欠きと回りの段板が出ます。<br>・刻み：新築・増築で家の外形と間取りを描くと、番付と継手・仕口の一覧が出ます。<br>・補修の継手：リフォームで部屋の［壁］の絵から根継ぎ・柱の取り替え・土台差し替えを選ぶと出ます。</div>';
      return;
    }
    if (tab === "kaidan") return drawKaidan(body);
    if (tab === "kizami") return drawKizami(body);
    return drawHosyu(body);
  }
  function drawMaki(body){
    var old = body.querySelector("iframe.dk-mk"); if (old) return;   /* もう開いている（描き直しで計算の途中を消さない） */
    body.innerHTML = '<div class="dk-note">巻物を開いています…</div>';
    mkLoad().then(function(t){
      if (!box || tab !== "maki") return;
      var f = document.createElement("iframe"); f.className = "dk-mk"; f.title = "伍星住建巻物"; f.setAttribute("allow", "clipboard-write");
      f.srcdoc = t; body.innerHTML = ""; body.appendChild(f);
    }, function(){
      if (!box || tab !== "maki") return;
      body.innerHTML = '<div class="dk-note" style="font-size:15px">巻物を読み込めませんでした。<br>電波のある所で一度開くと、次からは電波が無くても開けます。<br><br><button type="button" class="dk-act" data-re>もう一度</button></div>';
      var b = body.querySelector("[data-re]"); if (b) b.onclick = function(){ draw(); };
    });
  }
  function drawKaidan(body){
    var P = stairs(); if (post >= P.length) post = 0;
    var h = "";
    if (P.length > 1) h += '<div class="dk-seg">' + P.map(function(p, i){ var n = 0; p.kinds.forEach(function(k){ n += k; }); return '<button type="button" data-p="' + i + '" aria-pressed="' + (i === post) + '">回りの柱' + "①②③④⑤⑥⑦⑧⑨".charAt(i) + "（" + (p.j0 + 1) + "〜" + (p.j0 + n) + "段目）</button>"; }).join("") + "</div>";
    body.innerHTML = h + '<div data-kv></div>';
    body.querySelectorAll("[data-p]").forEach(function(b){ b.onclick = function(){ post = +b.dataset.p; draw(); }; });
    try { KAIDAN.view(post, "p", body.querySelector("[data-kv]")); } catch(e){ body.querySelector("[data-kv]").textContent = "階段の図を描けませんでした"; }
  }
  function drawKizami(body){
    var D = kizami(); if (!D){ body.innerHTML = '<div class="dk-note">刻みの一覧はまだありません。</div>'; return; }
    var J = KAKOU.J, h = '<div style="display:flex;align-items:center;gap:8px"><div class="dk-note" style="flex:1;margin:0">部材 ' + D.R.length + "本。長さは通り芯の寸法（芯々）。材は継ぎ目1か所150を見込んだ定尺。</div>"
      + '<button type="button" class="dk-act" data-pick>継手・仕口を選ぶ</button></div>';
    h += '<div class="dk-leg">' + J.filter(function(j){ return ["obikiTsugi", "obikiKake", "moyaTsugi"].indexOf(j[0]) < 0; }).map(function(j){ return "<span>" + esc(j[1]) + "</span><b>" + esc(D.J[j[0]]) + "</b>"; }).join("") + "</div>";
    var groups = [], by = {};
    D.R.forEach(function(r){ var k = r.nm + "|" + r.sec; if (!by[k]){ by[k] = { nm: r.nm, sec: r.sec, list: [] }; groups.push(by[k]); } by[k].list.push(r); });
    groups.forEach(function(g){
      h += '<div class="dk-grp">' + esc(g.nm) + "<small>" + esc(g.sec) + "・" + g.list.length + "本</small></div>";
      h += '<table class="dk-t"><tr><th>番付</th><th style="text-align:right">長さ</th><th style="text-align:right">材</th><th>両端の継手・仕口</th></tr>'
        + g.list.map(function(r){ var ends = r.A === r.B ? esc(r.A) + "（両端）" : esc(r.A) + "／" + esc(r.B); return '<tr' + (r.warn || r.over6 ? ' class="warn"' : "") + "><td>" + esc(r.ban) + '</td><td class="n">' + fi(r.L) + '</td><td class="n">' + esc(r.stT || ((r.st / 1000) + "m")) + "</td><td>" + ends + (r.warn ? "<br>継ぎ目の下に柱・受けが無い" : "") + (r.over6 ? "<br>6m材でも届かない（その下に柱か壁を足す）" : "") + "</td></tr>"; }).join("") + "</table>";
    });
    (D.cols || []).forEach(function(cl){ h += '<div class="dk-grp">' + cl.fl + "階 管柱<small>" + cl.n + "本・上下 " + esc(D.J.hashira) + "</small></div>" + '<div class="dk-note" style="font-size:14px;color:#18202A">' + esc(cl.list.join("・")) + "</div>"; });
    h += '<div class="dk-note">番付：横の通りは い・ろ・は、縦の通りは 1・2・3。（ ）は通り芯からの寸法。赤＝継ぎ目の下に柱・受けが無い（柱を足すか継ぐ位置を変える）。</div>';
    body.innerHTML = h;
    var pk = body.querySelector("[data-pick]"); if (pk) pk.onclick = function(){ try { KAKOU.pick(null, function(){ draw(); }); } catch(e){} };
  }
  function drawHosyu(body){
    var L = hosyu(), h = '<div class="dk-note">部屋の［壁］の絵（壁の中）で選んだ根継ぎ・柱の取り替え・土台差し替え。番号は図面集の K-02 の○と同じ。</div>';
    h += L.map(function(r){ return '<div class="dk-card"><b>' + r.no + "　" + esc(r.k) + "</b><div>場所：" + esc(r.at ? (r.at.nm || "—") : "追加の工事") + "</div><div>継手・仕口：<b style=\"font-size:15px\">" + esc(r.j) + "</b></div><div>数：" + esc(r.n) + "　" + (r.k === "土台差し替え" ? "緊結：" : "継ぐ高さ：") + esc(r.x) + "</div></div>"; }).join("");
    body.innerHTML = h;
  }
  function open(){
    css(); close();
    box = document.createElement("div"); box.id = "daiku1200";
    box.innerHTML = '<div class="dk-top"><div class="dk-hd"><b>大工用</b><button type="button" class="dk-x" data-x>閉じる</button></div><div class="dk-tabs"></div></div><div class="dk-body"><div class="dk-note">読み込み中…</div></div>';
    document.body.appendChild(box);
    box.querySelector("[data-x]").onclick = close;
    var n = 0, wait = function(){
      if (!box) return;
      if ((window.KAKOU && window.KAIDAN) || n > 40){ draw(); return; }
      if (n === 0){ try { if (window.__kakou1016) window.__kakou1016(); } catch(e){} }
      n++; setTimeout(wait, 250);
    };
    wait();
  }
  /* 電波の無い現場でも巻物を開ける様に、アプリを開いて少ししたら1回取りに行く（sw.js がしまっておく）。お客さん用の画面では取らない */
  setTimeout(function(){ try { if (window.SHARE722 && SHARE722.role() === "cust") return; mkLoad().catch(function(){}); } catch(e){} }, 15000);
  window.DAIKU1200 = { open: open, close: close, tabs: tabs };
})();
