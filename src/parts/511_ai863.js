
/* CAD-863（翔伍 12/1「俺専用にAIボタン」）：Claudeの中（Claude版）でだけ出る［AI］。言葉で頼むと、AIがアプリの中を直接操作して答える。
   ・AIが何かする前に毎回、家のデータ（S）の控えを取る。［AIの前に戻す］で元に戻る。
   ・GitHub版（お客さん・販売用）では window.claude が無いので、何もしない。 */
(function(){
  if (!window.claude || !window.claude.use) return;
  var SMP = null, LOG = [], BAK = [], busy = false, el = null, SPK = false, T0 = 0, TICK = 0, UNREAD = false, F = null;   /* CAD-873：T0 考え始め、UNREAD 閉じている間に来た返事、F 浮きボタン */ try { SPK = localStorage.getItem("ai864spk") === "1"; } catch(e){}
  function say864(t){ /* CAD-864：iPhoneに元からある読み上げで、AIの返事を声で読む */ try { if (!SPK || !window.speechSynthesis) return; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(String(t).replace(/[{}\[\]"]/g, " ").slice(0, 600)); u.lang = "ja-JP"; u.rate = 1.05; var vs = speechSynthesis.getVoices() || [], v = vs.filter(function(x){ return /^ja/i.test(x.lang); })[0]; if (v) u.voice = v; u.onerror = function(){ addMsg("w", "この画面では読み上げが使えないようです"); }; speechSynthesis.resume(); speechSynthesis.speak(u); setTimeout(function(){ try { if (!speechSynthesis.speaking && !speechSynthesis.pending) addMsg("w", "読み上げが鳴りませんでした（この画面では使えない可能性があります）"); } catch(e){} }, 2500); } catch(e){} }
  var MAP = [
    "あなたは大工の翔伍さん専用のアシスタント。今開いているアプリ『見積即答CAD』（住宅リフォームの図面と見積）を、道具を使って直接操作する。返事は日本語で短く。",
    "道具：read_house（今の家の一覧：部屋・壁・ドア窓・物。名札つき）、run_js（アプリの中でJavaScriptを動かす。最後の式の値か return の値が返る）、estimate（見積の合計と主な行）。",
    "アプリの中の主な物（run_js から使える）：",
    "・S：今の階の家のデータ。S.edges 外周（d:R/L/U/D/A, v:mm）、S.sashes ドア・窓（cat種類, name, w幅mm, h高さmm, host{t:'e'外周|'p'間仕切り, i番号}, pos 壁の始まりからの位置mm, drawn）、S.parts2D 間仕切り、S.fx 壁に付く物、S.lights 照明、S.fl 階の一覧、S.fi 今の階、S.ch 天井高。",
    "・MADO.read()：名札つきの一覧（読むだけ）。MADO.write([{op:'set'|'add'|'remove', id:'名札', ...}])：名札で指して動かす・消す・置く。通らない時は {ok:false, why} が返る。成功すると保存と画面の更新まで自動。できるだけこちらを使う。",
    "・S を直接書き換えた時は、必ず最後に save(); drawPlan(); を呼ぶ。",
    "・calc()：見積の計算（rows, mitsu 見積金額, genka 原価）。EST721.open() 見積画面、SPEC730.open() 仕様画面、CATV849.open() カタログ、CATV849.openFile('lixil/ridea-h.json') その商品、toast('文') 画面に一言。",
    "・カタログ：find_catalog で言葉から商品を探す（ファイル名・分類・メーカー・シリーズ）。CATV849.openFile('ファイル名') でその商品を開く、CATV849.open() カタログの最初、CATV849.close() 閉じる。",
    "・見積：EST721.open() / EST721.close()、EST721._rows()（[工事, 名前, 金額, 場所] の一覧）、EST721._groups()（工事ごとの [名前, 行数, 金額]）。仕様：SPEC730.open() / close()。室内（立体）：RITTAI.open() / close()、RITTAI.me()（今立っている所）。図面へ戻る：go(2)。",
    "・今の画面（毎回「今の画面：」で知らせる）に合わせて答える。画面の中身を知りたい時は read_screen。「見積見せて」のような頼みは、開く関数を呼んで終わり。",
    "決まり：1) まず read_house か run_js で今の状態を確かめてから変える。2) 寸法はmm。3) 家を丸ごと消す・現場を消す・保存の一覧を消す事はしない。4) できない事・分からない事は正直に言い、手でやる時の押す場所を教える。5) 変えたら、何をどう変えたかを1〜3行で言う（数字つき）。6) 外のサイトには通信しない。"
  ].join("\n");
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cut(v, n){ var t; try { t = typeof v === "string" ? v : JSON.stringify(v); } catch(e){ t = String(v); } if (t == null) t = "undefined"; return t.length > n ? t.slice(0, n) + "…（長いので省略）" : t; }
  function snap(){ try { BAK.push(JSON.stringify(S)); if (BAK.length > 8) BAK.shift(); } catch(e){} }
  function redraw(){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { window.dispatchEvent(new CustomEvent("mado-change", { detail: { src: "ai863" } })); } catch(e){} }
  var TOOLS = [
    { name: "read_house", description: "今の家の一覧（部屋・壁・ドア窓・物、名札つき）を返す。読むだけ。", inputSchema: { type: "object", properties: {} },
      execute: function(){ try { if (window.MADO && MADO.ready && MADO.ready()) return cut(MADO.read(), 14000); } catch(e){} return cut({ edges: S.edges, sashes: S.sashes, parts2D: S.parts2D, fx: S.fx, lights: S.lights, ch: S.ch, fi: S.fi }, 14000); } },
    { name: "run_js", description: "アプリの中でJavaScriptを動かす。値を返したい時は return を書く。await も使える。", inputSchema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
      execute: async function(inp){ var code = String(inp && inp.code || ""); if (/localStorage\.clear|indexedDB\.deleteDatabase|location\.(href|replace|reload)/.test(code)) throw new Error("その操作はできません"); var AF = Object.getPrototypeOf(async function(){}).constructor; var r = await (new AF(code))(); redraw(); return cut(r === undefined ? "（終わりました）" : r, 6000); } },
    { name: "estimate", description: "今の見積の合計と主な行を返す。", inputSchema: { type: "object", properties: {} },
      execute: function(){ var r = calc(); return cut({ 見積金額: r.mitsu, 原価: r.genka, 行: (r.rows || []).filter(function(x){ return x && x.name; }).slice(0, 60).map(function(x){ return [x.grp, x.name, x.qty, x.unit, x.price, x.amt]; }) }, 9000); } }
  ];
  function prog(k){   /* CAD-873：AIが道具を使うたびに、何をしているかを1行出す（同じ事が続く時は回数だけ増やす） */
    var t = ({ read_house: "家の中を見ています", estimate: "見積を計算しています", run_js: "アプリを操作しています", read_screen: "画面を読んでいます", find_catalog: "カタログを探しています" })[k]; if (!t) return;
    var o = LOG[LOG.length - 1]; if (o && o.k === "w" && o.p === k){ o.c = (o.c || 1) + 1; o.t = t + "…（" + o.c + "回目）"; draw(); return; }
    LOG.push({ k: "w", t: t + "…", p: k }); if (LOG.length > 40) LOG.shift(); draw();
  }
  TOOLS.push(
    { name: "read_screen", description: "今いちばん手前に出ている画面で見えている文字を返す（最大6000字）。読むだけ。", inputSchema: { type: "object", properties: {} },
      execute: function(){ var top = document.body; try { var ks = [].filter.call(document.body.children, function(e){ if (e.id === "ai863p" || e.id === "ai873f") return false; var c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== "none" && c.visibility !== "hidden" && (c.position === "fixed" || c.position === "absolute") && r.width > innerWidth * 0.6 && r.height > innerHeight * 0.4; }); if (ks.length) top = ks[ks.length - 1]; } catch(e){} return cut((top.innerText || "").replace(/\n{3,}/g, "\n\n"), 6000); } },
    { name: "find_catalog", description: "カタログの商品を言葉で探す（例：サザナ 1616／TOTO トイレ／室内ドア 大建）。最大30件、[ファイル名, 分類, メーカー, シリーズ] を返す。", inputSchema: { type: "object", properties: { q: { type: "string" } }, required: ["q"] },
      execute: async function(inp){ var ws = String(inp && inp.q || "").toLowerCase().split(/[\s　]+/).filter(Boolean), L = []; try { L = await CAT705.loadIndex(); } catch(e){ return "カタログの一覧を読めませんでした"; }
        var nm = function(m){ try { return CAT705.h849 && CAT705.h849() ? CAT705.h849().mkName(m) : m; } catch(e){ return m; } };
        var hit = (L || []).filter(function(e){ var t = (JSON.stringify(e) + " " + nm(e.maker)).toLowerCase(); return ws.every(function(w){ return t.indexOf(w) >= 0; }); }).slice(0, 30).map(function(e){ return [e.file, e.group, nm(e.maker), e.seriesName || e.series || ""]; });
        return cut(hit.length ? hit : "見つかりませんでした（言葉を変えてもう一度）", 6000); } }
  );
  TOOLS.forEach(function(t){ var ex = t.execute; t.execute = function(inp){ prog(t.name); return ex(inp); }; });
  function css(){
    if (document.getElementById("ai863css")) return; var st = document.createElement("style"); st.id = "ai863css";
    st.textContent = "#ai863btn{flex:0 0 auto;height:58px;min-width:58px;padding:0 10px;border-radius:12px;border:2px solid #2563EB;background:#fff;color:#2563EB;font:inherit;font-weight:900;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;margin-right:auto}#ai863btn small{font-size:11px;font-weight:800}"
      + "#ai863p{position:fixed;left:0;right:0;bottom:0;z-index:2147483600;background:#fff;border-top:1px solid #DCE3EB;border-radius:16px 16px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.15);display:flex;flex-direction:column;max-height:62vh;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);color:#18202A;font-family:inherit}"
      + "#ai863p .lg{overflow:auto;flex:1 1 auto;min-height:60px;font-size:15px;line-height:1.55}#ai863p .m{margin:6px 0;padding:8px 10px;border-radius:10px;white-space:pre-wrap;word-break:break-word}#ai863p .u{background:#E6EFFA;margin-left:30px}#ai863p .a{background:#F4F6F8;margin-right:30px}#ai863p .w{color:#5B6673;font-size:13px}"
      + "#ai863p .hd{display:flex;align-items:center;gap:8px;margin:-2px 0 6px}#ai863p .hd b{font-size:17px;color:#2563EB}#ai863p .hd span{flex:1;font-size:12px;color:#5B6673}#ai863p .hd .x{width:44px;height:44px;border-radius:12px;border:1px solid #CBD3DC;background:#fff;font-size:22px;line-height:1;color:#18202A}"
      + "#ai863p .th .dt i{font-style:normal;animation:ai873d 1.2s infinite}#ai863p .th .dt i:nth-child(2){animation-delay:.2s}#ai863p .th .dt i:nth-child(3){animation-delay:.4s}@keyframes ai873d{0%,100%{opacity:.15}50%{opacity:1}}"
      + "#ai863btn,#ai873f{position:relative}#ai863btn .rd,#ai873f .rd{position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#E5484D;border:2px solid #fff}"
      + "#ai873f{position:fixed;z-index:2147483550;width:56px;height:56px;border-radius:50%;border:2px solid #2563EB;background:#fff;color:#2563EB;font:inherit;font-weight:900;font-size:17px;line-height:1.05;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,.22);touch-action:none;-webkit-user-select:none;user-select:none;padding:0}#ai873f small{font-size:10px;font-weight:800}"
      + "#ai863p textarea{width:100%;min-height:52px;font:inherit;font-size:16px;padding:8px 10px;border:1px solid #CBD3DC;border-radius:10px;resize:none}#ai863p .bt{display:flex;gap:8px;margin-top:8px}#ai863p .bt button{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font:inherit;font-size:15px;font-weight:800;color:#18202A}#ai863p .bt .go{background:#2563EB;border-color:#2563EB;color:#fff;flex:1}";
    document.head.appendChild(st);
  }
  function addMsg(k, t){ LOG.push({ k: k, t: t }); if (LOG.length > 40) LOG.shift(); draw(); }
  function draw(){
    if (!el) return; var lg = el.querySelector(".lg");
    lg.innerHTML = LOG.length ? LOG.map(function(m){ return '<div class="m ' + m.k + '">' + esc(m.t) + "</div>"; }).join("") : '<div class="m w">例：「洋室②の窓を1690にして右に寄せて」「今の見積いくら？一番高いのは？」「LDKの床をフローリングにして」</div>';
    if (busy){ var th = document.createElement("div"); th.className = "m w th"; th.textContent = "考え中 " + Math.max(0, Math.round((Date.now() - T0) / 1000)) + "秒 "; th.insertAdjacentHTML("beforeend", '<span class="dt"><i>●</i><i>●</i><i>●</i></span>'); lg.appendChild(th); }   /* CAD-873：考えている間は動く印と秒数 */
    lg.scrollTop = lg.scrollHeight;
    el.querySelector(".ud").disabled = !BAK.length || busy; el.querySelector(".go").disabled = busy; el.querySelector(".go").textContent = busy ? "考え中…" : "頼む"; var sb = el.querySelector(".sp"); if (sb){ sb.textContent = SPK ? "読み上げ 入" : "読み上げ 切"; sb.style.borderColor = SPK ? "#2563EB" : ""; sb.style.color = SPK ? "#2563EB" : ""; }
  }
  function open(){
    css(); UNREAD = false; mark(); if (el){ el.style.display = ""; draw(); return; }
    el = document.createElement("div"); el.id = "ai863p";
    el.innerHTML = '<div class="hd"><b>AI</b><span>閉じても裏で続けます。返事が来たらお知らせします</span><button type="button" class="cl x" aria-label="閉じる">✕</button></div><div class="lg"></div><textarea placeholder="AIに頼む事を書く（キーボードの🎤で話してもOK）"></textarea><div class="bt"><button type="button" class="go">頼む</button><button type="button" class="ud">AIの前に戻す</button>' + (window.speechSynthesis ? '<button type="button" class="sp">読み上げ</button>' : "") + '</div>';
    document.body.appendChild(el);
    el.querySelector(".cl").onclick = function(){ el.style.display = "none"; mark(); try { speechSynthesis.cancel(); } catch(e){} };   /* CAD-866：hidden は見た目の display に負けるので、display で閉じる */
    el.querySelector(".sp").onclick = function(){ SPK = !SPK; try { localStorage.setItem("ai864spk", SPK ? "1" : ""); } catch(e){} if (!SPK){ try { speechSynthesis.cancel(); } catch(e){} } else say864("読み上げを入れました"); draw(); };
    el.querySelector(".go").onclick = send;
    el.querySelector(".ud").onclick = function(){ var b = BAK.pop(); if (!b) return; try { S = JSON.parse(b); if (typeof save === "function") save(); redraw(); addMsg("w", "AIが変える前に戻しました"); } catch(e){ addMsg("w", "戻せませんでした"); } };
    draw();
  }
  async function send(){
    if (busy || !el) return; var ta = el.querySelector("textarea"), q = ta.value.trim(); if (!q) return;
    if (!SMP){ addMsg("w", "AIが使えません（Claudeのアプリの中で開いてください）"); return; }
    ta.value = ""; addMsg("u", q); snap(); busy = true; T0 = Date.now(); clearInterval(TICK); TICK = setInterval(function(){ if (busy) draw(); }, 1000); mark(); draw();
    var hist = LOG.filter(function(m){ return m.k === "u" || m.k === "a"; }).slice(-8).map(function(m){ return { role: m.k === "u" ? "user" : "assistant", content: m.t }; });
    if (hist.length && hist[0].role !== "user") hist.shift();
    var nowS = ""; try { nowS = window.CAD873 ? CAD873.name() : ""; } catch(e){} hist[0] = { role: "user", content: MAP + "\n今の画面：" + (nowS || "不明") + "\n\n---\n" + hist[0].content };   /* CAD-873：今どの画面か */
    var before = BAK[BAK.length - 1];
    try {
      var live = null;   /* CAD-873：返事は書いている途中から出す（onText の text は全文） */
      var r = await SMP(hist, { tools: TOOLS, modelTier: "complex", cache: false, onText: function(o){ var t = o && o.text; if (!t || t === "Thinking...") return; if (!live || LOG.indexOf(live) < 0){ live = { k: "a", t: t }; LOG.push(live); if (LOG.length > 40) LOG.shift(); } else live.t = t; draw(); } });
      var fin = (r && r.text) || (live && live.t) || "（返事がありませんでした）";
      if (live && LOG.indexOf(live) >= 0){ live.t = fin; draw(); } else addMsg("a", fin); say864(fin);
    } catch(e){
      addMsg("w", e && e.code === "rate_limited" ? "今は混んでいます。少し待ってから" : e && e.code === "not_granted" ? "AIを使う許可がありません" : "うまくいきませんでした：" + ((e && e.message) || e));
    } finally {
      try { if (before === JSON.stringify(S)) BAK.pop(); } catch(e){}   /* 何も変わらなかった時は控えを捨てる */
      busy = false; clearInterval(TICK);
      if (!el || el.style.display === "none"){ UNREAD = true; try { toast("AIの返事が来ました（AIボタンで見る）"); } catch(e){} }   /* CAD-873：閉じている間に終わったら知らせる */
      mark(); draw();
    }
  }
  function mark(){   /* CAD-873：ボタンの字（考え中）と赤い印（返事あり）をそろえる */
    [document.getElementById("ai863btn"), F].forEach(function(b){ if (!b) return;
      var sm = b.querySelector("small"); if (sm) sm.textContent = busy ? "考え中" : "頼む";
      var rd = b.querySelector(".rd"); if (UNREAD && !rd){ rd = document.createElement("span"); rd.className = "rd"; b.appendChild(rd); } else if (!UNREAD && rd) rd.remove(); });
  }
  function fbtn(){   /* CAD-873：図面以外の画面（室内・カタログ・見積・仕様など）では、iPhoneの AssistiveTouch のような浮きボタン。引っぱって好きな所へ動かせる */
    if (F) return F; css(); F = document.createElement("button"); F.type = "button"; F.id = "ai873f"; F.innerHTML = "AI<small>頼む</small>";
    var sx = 0, sy = 0, ox = 0, oy = 0, dn = false, mv = false;
    function place(x, y){ x = Math.max(4, Math.min(innerWidth - 60, x)); y = Math.max(4, Math.min(innerHeight - 60, y)); F.style.left = x + "px"; F.style.top = y + "px"; }
    F.addEventListener("pointerdown", function(e){ dn = true; mv = false; sx = e.clientX; sy = e.clientY; var r = F.getBoundingClientRect(); ox = r.left; oy = r.top; try { F.setPointerCapture(e.pointerId); } catch(x){} e.stopPropagation(); });
    F.addEventListener("pointermove", function(e){ if (!dn) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!mv && Math.hypot(dx, dy) < 8) return; mv = true; place(ox + dx, oy + dy); e.preventDefault(); e.stopPropagation(); });
    F.addEventListener("pointerup", function(e){ if (!dn) return; dn = false; e.stopPropagation(); if (mv){ var r = F.getBoundingClientRect(); try { localStorage.setItem("ai873pos", JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch(x){} } else open(); });
    F.addEventListener("pointercancel", function(){ dn = false; });
    F.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
    document.body.appendChild(F);
    var p = null; try { p = JSON.parse(localStorage.getItem("ai873pos") || "null"); } catch(x){} if (p && isFinite(p.x) && isFinite(p.y)) place(p.x, p.y); else place(innerWidth - 66, Math.round(innerHeight * 0.45));
    window.addEventListener("resize", function(){ var r = F.getBoundingClientRect(); place(r.left, r.top); });
    mark(); return F;
  }
  function btn(){
    var row = document.getElementById("pin855row"), k = ""; try { k = window.CAD873 ? CAD873.where() : ""; } catch(e){}
    var plan = !!(row && row.parentNode && row.offsetParent && row.getBoundingClientRect().height > 0) && (k === "s2" || k === "");
    if (row && row.parentNode){
      var b = document.getElementById("ai863btn");
      if (!b){ css(); b = document.createElement("button"); b.type = "button"; b.id = "ai863btn"; b.innerHTML = "AI<small>頼む</small>"; b.onclick = function(e){ e.stopPropagation(); open(); }; mark(); }
      if (b.parentNode !== row.parentNode || b.nextSibling !== row) row.parentNode.insertBefore(b, row);
    }
    var f = fbtn(), show = !plan && !(el && el.style.display !== "none");
    if ((f.style.display !== "none") !== show) f.style.display = show ? "" : "none";
  }
  window.claude.use("sample").then(function(s){ if (!s) return; SMP = s; setInterval(btn, 800); btn(); }).catch(function(){});
  window.AI863 = { open: open };
})();
