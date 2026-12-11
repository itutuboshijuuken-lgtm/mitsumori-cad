
/* ===== CAD-843：お客さんと一緒に立体を歩く（翔伍 11/30「一緒に歩き回りたい」）
   ・伝言板は Firebase の Realtime Database（REST＋ストリーム。SDK なし）。/walk/{部屋の合言葉}/peers/{人}＝位置・向き、/walk/{部屋}/house＝家（CAD-722 と同じ縮め方）
   ・業者：［⋯］→［一緒に歩く］→ リンクを LINE で送る → 立体が開き、相手が来たら人形で見える
   ・お客さん：リンクを開く → 同じ家が「お客さん用」（金額なし）で入り、立体が開く
   ・どちらかが直したら、0.8秒まとめて家を送り、相手の立体にすぐ出る（後から送った方が勝ち。通話しながらなので、ほぼぶつからない）
   ・保存キーは足すだけ（gosei-walk843-db＝伝言板の住所の上書き・試験用） */
(function(){
  "use strict";
  if (window.WALK843) return;
  var DB_DEFAULT = "https://mitsumori-cad-5cdb8-default-rtdb.asia-southeast1.firebasedatabase.app";   /* 翔伍さんの Realtime Database の住所（https://〜.firebasedatabase.app）をここに入れる */
  var COLS = ["#16a34a", "#ea580c", "#9333ea", "#0891b2"], CN869 = { "#16a34a": "緑", "#ea580c": "オレンジ", "#9333ea": "紫", "#0891b2": "水色" };
  var KEEP = ["share722", "est776", "genba"];
  var W = null;   /* { room, me, name, host, es, tree, lastV, sentStr, applying, timer, posT, bar, seen{} } */
  function db(){ try { return (localStorage.getItem("gosei-walk843-db") || DB_DEFAULT || "").replace(/\/+$/, ""); } catch(e){ return DB_DEFAULT; } }
  function say(t){ try { toast(t); } catch(e){} }
  function rid(n){ var a = "abcdefghijkmnpqrstuvwxyz23456789", s = "", r = new Uint8Array(n); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach(function(v, i){ r[i] = Math.random() * 256; }); for (var i = 0; i < n; i++) s += a[r[i] % a.length]; return s; }
  function url(room, path){ return db() + "/walk/" + room + (path || "") + ".json"; }
  function put(path, body, method){ if (!W) return Promise.resolve(null); return fetch(url(W.room, path), { method: method || "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(function(){ return null; }); }
  function liveJson(){ var d = window.SHARE722 && SHARE722.live ? SHARE722.live() : JSON.parse(JSON.stringify(S)); KEEP.forEach(function(k){ delete d[k]; }); return JSON.stringify(d); }   /* 自分の所だけの物（役目・見積の控え・現場名）は送らない */
  /* CAD-1066：比べる用の形。今いる階（fi）の違いだけなら同じ家とみなす（階段で階を替えるたびに家を丸ごと送り、相手が読み直しで飛ばされていた） */
  function sigOf(j){ try { var d = JSON.parse(j); if (typeof FLOOR_KEYS !== "undefined" && Array.isArray(d.fl) && d.fl.length > 1 && d.fl[d.fi || 0]){ var o = {}; FLOOR_KEYS.forEach(function(k){ if (d[k] !== undefined){ o[k] = d[k]; delete d[k]; } }); d.fl[d.fi || 0].snap = o; delete d.fi; if (typeof DEF !== "undefined") d.fl.forEach(function(f){ var q = f && f.snap; if (q) Object.keys(q).forEach(function(k){ if (k in DEF && JSON.stringify(q[k]) === JSON.stringify(DEF[k])) delete q[k]; }); }); } return JSON.stringify(d); } catch(e){ return j; } }   /* 初めの値のままの所は、書いてあっても無くても同じ扱い（今いる階は省かれ、しまった階には書いてある） */
  /* ---------- 家：送る・受け取る ---------- */
  function sendHouse(force){
    if (!W || W.applying) return; if (W.pid && PJ.cur !== W.pid) return;   /* CAD-904（Fable）：一緒に歩いている家でなければ送らない */
    var j = liveJson(), g = sigOf(j);
    if (!force && g === W.baseJson) return; W.baseJson = g; var seq = W.seq = (W.seq || 0) + 1;
    SHARE722.pack(JSON.parse(j)).then(function(t){ if (!W || W.seq !== seq) return; W.sentStr = t; W.sentJson = g; return put("/house", { data: t, v: { ".sv": "timestamp" }, by: W.me }); });   /* 順番は伝言板の時計で決める（スマホの時計のずれに左右されない） */
  }
  function busy(){ try { if (window.WP841 && WP841.isOpen()) return true; } catch(e){} return false; }
  function applyHouse(h){
    if (!W || !h || !h.data || !(h.v > (W.lastV || 0))) return;
    if (W.pid && PJ.cur !== W.pid) return;   /* CAD-904（Fable）：別の家を開いている間は入れない（開いている別の家を上書きしていた） */
    if (h.by === W.me && h.data === W.sentStr && W.baseJson === W.sentJson){ W.lastV = h.v; return; }   /* 自分が送った物が戻ってきただけ */
    if (busy()){ clearTimeout(W.retry); W.retry = setTimeout(function(){ applyHouse(h); }, 1000); return; }
    W.lastV = h.v;
    SHARE722.unpack(h.data).then(function(d){
      if (!W) return; var keep = {}; KEEP.forEach(function(k){ if (S && S[k] !== undefined) keep[k] = S[k]; });
      Object.assign(d, keep); W.applying = true;
      var myFi = (S && typeof S.fi === "number") ? S.fi : 0;   /* CAD-1066：受け取る前に自分がいた階 */
      try { localStorage.setItem("zochiku-p-" + PJ.cur, JSON.stringify(d)); loadProject(PJ.cur); } catch(e){}
      try { if (S && Array.isArray(S.fl) && S.fl[myFi] && S.fi !== myFi && typeof flSwitch === "function"){ var t0 = window.toast; window.toast = function(){}; try { flSwitch(myFi); } finally { window.toast = t0; } } } catch(e){}   /* CAD-1066：相手の家は相手が見ていた階のまま届くので、自分がいた階に戻す（2階にいたのに1階へ飛ばされていた）。知らせは出さない */
      try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
      try { W.baseJson = sigOf(liveJson()); } catch(e){}   /* 受け取った後の自分の形を控えにする（入れ直しただけで送り返さない＝行ったり来たりしない） */
      W.applying = false;
      try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){}
    }).catch(function(){});
  }
  /* save のたびに（まとめて）送る */
  if (typeof save === "function" && !save.__w843){ var sv0 = save; save = function(){ var r = sv0.apply(this, arguments); try { if (W && !W.applying){ clearTimeout(W.timer); W.timer = setTimeout(function(){ sendHouse(false); }, 800); } } catch(e){} return r; }; save.__w843 = true; }
  /* ---------- 位置：送る ---------- */
  function sendPos(){
    if (!W) return; var m = null; try { m = window.RITTAI && RITTAI.me ? RITTAI.me() : null; } catch(e){}
    var now = Date.now(); if (!m){ return; }
    var mk = null; try { mk = RITTAI.myMark ? RITTAI.myMark() : null; } catch(e){}
    var sl = null; try { sl = RITTAI.mySel ? RITTAI.mySel() : null; } catch(e){}   /* CAD-910（Fable）：触っている窓・物 */
    var fi = 0; try { var hr = RITTAI.here ? RITTAI.here() : null; fi = (hr && typeof hr.fi === "number") ? hr.fi : 0; } catch(e){}   /* CAD-1067：今いる階 */
    var ks = 0; try { ks = W.host && RITTAI.koutei ? +RITTAI.koutei() || 0 : 0; } catch(e){}   /* CAD-1068：業者が見ている工程（基礎〜クロス） */
    var fol = 0; try { fol = RITTAI.follow && RITTAI.follow() ? 1 : 0; } catch(e){}
    var pt = isFinite(m.p) ? Math.round(m.p * 1000) / 1000 : 0, show = W.host ? (W.show || 0) : 0;
    var k = Math.round(m.x / 50) + "," + Math.round(m.y / 50) + "," + Math.round(m.h / 50) + "," + Math.round(m.yaw * 20) + "," + fi + "," + Math.round(pt * 20) + "," + show + "," + ks + "," + fol + "|" + (mk ? mk.join(",") : "") + "|" + (sl || "");
    if (k === W.posK && now - W.posT < 5000) return;
    if (W.posBusy && now - W.posBusy < 2000) return;   /* CAD-1067：前の分がまだ届いていない間は重ねない（電波が遅いと、たまってまとめて届き、相手の画面で人形がワープしていた）。次の 0.25秒で最新の位置を送る */
    W.posK = k; W.posT = now; W.posBusy = now; var w0 = W;
    put("/peers/" + W.me, { x: Math.round(m.x), y: Math.round(m.y), h: Math.round(m.h), yaw: Math.round(m.yaw * 1000) / 1000, p: pt, fi: fi, show: show, ks: ks, fol: fol, n: W.name, c: W.col, r: W.host ? "pro" : "cust", mk: mk || null, sl: sl || null, t: { ".sv": "timestamp" } }, "PATCH").then(function(){ if (w0 === W) W.posBusy = 0; });
  }
  /* ---------- 受け取る（ストリーム） ---------- */
  function setAt(path, data, merge){
    var ks = path.split("/").filter(Boolean), o = W.tree;
    if (!ks.length){ if (merge && data && typeof data === "object"){ Object.keys(data).forEach(function(k){ o[k] = data[k]; }); } else W.tree = (data && typeof data === "object") ? data : {}; return; }
    for (var i = 0; i < ks.length - 1; i++){ if (!o[ks[i]] || typeof o[ks[i]] !== "object") o[ks[i]] = {}; o = o[ks[i]]; }
    var last = ks[ks.length - 1];
    if (merge && data && typeof data === "object"){ if (!o[last] || typeof o[last] !== "object") o[last] = {}; Object.keys(data).forEach(function(k){ if (data[k] === null) delete o[last][k]; else o[last][k] = data[k]; }); }
    else if (data === null) delete o[last]; else o[last] = data;
  }
  function onEvt(merge){ return function(e){ if (!W) return; var j; try { j = JSON.parse(e.data); } catch(x){ return; } if (!j) return;
    setAt(j.path || "/", j.data, merge);
    var p = j.path || "/";
    if (p === "/" || p.indexOf("/house") === 0) applyHouse(W.tree.house);
    if (p === "/" || p.indexOf("/peers") === 0){ var P = W.tree.peers || {}; Object.keys(P).forEach(function(id){ if (id !== W.me) W.seen[id] = Date.now(); }); peersNow(); }
  }; }
  function peersNow(){
    if (!W) return; var P = W.tree.peers || {}, now = Date.now(), L = [];
    Object.keys(P).forEach(function(id){ var q = P[id]; if (id === W.me || !q || !(now - (W.seen[id] || 0) < 20000)) return; L.push({ id: id, x: q.x, y: q.y, h: q.h, yaw: q.yaw, p: q.p || 0, show: q.show || 0, ks: q.ks || 0, fol: q.fol || 0, fi: typeof q.fi === "number" ? q.fi : null, n: q.n || "相手", col: q.c || COLS[0], k: q.r || "", mk: q.mk || null, sl: q.sl || null }); });
    W.others = L; try { if (window.RITTAI && RITTAI.peers) RITTAI.peers(L); } catch(e){} follow1068(); bar();
  }
  /* CAD-1068（翔伍 12/10）：お客さんの画面は、業者が切り替えた工程（基礎〜クロス）に合わせる。業者が［見せる］を押している間は、業者の見ている所・向きについていく */
  function proPeer(){ var L = (W && W.others) || []; return L.filter(function(q){ return q.k === "pro"; })[0] || null; }
  function follow1068(){
    if (!W || W.host) return; var q = proPeer(), open3 = false; try { open3 = !!(window.RITTAI && RITTAI.isOpen()); } catch(e){} if (!open3) return;
    try { if (q && q.ks && q.ks !== W.ksDone){ W.ksDone = q.ks; RITTAI.koutei(q.ks); } } catch(e){}
    var cur = null; try { cur = RITTAI.follow(); } catch(e){ return; }
    if (q && q.show && q.show !== W.folDone){ if (cur !== q.id){ try { RITTAI.follow(q.id); } catch(e){} if (W.folSaid !== q.show){ W.folSaid = q.show; say(String(q.n).replace(/</g, "") + "さんの見ている所を見ています。スティックを触ると、自分で歩けます"); } } }
    else if (cur && (!q || !q.show)){ try { RITTAI.follow(null); } catch(e){} W.folDone = 0; }
  }
  window.addEventListener("rittai-follow", function(e){ if (!W || W.host) return; var why = e.detail && e.detail.why; if (why === "off" || why === "gone") return; var q = proPeer(); if (q && q.show){ W.folDone = q.show; bar(); } });   /* 自分で動いたら、その回の［見せる］にはもうついていかない（［ついて見る］で戻れる） */
  function showToggle(){ if (!W || !W.host) return; W.show = W.show ? 0 : Date.now(); W.posK = ""; W.posBusy = 0; sendPos(); bar(); say(W.show ? "あなたの見ている所を、相手の画面に出しています" : "見せるのをやめました"); }
  function refollow(){ if (!W) return; W.folDone = 0; follow1068(); bar(); }
  function listen(){
    if (!W) return; try { if (W.es) W.es.close(); } catch(e){}
    var es = new EventSource(url(W.room, "")); W.es = es;
    es.addEventListener("put", onEvt(false)); es.addEventListener("patch", onEvt(true));
    es.addEventListener("cancel", function(){ say("一緒に歩く部屋に入れませんでした"); stop(true); });
    es.onerror = function(){ if (W) W.err = Date.now(); bar(); };
    es.onopen = function(){ if (W) W.err = 0; bar(); };
  }
  /* ---------- 帯 ---------- */
  function bar(){
    if (!W){ var o = document.getElementById("w843bar"); if (o) o.remove(); return; }
    var el = document.getElementById("w843bar"); if (!el){ el = document.createElement("div"); el.id = "w843bar"; document.body.appendChild(el);
      el.addEventListener("click", function(e){ var b = e.target.closest("button"); if (!b || !W) return; var a = b.dataset.a;
        if (a === "go") goTo(); else if (a === "link") shareLink(); else if (a === "end") stop(); else if (a === "open") openWalk();
        else if (a === "show") showToggle(); else if (a === "refol") refollow(); else if (a === "self"){ try { RITTAI.follow(null); } catch(x){} var pq = proPeer(); if (pq && pq.show) W.folDone = pq.show; bar(); } }); }
    var open3 = false; try { open3 = !!(window.RITTAI && RITTAI.isOpen()); } catch(e){}
    var cust = !W.host; if (document.body.classList.contains("w843cust") !== (cust && open3)){ document.body.classList.toggle("w843cust", cust && open3); setTimeout(function(){ try { window.dispatchEvent(new Event("resize")); } catch(e){} }, 30); }   /* CAD-1068：お客さんは工程の段を出さない（業者に合わせる）→ 立体を広く */
    var tw = open3 ? document.getElementById("rittaiTop") : null; tw = tw && tw.parentNode;
    if (tw){   /* CAD-1068：立体の時は「階・部屋」の段の右端に入れて1段にする（前は下にもう1段あった） */
      var L1 = W.others || [], q1 = L1[0], fo = false; try { fo = !!RITTAI.follow(); } catch(e){}
      var dots = '<span class="d"><i style="background:' + W.col + '" title="あなた"></i>' + L1.map(function(q){ return '<i style="background:' + q.col + '" title="' + String(q.n).replace(/[<"]/g, "") + '"></i>'; }).join("") + "</span>";
      var h1 = dots;
      if (W.err) h1 += '<div class="t">電波を待っています</div>';
      else if (!L1.length) h1 += '<div class="t">' + (W.host ? "相手を待っています" : "待っています") + "</div>" + (W.host ? '<button type="button" data-a="link">リンク</button>' : "");
      else if (W.host) h1 += W.show ? '<button type="button" data-a="show" class="on">見せるのをやめる</button>' : '<button type="button" data-a="show">見せる</button><button type="button" data-a="go">相手へ</button>';
      else { var pq = proPeer(); h1 += fo ? '<button type="button" data-a="self">自分で歩く</button>' : (pq && pq.show ? '<button type="button" data-a="refol">ついて見る</button>' : '<button type="button" data-a="go">相手へ</button>'); }
      h1 += '<button type="button" data-a="end" class="x">終わる</button>';
      if (el.dataset.h !== h1){ el.dataset.h = h1; el.innerHTML = h1; }
      if (el.parentNode !== tw){ tw.appendChild(el); setTimeout(function(){ try { window.dispatchEvent(new Event("resize")); } catch(e){} }, 30); }
      el.classList.add("in3d"); el.classList.add("row1068"); return;
    }
    el.classList.remove("row1068");
    var L = W.others || [], who = L.map(function(q){ return '<i style="background:' + q.col + '"></i>' + String(q.n).replace(/</g, "&lt;"); }).join("　");
    var h = '<div class="t">' + (open3 ? '<i style="background:' + W.col + '"></i>あなた　' : "") + (W.err ? "つながりを待っています…" : L.length ? who + " と歩いています" : (W.host ? (open3 ? "相手を待っています" : "相手を待っています（リンクを送ってください）") : "伍星住建さんを待っています")) + "</div>";
    if (!open3) h += '<button type="button" data-a="open">立体へ</button>';
    else if (L.length) h += '<button type="button" data-a="go">相手の所へ</button>';
    else if (W.host) h += '<button type="button" data-a="link">リンク</button>';
    h += '<button type="button" data-a="end" class="x">終わる</button>';
    if (el.dataset.h !== h){ el.dataset.h = h; el.innerHTML = h; }
    var r3 = open3 ? document.getElementById("rittaiRoot") : null;   /* CAD-869：立体の時は、部屋の列のすぐ下に1行で入れる（コントローラーや絵に被らない） */
    if (r3 && r3.firstChild){ if (el.parentNode !== r3 || el.previousSibling !== r3.firstChild) r3.insertBefore(el, r3.firstChild.nextSibling); }
    else if (el.parentNode !== document.body) document.body.appendChild(el);
    el.classList.toggle("in3d", !!r3);
  }
  function goTo(){   /* 相手の前（1.2m）に立って相手の方を向く。前が部屋の外なら、相手の後ろから同じ向き */
    var q = (W && W.others || [])[0]; if (!q) return;
    try { var hr = RITTAI.here ? RITTAI.here() : null; if (typeof q.fi === "number" && hr && hr.fi !== q.fi && RITTAI.floor) RITTAI.floor(q.fi); } catch(e){}   /* CAD-1067：相手が別の階にいる時は、その階へ（前は自分の階の同じ場所に立っていた） */
    var sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), inR = function(x, y){ try { return !!roomAt(x, y); } catch(e){ return true; } };
    var fx = q.x + sn * 1200, fy = q.y - cs * 1200, bx = q.x - sn * 1000, by = q.y + cs * 1000;
    try { if (inR(fx, fy)) RITTAI.cam({ x: fx, y: fy, yaw: (q.yaw + Math.PI) * 180 / Math.PI, pitch: 0 }); else RITTAI.cam({ x: bx, y: by, yaw: q.yaw * 180 / Math.PI, pitch: 0 }); } catch(e){}
    sendPos(); }
  function startNear1067(n){   /* CAD-1067：お客さんは、業者のそば（前に立って向き合う）から始める。前は入り口（玄関）から始まり、狭い所で1部屋しか見えなかった。業者がまだ立体にいなければ、いちばん広い部屋から */
    if (!W) return; var q = (W.others || [])[0];
    if (!q && n < 12){ setTimeout(function(){ startNear1067(n + 1); }, 250); return; }   /* 相手の位置が届くのを3秒まで待つ */
    try { if (q && typeof q.fi === "number" && S && Array.isArray(S.fl) && S.fl[q.fi] && S.fi !== q.fi && typeof flSwitch === "function"){ var t0 = window.toast; window.toast = function(){}; try { flSwitch(q.fi); } finally { window.toast = t0; } } } catch(e){}
    var pr = null; try { pr = (window.RITTAI && RITTAI.open) ? RITTAI.open() : null; } catch(e){}
    Promise.resolve(pr).then(function(){ setTimeout(function(){ if (W && (W.others || []).length) goTo(); }, 400); }, function(){});
  }
  function openWalk(){ try { var b = document.getElementById("in798"); if (b && b.offsetParent){ b.click(); return; } } catch(e){} try { if (window.RITTAI && RITTAI.open) RITTAI.open(); } catch(e){} }
  function linkOf(){ var co = (typeof coInfo === "function" ? coInfo() : {}) || {}; return location.origin + location.pathname + "#w843=" + W.room + "&n=" + encodeURIComponent(co.name || "伍星住建"); }
  function shareLink(){
    if (!W) return; var u = linkOf(), t = (S.genba || "お家") + "：一緒に家の中を歩きましょう。このリンクを開いてください（LINE通話しながらがおすすめです）";
    var mb = document.getElementById("mbox"); mb.innerHTML = '<h3>一緒に歩く</h3><p class="hint" style="margin:2px 0 8px">このリンクを LINE で送って、通話しながら開いてもらってください。開くと同じ家の中に入り、お互いが人形で見えます。お客さんの方に金額は出ません。</p><textarea readonly id="w843u" style="width:100%;height:64px;font-size:12px;border-radius:10px;border:1px solid #dce3eb;padding:6px">' + u + '</textarea><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn" id="w843sh" style="flex:1;min-height:46px">送る（LINE など）</button><button type="button" class="btn sub" id="w843cp" style="flex:1;min-height:46px">コピー</button></div><div class="row" style="margin-top:8px"><button type="button" class="btn sub" id="w843x" style="width:100%;min-height:44px">閉じて立体へ</button></div>';
    document.getElementById("modal").hidden = false;
    document.getElementById("w843x").onclick = function(){ document.getElementById("modal").hidden = true; openWalk(); };
    document.getElementById("w843cp").onclick = function(){ try { navigator.clipboard.writeText(u).then(function(){ say("コピーしました"); }); } catch(e){ var ta = document.getElementById("w843u"); ta.select(); try { document.execCommand("copy"); say("コピーしました"); } catch(x){} } };
    document.getElementById("w843sh").onclick = function(){ if (navigator.share) navigator.share({ title: S.genba || "お家", text: t, url: u }).catch(function(){}); else document.getElementById("w843cp").onclick(); };
  }
  /* ---------- 始める・終わる ---------- */
  /* CAD-904（Fable）：一緒に歩いている家と、開いている家が違ってしまった時の番。
     受け取る側は、入って20秒までなら一緒に歩く家に戻す（立ち上げの途中で別の家に替えられた時）。それより後と送る側は、別の家を開いたら一緒に歩くのを終える */
  function guard904(){
    if (!W || !W.pid || W.applying) return; var cur = ""; try { cur = PJ.cur; } catch(e){ return; } if (cur === W.pid) return;
    if (!W.host && Date.now() - W.t0 < 20000 && PJ.list.some(function(x){ return x.id === W.pid; })){
      try { PJ.cur = W.pid; localStorage.setItem("zochiku-projects-v1", JSON.stringify(PJ)); loadProject(W.pid); if (typeof go === "function") go(S.edges ? 2 : 1); W.baseJson = sigOf(liveJson()); say("一緒に歩く家に戻しました"); setTimeout(openWalk, 600); } catch(e){}
      return; }
    say("別の家を開いたので、一緒に歩くのを終わりました"); stop(true);
  }
  function begin(room, host, name, col){
    stop(true);
    W = { room: room, me: rid(10), name: name, col: col, host: host, tree: {}, lastV: 0, sentStr: "", seen: {}, others: [], posT: 0, posK: "", pid: (function(){ try { return PJ.cur; } catch(e){ return ""; } })(), t0: Date.now() };   /* CAD-904：pid＝一緒に歩いている家 */
    try { RITTAI.myCol(col, CN869[col] || "自分の色"); } catch(e){}   /* CAD-869：自分の印は、相手から見えるのと同じ色 */
    listen(); bar();
    W.iv = setInterval(function(){ guard904(); sendPos(); peersNow(); }, 250);
  }
  function stop(quiet){
    if (!W) return; var w = W; W = null;
    try { if (window.RITTAI && RITTAI.follow) RITTAI.follow(null); } catch(e){} try { if (document.body.classList.contains("w843cust")){ document.body.classList.remove("w843cust"); setTimeout(function(){ try { window.dispatchEvent(new Event("resize")); } catch(e){} }, 30); } } catch(e){}   /* CAD-1068 */
    try { clearInterval(w.iv); clearTimeout(w.timer); clearTimeout(w.retry); if (w.es) w.es.close(); } catch(e){}
    try { fetch(db() + "/walk/" + w.room + "/peers/" + w.me + ".json", { method: "DELETE", keepalive: true }).catch(function(){}); } catch(e){}
    try { if (window.RITTAI && RITTAI.peers) RITTAI.peers(null); } catch(e){}
    try { RITTAI.myCol(null); RITTAI.mark(null); } catch(e){}
    bar(); if (!quiet) say("一緒に歩くのを終わりました");
  }
  function host(){
    if (!db()){ say("一緒に歩く準備中です（伝言板の住所がまだ入っていません）"); return; }
    try { if (!(S && S.edges && S.edges.length)){ say("先に家の外枠を描いてから押してください（お客さんの方に家が出ません）"); return; } } catch(e){}   /* CAD-846：外枠の無い家で部屋を作ると、相手に何も出なかった */
    var co = (typeof coInfo === "function" ? coInfo() : {}) || {};
    begin(rid(24), true, co.name || "伍星住建", COLS[1]);
    sendHouse(true); shareLink();
  }
  function join(room, hostName){
    if (!db()){ say("一緒に歩く準備中です"); return; }
    fetch(url(room, "/house")).then(function(r){ return r.json(); }).then(function(h){
      if (!h || !h.data){ say("この部屋はもう終わったか、見つかりませんでした"); return; }
      return SHARE722.unpack(h.data).then(function(d){
        var id = "w" + room.slice(0, 10), nm = (d.genba || "お家") + "（一緒に歩く）";
        d.genba = nm; d.share722 = { role: "cust", from: hostName || "伍星住建", base: SHARE722.baseOf(d) };
        localStorage.setItem("zochiku-p-" + id, JSON.stringify(d));
        if (!PJ.list.some(function(x){ return x.id === id; })) PJ.list.unshift({ id: id, name: nm, upd: Date.now() }); PJ.cur = id; localStorage.setItem("zochiku-projects-v1", JSON.stringify(PJ));
        loadProject(id); try { var kb = document.getElementById("kindBox"); if (kb) kb.remove(); document.getElementById("modal").hidden = true; } catch(e){}
        try { if (typeof go === "function") go(S.edges ? 2 : 1); } catch(e){}
        begin(room, false, "お客さん", COLS[0]); W.lastV = h.v || 0; W.sentStr = h.data; W.baseJson = sigOf(liveJson());
        setTimeout(function(){ startNear1067(0); }, 900); say((hostName || "伍星住建") + "さんの家に入りました。動くと、相手にも見えます");
      });
    }).catch(function(){ say("一緒に歩く部屋につながりませんでした（電波を確かめてください）"); });
  }
  function fromHash(){
    var m = String(location.hash || "").match(/#w843=([a-z0-9]{20,40})(?:&n=([^&]*))?/); if (!m) return;
    try { window.__w843join = Date.now(); } catch(e){}   /* CAD-904：リンクで入る印（前回の現場に戻さない） */
    try { history.replaceState(null, "", location.pathname + location.search); } catch(e){}
    var hn = ""; try { hn = decodeURIComponent(m[2] || ""); } catch(e){}
    try { var kb = document.getElementById("kindBox"); if (kb) kb.remove(); } catch(e){}
    join(m[1], hn);
  }
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("load", function(){ setTimeout(fromHash, 1200); });
  if (document.readyState === "complete") setTimeout(fromHash, 1200);
  window.addEventListener("pagehide", function(){ if (W) try { fetch(db() + "/walk/" + W.room + "/peers/" + W.me + ".json", { method: "DELETE", keepalive: true }); } catch(e){} });
  window.WALK843 = { v: 1, host: host, join: join, stop: function(){ stop(); }, on: function(){ return !!W; }, state: function(){ return W ? { room: W.room, me: W.me, host: W.host, others: (W.others || []).map(function(q){ return { n: q.n, x: q.x, y: q.y }; }), lastV: W.lastV, err: W.err || 0, applying: !!W.applying, sent: (W.sentStr || "").length } : null; }, link: function(){ return W ? linkOf() : null; } };
})();
