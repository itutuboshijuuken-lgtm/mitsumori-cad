  /* ===== 5. 画面枠（この中だけで動く） ===== */
  function loadThree(){
    if (window.THREE){ T = window.THREE; return Promise.resolve(true); }
    if (threeP) return threeP;
    threeP = new Promise(function(res){
      setTimeout(function(){
        try {
          var bin = atob(document.getElementById("threeSrc254").textContent.replace(/\s+/g, "")), by = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
          var sc = document.createElement("script"); sc.textContent = new TextDecoder("utf-8").decode(by); document.head.appendChild(sc);
          T = window.THREE || null;
        } catch(e){ warn("three.js を読めませんでした", e); T = null; }
        if (!T) threeP = null;
        res(!!T);
      }, 30);
    });
    return threeP;
  }
  function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  var BTN = "min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);color:var(--ink,#18202A);font:inherit;font-size:14px;font-weight:700;flex:0 0 auto;white-space:nowrap";
  var PAD = "position:absolute;width:104px;height:104px;border-radius:50%;background:rgba(20,23,28,.30);border:2px solid rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.25);touch-action:none;display:none";
  var KNOB = "position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.95);box-shadow:0 1px 4px rgba(0,0,0,.35);pointer-events:none";
  var JCAP = "position:absolute;left:0;right:0;bottom:-20px;text-align:center;font-size:11px;font-weight:800;color:#fff;text-shadow:0 0 4px rgba(0,0,0,.8),0 0 2px rgba(0,0,0,.8);pointer-events:none";
  function frame(){
    if (V) return V;
    var box = el("div", "position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;background:var(--bg,#F7F9FC);color:var(--ink,#18202A);font-size:14px;line-height:1.4;-webkit-user-select:none;user-select:none");
    box.id = "rittaiRoot";
    var topW = el("div", "display:flex;gap:6px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 6px) 8px 6px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#DCE3EB)");   /* CAD-940（L3）：左に 1F／2F（動かない）、右に部屋の列（横に流れる） */
    var fls = el("div", "display:flex;gap:4px;flex:0 0 auto;padding-right:6px;border-right:1px solid var(--line,#DCE3EB)"); fls.id = "rittaiFls";
    var top = el("div", "display:flex;gap:6px;align-items:center;overflow-x:auto;flex:1;min-width:0;scroll-snap-type:x mandatory"); top.id = "rittaiTop";   /* CAD-996（翔伍 12/08 赤丸）：部屋のボタンが左の端で半分切れて止まり、空っぽのボタンに見えていた→止まる時はボタンの頭にそろえる */
    if (!document.getElementById("rittaiTopCss")){ var cs995 = document.createElement("style"); cs995.id = "rittaiTopCss"; cs995.textContent = "#rittaiTop>*{scroll-snap-align:start}"; document.head.appendChild(cs995); }
    topW.appendChild(fls); topW.appendChild(top);
    var mid = el("div", "flex:1;min-height:0;position:relative;background:#e9eef2;overflow:hidden");
    var cvs = el("canvas", "position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none");
    var msg = el("div", "position:absolute;left:16px;right:16px;top:38%;text-align:center;white-space:pre-line;font-size:15px;font-weight:700;pointer-events:none;text-shadow:0 0 6px #fff,0 0 6px #fff,0 0 3px #fff");
    var map = el("canvas", "position:absolute;right:8px;top:8px;border-radius:10px;box-shadow:0 1px 6px rgba(0,0,0,.28);background:rgba(255,255,255,.95);touch-action:none;display:none");
    var joyL = el("div", PAD + ";left:14px;bottom:32px"), joyR = el("div", PAD + ";right:14px;bottom:32px");
    joyL.id = "rittaiJoyL"; joyR.id = "rittaiJoyR"; map.id = "rittaiMap";
    joyL.appendChild(el("i", KNOB)); joyL.appendChild(el("b", JCAP, "歩く")); joyR.appendChild(el("i", KNOB)); joyR.appendChild(el("b", JCAP, "向き"));
    var sheet = el("div", "position:absolute;left:8px;right:8px;bottom:8px;display:none;flex-direction:column;gap:10px;padding:12px;border-radius:14px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 18px rgba(0,0,0,.22);max-height:calc(100% - 16px);overflow-y:auto;box-sizing:border-box");
    sheet.id = "rittaiSheet";
    var bot = el("div", "padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 6px);background:var(--panel,#fff);border-top:1px solid var(--line,#DCE3EB)");
    var row = el("div", "display:flex;gap:6px;align-items:center;justify-content:space-between;overflow-x:auto"), BB = BTN + ";padding:0 10px";
    var bClose = el("button", BB, "とじる"), bPlan = el("button", BB, "図面"), bView = el("button", BB, "上から"), bHome = el("button", BB + ";line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center", "見積もり"), bSet = el("button", BB, "設定");
    /* CAD-1039（翔伍 12/09「閉じると図面ってなんか違うん？同じなら閉じる消して、戻ると進むボタン平面図と同じ形で置いて。ゴールドのやつ」）：
       ［とじる］と［図面］はどちらも図面へ戻るので［とじる］は出さない。代わりに図面と同じ絵の札の［戻す］［進める］を左に（図面と同じ並び・同じ働き＝本体の戻す・進める） */
    var bUndo = el("button", ""), bRedo = el("button", ""); bUndo.id = "rUndo1039"; bRedo.id = "rRedo1039"; bUndo.setAttribute("aria-label", "戻す"); bRedo.setAttribute("aria-label", "進める");
    var ur1039 = function(id){ var b0 = document.getElementById(id); if (!b0 || b0.disabled){ say(id === "undoBtn" ? "戻せる物はありません" : "進める物はありません", 1500); return; } try { b0.click(); } catch(e){} try { window.RITTAI.sync(); } catch(e){} urSt1039(); };
    bUndo.onclick = function(){ sheetShow(false); ur1039("undoBtn"); }; bRedo.onclick = function(){ sheetShow(false); ur1039("redoBtn"); };
    var ur1092 = el("div", ""); ur1092.id = "ur1092r"; ur1092.className = "ur1092";   /* CAD-1092：戻す・進めるは図面と同じく左上に小さく（下の列から外す） */
    [bUndo, bRedo].forEach(function(b){ b.type = "button"; ur1092.appendChild(b); });
    [bPlan, bView, bHome, bSet].forEach(function(b){ b.type = "button"; row.appendChild(b); });
    bClose.onclick = close; bPlan.onclick = toPlan;
    bView.onclick = function(){ sheetShow(false); setView(VIEW === "top" ? "eye" : "top", -1); };
    bHome.onclick = function(){ sheetShow(false); est919Open(); };   /* CAD-919：［入り口へ戻る］→［見積もり］（翔伍 12/05）。部屋へは上の部屋の列・小さい図面で移れる */
    bSet.onclick = function(){ sheetShow(sheet.style.display === "none"); };
    var lens = el("div", "position:absolute;left:8px;top:8px;display:flex;gap:6px;padding:4px;border-radius:999px;background:rgba(20,20,20,.35);z-index:2");   /* CAD-817：iPhone のカメラと同じ［.5］［1×］ */
    [["0.5", ".5"], ["1", "1×"]].forEach(function(q){ var b = el("button", "width:38px;height:38px;border-radius:50%;border:0;background:rgba(20,20,20,.55);color:#fff;font:800 13px/1 system-ui,sans-serif;padding:0;touch-action:manipulation", q[1]); b.type = "button"; b.dataset.l = q[0]; b.setAttribute("aria-label", q[0] === "1" ? "ふつうの見え方" : "広角"); b.addEventListener("pointerdown", function(e){ e.stopPropagation(); }); b.onclick = function(e){ e.stopPropagation(); setLens(q[0]); }; lens.appendChild(b); });
    mid.appendChild(cvs); mid.appendChild(msg); mid.appendChild(map); mid.appendChild(joyL); mid.appendChild(joyR); mid.appendChild(lens); mid.appendChild(ur1092); mid.appendChild(sheet); bot.appendChild(row);
    var kt = el("div", "display:flex;gap:3px;padding:5px 6px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#DCE3EB);touch-action:none;flex:0 0 auto"); kt.id = "rittaiKt980";   /* CAD-980：工程のつまみ（図面の外の段に置く。図面に被せない） */
    box.appendChild(topW); box.appendChild(kt); box.appendChild(mid); box.appendChild(bot); document.body.appendChild(box);
    V = { kt: kt, fls: fls, flsSig: null, lens: lens, box: box, top: top, mid: mid, bot: bot, row: row, bSet: bSet, cvs: cvs, msg: msg, map: map, joyL: joyL, joyR: joyR, sheet: sheet, bPlan: bPlan, bView: bView, bHome: bHome, open: false, chip: Object.create(null), chipSig: null, chipCur: null, mapK: null };
    bind(cvs); bindMap(map); JL = bindJoy(joyL); JR = bindJoy(joyR); nearJoy(mid);
    try { if (window.ResizeObserver) new window.ResizeObserver(function(){ if (V && V.open && R && (V.mid.clientWidth !== RSW || V.mid.clientHeight !== RSH)){ resize(); renderNow(); } }).observe(mid); } catch(e){}   /* 下に帯が入って絵の場所が縮んだ時など */
    cvs.addEventListener("webglcontextrestored", function(){ try { if (R){ R.shadowMap.needsUpdate = true; ask(); } } catch(e){} });   /* 描く仕組みが戻った時は、描き直す */
    return V;
  }
  function urSt1039(){ [["rUndo1039", "undoBtn"], ["rRedo1039", "redoBtn"]].forEach(function(q){ var a = document.getElementById(q[0]), b0 = document.getElementById(q[1]); if (a) a.classList.toggle("off1039", !b0 || !!b0.disabled); }); }
  setInterval(function(){ try { if (V && V.open) urSt1039(); } catch(e){} }, 600);   /* CAD-1039：戻せない時は札をうすく */
  var SAYL942 = 0;   /* CAD-942：案内（3秒）の間は、ほかの知らせで上書きしない */
  function say(t, ms, lock){ if (!V) return; if (!lock && SAYL942 > Date.now()) return; if (lock) SAYL942 = Date.now() + (ms || 0); clearTimeout(tmSay); V.msg.textContent = t || ""; if (t && ms) tmSay = setTimeout(function(){ if (V) V.msg.textContent = ""; }, ms); }
  function keep(name, val){ try { window.WALK2.set(name, val); } catch(e){} }
  function hasGhost(){ return !!(MODEL && (MODEL.n.ghosts || MODEL.units.some(function(u){ return u.sig.indexOf('"gone":1') >= 0 || u.sig.indexOf('"state":"remove"') >= 0; }))); }
  function speedText(){ return BENCH ? "速さ（1コマ）　きれい " + BENCH.hq.toFixed(1) + "ms／軽い " + BENCH.lt.toFixed(1) + "ms" + (QAUTO ? "（この端末は自動で「軽い」）" : "") : ""; }
  function labels(){
    if (!V) return;
    V.bView.textContent = VIEW === "top" ? "目線" : "上から";
    try { if (window.ROOF973 && ROOF973.ui3d) ROOF973.ui3d(V.mid, VIEW); } catch(e){}   /* CAD-973：［屋根をのせる／はずす］（上から見る時だけ） */
    try { var rb980 = document.getElementById("roof973b"); if (rb980 && (STEP980 < 5 || sotoOn())) rb980.style.display = "none"; } catch(e){}   /* CAD-1091：外の見え方の間は、屋根はいつものせる（ボタンは出さない） */   /* CAD-980：屋根の工程より前は、屋根はまだ無い */
    est919Btn();
    V.bPlan.style.display = (window.ZUMEN && typeof window.ZUMEN.open === "function") ? "" : "none";
    joyShow(); if (V.sheet.style.display !== "none") sheetDraw();
  }
  function joyShow(){ if (!V) return; var on = (CTL === "stick" || !!SQ) && VIEW === "eye" && !!MODEL; V.joyL.style.display = on ? "block" : "none"; V.joyR.style.display = (on && (SHOWR || !!SQ)) ? "block" : "none"; }
  function seg(title, opts, cur, pick){
    var w = el("div", "display:flex;align-items:center;gap:8px"), g = el("div", "display:flex;flex:1;gap:6px;min-width:0");
    w.appendChild(el("div", "flex:0 0 76px;font-size:13px;font-weight:700;color:var(--sub,#5B6673)", title));
    opts.forEach(function(o){
      var on = o[0] === cur, b = el("button", "flex:1;min-width:0;min-height:44px;padding:0 4px;border-radius:10px;font:inherit;font-size:14px;font-weight:700;border:1px solid " + (on ? "var(--ai,#2563B0)" : "var(--line,#DCE3EB)") + ";background:" + (on ? "var(--ai,#2563B0)" : "var(--panel,#fff)") + ";color:" + (on ? "#fff" : "var(--ink,#18202A)"), o[1]);
      b.type = "button"; b.setAttribute("data-v", String(o[0])); b.setAttribute("aria-pressed", String(on)); b.setAttribute("data-on1168", on ? "2" : "0");   /* CAD-1168：白い地の決まりで青が消えるので、選んでいる印を付ける */ b.onclick = function(){ pick(o[0]); sheetDraw(); }; g.appendChild(b);
    });
    w.appendChild(g); return w;
  }
  function sheetDraw(){
    if (!V) return; var s = V.sheet; s.textContent = "";
    var hd = el("div", "display:flex;align-items:center;justify-content:space-between"), x = el("button", BTN, "とじる"); x.type = "button"; x.onclick = function(){ sheetShow(false); };
    hd.appendChild(el("div", "font-size:15px;font-weight:800", "設定")); hd.appendChild(x); s.appendChild(hd);
    s.appendChild(seg("歩き方", [["foot", "足あと"], ["stick", "コントローラー"]], CTL, setCtl));
    if (CTL === "stick") s.appendChild(seg("向きの丸", [[1, "出す"], [0, "しまう"]], SHOWR ? 1 : 0, function(v){ SHOWR = !!v; keep("jr", v ? 1 : 0); joyShow(); }));
    s.appendChild(seg("足あと", [[1, "出す"], [0, "消す"]], SHOWF ? 1 : 0, function(v){ SHOWF = !!v; keep("ft", v ? 1 : 0); footBuild(); ask(); }));
    s.appendChild(seg("画質", [["hq", "きれい"], ["lt", "軽い"]], QUAL, function(v){ setQual(v, true); }));
    if (window.PEN1048){ s.appendChild(seg("道具の手", [[1, "出す"], [0, "出さない"]], PEN1048.on() ? 1 : 0, function(v){ PEN1048.set("off", v ? 0 : 1); return v; })); s.appendChild(seg("利き手", [[0, "右手"], [1, "左手"]], PEN1048.left() ? 1 : 0, function(v){ PEN1048.set("left", v ? 1 : 0); return v; })); }   /* CAD-1053：図面で道具を持った時に、隅に出る手 */
    if (window.SND1047) s.appendChild(seg("音", [[1, "鳴らす"], [0, "消す"]], SND1047.on() ? 1 : 0, function(v){ SND1047.set(!!v); if (v) SND1047.play("put"); return v; }));   /* CAD-1047：置いた・消した・決めた時の音 */
    if (MODEL && MODEL.doma) s.appendChild(seg("土間の段", [[0, "なし"], [110, "110"], [150, "150"], [180, "180"], [300, "300"]], dhGet(), setDh));
    if (hasGhost()) s.appendChild(seg("撤去の印", [[1, "入"], [0, "切"]], mat("ghost").visible ? 1 : 0, function(v){ mat("ghost").visible = !!v; ask(); }));
    s.appendChild(el("div", "font-size:12px;line-height:1.5;color:var(--sub,#5B6673)", CTL === "stick" ? "左の丸で歩く、右の丸か画面をなぞって見回します。足あとと小さい図面も使えます。" : "床の足あとをタップすると、そこへ歩きます。画面をなぞると見回せます。"));
    var sp = speedText(); if (sp) s.appendChild(el("div", "font-size:11px;color:var(--sub,#5B6673);font-variant-numeric:tabular-nums", sp));
  }
  function setDh(v){ if (!fin(v) || v < 0 || v > 600) return dhGet(); keep("dh", Math.round(v)); var r = sync(); if (r.ok && !r.empty) afterSync(); ask(); return dhGet(); }   /* 土間の下がり（mm）を替える */
  function sheetShow(on){ if (!V) return; if (on){ sheetDraw(); V.sheet.style.display = "flex"; } else V.sheet.style.display = "none"; }
  function setCtl(v){ CTL = v === "stick" ? "stick" : "foot"; keep("ctl", CTL); joyShow(); return CTL; }
  /* CAD-940（L3・翔伍の実機テスト）：部屋の列の左に、平面図と同じ「1F」「2F」を動かないで置く。押すとその階へ（その場所に部屋が無ければ、その階の最初の部屋へ） */
  function flBar940(){
    if (!V || !V.fls) return;
    var L = (typeof S !== "undefined" && S && Array.isArray(S.fl) && S.fl.length) ? S.fl : [{ name: "1階" }], cur = MODEL ? (MODEL.fi || 0) : ((typeof S !== "undefined" && S && S.fi) || 0);
    var sig = L.map(function(f){ return f && f.name; }).join("|") + "@" + cur;
    if (V.flsSig === sig) return; V.flsSig = sig; V.fls.textContent = "";
    L.forEach(function(f, i){
      var on = i === cur, b = el("button", BTN + ";padding:0 10px;min-width:44px;" + (on ? "background:#18202A;color:#fff;border-color:#18202A" : ""), String((f && f.name) || (i + 1) + "階").replace(/^(\d+)階$/, "$1F"));
      b.type = "button"; b.setAttribute("aria-pressed", String(on));
      b.onclick = function(){
        if (!MODEL || (MODEL.fi || 0) === i) return; sheetShow(false);
        if (floorGo(i)){ if (!roomOfFp() && MODEL.rooms.length) jumpRoom(MODEL.rooms[0].id); flBar940(); }
        else say("その階は、まだ間取りがありません", 2500);
      };
      V.fls.appendChild(b);
    });
  }
  function chips(){
    if (!V) return;
    flBar940(); try { ktBar980(); } catch(e){}
    var rooms = MODEL ? MODEL.rooms : [], sig = rooms.map(function(r){ return r.id + ":" + r.name; }).join("|");
    if (V.chipSig !== sig){
      V.chipSig = sig; V.chipCur = null; V.top.textContent = ""; V.chip = Object.create(null);
      rooms.forEach(function(r, i){ var b = el("button", BTN, r.name || ("部屋" + (i + 1))); b.type = "button"; b.onclick = function(){ sheetShow(false); jumpRoom(r.id); }; V.top.appendChild(b); V.chip[r.id] = b; });
      var bo1091 = el("button", BTN, "外"); bo1091.type = "button"; bo1091.id = "soto1091Chip"; bo1091.onclick = function(){ sheetShow(false); if (!outGo()) say("外に出られませんでした。", 2400); }; V.top.appendChild(bo1091); V.chipOut = bo1091;   /* CAD-1091：外に出る */
    }
    if (V.chipOut){ V.chipOut.style.borderColor = SOTO.out ? "var(--ai,#2563B0)" : "var(--line,#DCE3EB)"; V.chipOut.style.color = SOTO.out ? "var(--ai,#2563B0)" : "var(--ink,#18202A)"; V.chipOut.setAttribute("data-on1168", SOTO.out ? "1" : "0"); }
    Object.keys(V.chip).forEach(function(id){ var on = id === fpRoom, b = V.chip[id]; b.style.borderColor = on ? "var(--ai,#2563B0)" : "var(--line,#DCE3EB)"; b.style.color = on ? "var(--ai,#2563B0)" : "var(--ink,#18202A)"; b.setAttribute("data-on1168", on ? "1" : "0"); });
    var cur = V.chip[fpRoom]; if (cur && V.chipCur !== fpRoom){ V.chipCur = fpRoom; try { V.top.scrollLeft = Math.max(0, cur.offsetLeft - 70); } catch(e){} }
  }
  function setup(){
    if (R) return;
    R = new T.WebGLRenderer({ canvas: V.cvs, antialias: true, powerPreference: "high-performance" });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = EXPO;
    if ("outputColorSpace" in R) R.outputColorSpace = T.SRGBColorSpace;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;   /* 影は、家が変わった時だけ計算する */
    scene = new T.Scene(); scene.background = new T.Color(0xe9eef2);
    hemi = new T.HemisphereLight(0xffffff, 0xf3eee4, 2.5); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1dc, 1.1); scene.add(sun); scene.add(sun.target);
    fill = new T.DirectionalLight(0xfff1dc, 0); fill.castShadow = false; scene.add(fill); scene.add(fill.target);   /* 影を作らない日ざし（「きれい」の時、壁の向きごとの明るさの差を作る） */
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    root = new T.Group(); scene.add(root);
    cam = new T.PerspectiveCamera(80, 1, .05, 300);
    try { ENV = envMap(); } catch(e){ warn("映り込みの絵を作れませんでした", e); ENV = null; }
    applyQual();
  }
  /* 明るさの決まり（CAD-669）。「きれい」の地の明るさは「軽い」と同じにそろえ、その上に、影つきの日ざし・隅の陰・つやの映り込みを足す。
     理由：前は、白い空の絵が床のつやに映り込み（斜めに見るほど強い）、日ざしも強く、床の木の色が白く飛んでいた。
     LIT＝［空の明るさ, 影つきの日ざし, 影を作らない日ざし］。lt＝軽い（今までと同じ）／eye＝きれい・目線／top＝きれい・上から（天井が無いので日ざしを弱める） */
  var LIT = { lt: [2.5, 1.1, 0], eye: [2.1, 1.8, .9], top: [1.8, 1, .7] }, EXPO = 1.12, POOLO = .14;
  /* つやの映り込みの強さ（材料ごと）。床と壁は弱く、陶器・鏡・金物は強く */
  var ENVI = { _: .22, _floor: .25, kamachi: .34, glass: 1.5, aluO: .5, aluI: .3, porc: .75, seat: .5, tub: .5, tubRim: .5, tubIn: .45, sink: 1, ktop: .55, hob: .35, kpanel: .55, mirror: 1.3, ubw: .25, ubc: .25, steel: .35, alu: .6, glass: .7, water: .4, cabF: .35, plate: .4, doorE: .4, ubd: .5 };
  var ENVC = [[0, "#e4e2dd"], [.44, "#dedbd4"], [.5, "#d6d2ca"], [.58, "#b9b2a4"], [1, "#8f8573"]];   /* 映る絵：上＝天井、真ん中＝壁、下＝床（部屋の中らしい明るさ） */
  function lightSet(){
    if (!sun || !hemi) return;
    var L = QUAL !== "hq" ? LIT.lt : CEILON ? LIT.eye : LIT.top;
    hemi.intensity = L[0]; sun.intensity = L[1]; if (fill){ fill.intensity = L[2]; fill.visible = L[2] > 0; }   /* 使わない時は光の数に入れない（「軽い」は今までと同じ重さ） */
    try { kanNight1140(); } catch(e){ warn("夜の明かりで、うまくいきませんでした", e); }   /* CAD-1141：［夜］ */
  }
  function envSet(m, mk){   /* 材料ごとに、映り込みの絵と強さを持たせる（three の版に左右されない形） */
    if (!m || !m.isMeshStandardMaterial) return;
    var on = QUAL === "hq" && !!ENV, e = on ? ENV : null;
    if (m.envMap !== e){ m.envMap = e; m.needsUpdate = true; }
    m.envMapIntensity = ENVI[mk] !== undefined ? ENVI[mk] : (mk.indexOf("fl:") === 0 ? ENVI._floor : ENVI._);
    if (m.userData && m.userData.metal) m.metalness = on ? m.userData.metal : 0;   /* 金属らしさは、映す絵がある時だけ（無いと黒く沈む） */
  }
  function envMap(){   /* つやに映る、部屋の中の絵（小さな絵1枚から作る）：天井・壁・床の明るさと、明るい窓2つ */
    var c = document.createElement("canvas"); c.width = 256; c.height = 128; var g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128);
    ENVC.forEach(function(q){ gr.addColorStop(q[0], q[1]); }); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(14, 32, 58, 38); g.fillRect(146, 28, 70, 42);
    g.fillStyle = "#ffffff"; g.fillRect(18, 36, 50, 30); g.fillRect(150, 32, 62, 34);
    var t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace;
    var pm = new T.PMREMGenerator(R), out = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
    return out;
  }
  function applyQual(){
    if (!R) return; var hq = QUAL === "hq";
    Object.keys(HQM).forEach(function(k){ if (MATS[k]) MATS[k].visible = hq; });
    sun.castShadow = hq; lightSet();
    scene.environment = null; Object.keys(MATS).forEach(function(k){ envSet(MATS[k], k); });
    if (!hq && sun.shadow.map){ try { sun.shadow.map.dispose(); } catch(e){} sun.shadow.map = null; }   /* 軽い版では、影の計算用の場所を返す */
    R.shadowMap.needsUpdate = true; R.setPixelRatio(prNow());
  }
  function fitSun(){   /* 日ざしの向きと、影を計算する範囲（家ぜんたい） */
    if (!MODEL || !sun) return;
    var b = MODEL.box, cx = (b.x0 + b.x1) / 2 * K, cz = (b.y0 + b.y1) / 2 * K, half = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2 * K + 3, c = sun.shadow.camera;
    sun.target.position.set(cx, 0, cz); sun.position.set(cx + 9, 26, cz + 20); sun.target.updateMatrixWorld();
    if (fill){ fill.target.position.copy(sun.target.position); fill.position.copy(sun.position); fill.target.updateMatrixWorld(); }
    c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 1; c.far = 80; c.updateProjectionMatrix();
    R.shadowMap.needsUpdate = true;
  }
  /* 速さを測る：きれい／軽い を数コマずつ描き、描き終わりまで待って時間を取る（真ん中の値・ms） */
  function bench(){
    if (!R || !fp) return null;
    var gl = R.getContext(), px = new Uint8Array(4), out = {}, keep = QUAL, yaw0 = fp.yaw;
    ["hq", "lt"].forEach(function(q){
      QUAL = q; applyQual(); var ts = [];
      for (var i = 0; i < 8; i++){ fp.yaw = yaw0 + i * .4; var t0 = performance.now(); place(); R.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) ts.push(performance.now() - t0); }
      ts.sort(function(a, b){ return a - b; }); out[q] = Math.round(ts[Math.floor(ts.length / 2)] * 10) / 10;
    });
    fp.yaw = yaw0; QUAL = keep; applyQual(); BENCH = out;
    return out;
  }
  function setQual(q, manual){
    if (q !== "hq" && q !== "lt") return QUAL;
    QUAL = q; QAUTO = !manual;
    if (manual) keep("q", q);
    applyQual(); labels(); renderNow();
    return QUAL;
  }
  function pr(){ return Math.min(window.devicePixelRatio || 1, QUAL === "hq" ? 3 : 2); }
  function prNow(){ return (isMoving && QUAL !== "hq") ? Math.min(pr(), 1.25) : pr(); }   /* 軽い版だけ：動かしている間は粗く、止めたら細かく1枚 */
  function roomById(id){ var r = null; if (MODEL) MODEL.rooms.forEach(function(q){ if (q.id === id) r = q; }); return r; }
  function fovFor(r){ var a = autoFov(); if (!r) return a; var xs = r.poly.map(function(q){ return q[0]; }), ys = r.poly.map(function(q){ return q[1]; }); return Math.min(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) < 1900 ? Math.max(a, 106) : a; } /* CAD-885(J): 狭い部屋の下限 100→106 */   /* 狭い部屋は広角 */
  function resize(){
    if (!R || !V) return;
    var w = Math.max(1, V.mid.clientWidth), h = Math.max(1, V.mid.clientHeight);
    rowFit(); w = Math.max(1, V.mid.clientWidth); h = Math.max(1, V.mid.clientHeight); RSW = V.mid.clientWidth; RSH = V.mid.clientHeight;
    R.setPixelRatio(prNow()); R.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    if (fp && !fovUser){ FOVT = fovFor(roomById(fpRoom)); fp.fov = FOVT; }
    if (MODEL && TV) topFit();
    mapDraw();
  }
  /* CAD-817（翔伍 11/30「3Dの中に入ると実際より狭く感じる」）：縦長のスマホでは横の視野が狭く（約54°）、左右の壁が同時に見えないので狭く感じていた。
     iPhone のカメラと同じ［.5］［1×］。.5（広角）＝横に約80°（標準）、1×＝今まで（横に約62°、縦長では約54°）。選んだ方を覚えておく */
  var LENS = "0.5";   /* CAD-940（L1・翔伍の実機テスト）：広角は .5 に固定し、左上の［.5］［1×］は出さない（前に 1× を選んだ人も .5 に戻す） */
  function fovMax(){ return LENS === "1" ? 108 : 130; } /* CAD-885(J): 124→130 */
  function autoFov(){ var a = cam ? cam.aspect : 1, wide = LENS !== "1"; return clamp(2 * Math.atan(Math.tan((wide ? 43 : 31) * Math.PI / 180) / a) * 180 / Math.PI, 55, wide ? 128 : 96) /* CAD-885(J): 広角をさらに広く（40→43・上限122→128） */; }
  function lensSync(){ if (!V || !V.lens) return; V.lens.style.display = "none"; [].forEach.call(V.lens.children, function(b){ var on = b.dataset.l === LENS; b.style.color = on ? "#FFD60A" : "#fff"; b.style.transform = on ? "scale(1.12)" : ""; }); }
  function setLens(l){ LENS = l; try { localStorage.setItem("lens817", l); } catch(e){} fovUser = false; if (fp){ FOVT = fovFor(roomById(fpRoom)); } lensSync(); ask(); say(l === "1" ? "1×：ふつうの見え方" : ".5：広角（部屋の広さが実物に近く見えます）"); }
  /* カメラの置き方：目線（fp）／上から（TV）。切り替えの途中は、2つの間をなめらかにつなぐ */
  function topFit(){
    var b = MODEL.box, cx = (b.x0 + b.x1) / 2 * K, cz = (b.y0 + b.y1) / 2 * K, rad = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2 * K * .8 + .4, fv = 46, half = Math.atan(Math.tan(fv * Math.PI / 360) * Math.min(1, cam.aspect || 1)), dist = rad / Math.sin(half);
    if (!TV || TV.pid !== MODEL.pid) TV = { yaw: 0, pitch: 1.02, dist: dist, fit: dist, cx: cx, cz: cz, hx: cx, hz: cz, fov: fv, pid: MODEL.pid };
    else { TV.dist *= dist / TV.fit; TV.fit = dist; TV.hx = cx; TV.hz = cz; }
  }
  function pose(){
    if (VIEW === "top" && TV){ var cp = Math.cos(TV.pitch), ty1091 = SOTO.show ? 1.5 + SOTO.up * K * .5 : 1; return { p: [TV.cx + TV.dist * cp * Math.sin(TV.yaw), TV.dist * Math.sin(TV.pitch) + ty1091, TV.cz + TV.dist * cp * Math.cos(TV.yaw)], q: [TV.cx, ty1091, TV.cz], fov: TV.fov }; }   /* CAD-1091：外の工事の間は、家の真ん中あたりの高さを見る */
    var c = Math.cos(fp.p), ey = fp.y + LVY * K; return { p: [fp.x, ey, fp.z], q: [fp.x + Math.sin(fp.yaw) * c, ey + Math.sin(fp.p), fp.z - Math.cos(fp.yaw) * c], fov: fp.fov };
  }
  function place(){
    if (!fp) return;
    var lt = MODEL ? eyeLv(fp.x / K, fp.z / K) : 0, tn = performance.now(), ld = Math.min(.1, (tn - LVT) / 1000); LVT = tn;   /* 目の高さを、足もとの床の高さに合わせる（CAD-687）。歩いている間は、なめらかに */
    if (!isMoving || Math.abs(lt - LVY) < 1.5) LVY = lt; else { LVY += (lt - LVY) * Math.min(1, ld * 9); ask(); }
    var ps = pose(), i;
    if (POSE){ var t = POSE.t < 0 ? 0 : POSE.t > 1 ? 1 : POSE.t, e = t * t * (3 - 2 * t), a = POSE.a, o = { p: [], q: [], fov: a.fov + (ps.fov - a.fov) * e }; for (i = 0; i < 3; i++){ o.p[i] = a.p[i] + (ps.p[i] - a.p[i]) * e; o.q[i] = a.q[i] + (ps.q[i] - a.q[i]) * e; } ps = o; }
    cam.position.set(ps.p[0], ps.p[1], ps.p[2]); cam.lookAt(ps.q[0], ps.q[1], ps.q[2]); outVis();
    if (Math.abs(cam.fov - ps.fov) > .01){ cam.fov = ps.fov; cam.updateProjectionMatrix(); }
  }
  function renderNow(){
    if (!R || !V || !V.open) return;
    var t0 = performance.now(); place(); selTag910(); if (SQ) sqDraw(); if (KH1144) try { kanHandsDraw1144(); } catch(e1144){} R.render(scene, cam); if (LP911 && LP911.on) lpDraw911();
    var t1 = performance.now(); last.renderMs = Math.round((t1 - t0) * 10) / 10;
    times.push(t1); while (times.length && t1 - times[0] > 1000) times.shift();
    if (isMoving) last.fps = times.length;
  }
  function tick(){ raf = 0; if (!need) return; need = false; renderNow(); }
  function ask(){ need = true; if (!raf && V && V.open && R) raf = requestAnimationFrame(tick); }
  function moving(on){ if (isMoving === on) return; isMoving = on; if (!R || !V || !V.open) return; if (QUAL !== "hq") R.setPixelRatio(prNow()); renderNow(); }
  function mv(){ moving(NPTR > 0 || LOOPACT); }

