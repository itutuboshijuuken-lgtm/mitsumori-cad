
/* ---------- CAD-666：描く3回目 ＝ 新しい図面で「寸法の数字入れ」（2026-11-27 Claude）----------
   この部品は「Claudeの持ち場」。他のAIは中を直さず、直してほしい所はドライブのメモで送ること。
   ・やること：新しい図面（#zumenRoot）で、外壁の線をタップすると、その辺の寸法の数字パッドが出る。
   ・数字パッドは今のアプリの editEdge(i) をそのまま呼ぶ（写して作り直さない）。だから、
     共通の寸法ボタン・前へ／次へ・「この辺を母屋側にする」・戻す・寸法の決まり方（solve）は今の②寸法と全く同じ。
   ・新しい図面の上にパッドを出すため、開いている間だけパッドを一番手前にする。
     パッドの上の空いた所に家全体が見えるよう図面を寄せ、選んだ辺を今と同じピンクで点滅させる。閉じたら元の見え方に戻す。
   ・道具（描き足す・消す・消しゴム）を持っている時と、外形をなぞっている時は、パッドを出さない（その道具のタップが優先）。
   ・寸法の決まっていない辺がある時は、図面を開いた時に「外壁の線をタップ」の案内を1回出す。
   ・今回は1階だけ。⋯の「新しい歩く画面（試験中）」が「入」の時だけ動く。切なら何も足さない。保存キーは増やさない。
   CAD-671（2026-11-27 Claude）：リフォームの時、道具を持たずに間仕切りをタップ→図面の下に「既存・新設・撤去」の帯。
     今のアプリの setPState をそのまま呼ぶ（戻す1回で戻る）。選んだ間仕切りはピンクで点滅。新築は全部新設なので出さない。
   CAD-672（2026-11-27 Claude）：外側の「寸法の数字」をタップしても、その辺の数字パッドが出る（Fable の案を取り込み）。
     結びつけるのは「外形の1辺とちょうど同じ長さの数字」だけ。向き（横の数字＝横の辺、縦の数字＝縦の辺）が同じで、一番近い辺。
     間仕切りで割れた途中の数字は辺ではないので、何もしない。
   CAD-674（2026-11-27 Claude）：道具を持たずに部屋をタップして選ぶと、図面の下に「部屋名・広さ・［名前］（リフォームは［仕上げ］も）」の帯。
     名前は今の roomNameSheet、仕上げは今の roomFinSheet をそのまま呼ぶ（候補・予想・自分で入力・予想に戻す も同じ）。
   CAD-677（2026-11-27 Claude）：道具を持たずにドア・窓をタップ→「種類 大きさ・［変える］・［向き］（ドア）・［状態］（新設／既存の確認がある物）」の帯。
     変えるは今の changeSheet、状態は今の sashAskState、向きは KAKU2 と同じ4通りの切り替え。ドア・窓のタップは外壁の寸法パッドより先に拾う。
   CAD-679：照明の当たり方を今の ltNear（260mm）にそろえた（照明の近くの部屋のタップが照明に取られないように）。
   CAD-683：設備（キッチン・浴槽・洗面など）をタップ→帯に［幅］［奥行］。今の数字パッド（openPad）で入れ、今の moveTenken で外形の中に収める（戻す1回で戻る）。階段は［回す］も。
   CAD-681：新しい図面を初めて開いた時に1回だけ、短い案内を出す（覚えるのは walk2-v1 の中の hint681 だけ。保存キーは増やさない）。
   CAD-678（2026-11-27 Claude）：照明をタップ→帯（リフォームは［新設］［撤去］［交換］＝書く窓口 MADO.write の act、レールは［縦横］）。
     階段をタップ→［回す］（上る向きを90°ずつ。今の moveTenken で外形の中に収める）。
   CAD-687（2026-11-27 Claude/Opus）：間仕切りのタップは新築でも帯を出す。帯に［形］（今の partFormSheet292＝普通の壁・垂れ壁・腰壁・ふかす・開放）。
     帯の左に形と高さ（垂れ壁 下がり600 など）。垂れ壁の別の記録（S.tare）も図面に細い点線の壁で描き、タップ→帯［下がり］（今の tareEdit）。
     MADO.read の things に list:"tare"（x0,y0,x1,y1,h,z0,z1）を足した（立体で使える）。
   CAD-688（2026-11-27 Claude/Opus）：新築・増築で部屋をタップ→帯に［床］。フローリング・フロアタイル・クッションフロア・無垢板15・畳から選ぶ。
     適用は今の「床を構えて部屋をタップ」（HB.__ltSeg50）を1回呼ぶだけ（部屋の形どおり・二重取りの引き算・戻す1回は今と同じ）。
     囲みで置いた床だけで部屋が埋まっていて今の仕組みが守って置かない時は、この部屋の中だけにある床に部屋タップの印を付けて置き換える（小上がりは除く）。
   CAD-691（2026-11-27 Claude/Opus）：ドア・窓の当たりを最大250mmに（引いて見ている時、ドアのとなりの部屋のタップまでドアに取られていた）。
   CAD-693（2026-11-27 Claude/Opus）：部屋の［床］に「土間」。土間の部屋は「土間の下がり」（150・180・200・数字。まわりの床から土間の面まで＝上がり框の高さ）。
     記録は土間の床の記録（S.tatami の fk:"flDoma"）の dz（mm）。MADO.read の things の raw.dz で立体（Fable）が読む。見積は変わらない。
   CAD-694（2026-11-27 Claude/Opus）：窓をタップ→帯に［付属］（雨戸 手動・窓シャッター 電動・面格子・霧除け）。記録は sa.acc。見積は窓1か所ずつ（仮単価）。
   CAD-704（2026-11-27 Claude/Opus）：窓の付属を平面図に描く（ZUMEN の opSym。雨戸＝外の細い四角・窓シャッターは中に点線・面格子＝格子・霧除け＝点線の庇）。
   CAD-703（2026-11-27 Claude/Opus）：内側の寸法の数字（間仕切りで分かれた区間）をタップ→数字パッド→間仕切りが動く。区間の右（下）の端が間仕切りならそれ、
     無ければ左（上）の端。同じ線の間仕切りは全部・T字も一緒・吸い付けない・戻す1回（KAKU2.movePartBy）。
   CAD-701（2026-11-27 Claude/Opus）：外形の辺の数字を入れても図が変わらない不具合（翔伍の動画 10:43）。四角の上と下のように、その向きの辺が2本だけの時は
     向かいの辺も同じ長さにそろえる（戻す1回）。3本以上で合わない時は「合計が○mm合いません」を出す（今まで新しい図面では警告が見えなかった）。
   CAD-700（2026-11-27 Claude/Opus）：置いた後の微調整。置いた物（壁の物・照明・設備）をタップ→帯に、位置（壁の物＝壁の端から、照明・設備＝左の壁・上の壁から）と
     高さ（壁の点の物）を数字で、矢印で10mmずつ、［消す］。壁の物もタップで選べるようにした。書き方は今の MADO.write／moveTenken（戻す1回）。
   CAD-699（2026-11-27 Claude/Opus）：触って候補（翔伍の11/25・26の決め：触った場所から予想して候補3つ＋その他、決まった表で毎回同じ）。
     部屋（床・天井）・外壁・間仕切りをタップ→帯の1段目に、その場所と部屋の種類で決まる候補3つ＋［その他］（押すとその場で置く）。
     外壁は帯に［寸法］（寸法がそろっていない間は今までどおりすぐ数字パッド）。候補の表は window.KOHO（立体と同じ物を使う）。
   CAD-698（2026-11-27 Claude/Opus）：部屋の帯に［横幅］［奥行］。数字を入れると間仕切りが動く（今の CAD-139 の applyRoomDim。T字の壁も一緒・戻す1回）。
     入れた数字はぴったり（5mm単位。227.5mmの目には吸い付けない）。四角くない部屋・動かせる間仕切りが無い向きは出さない。部屋名・広さの白抜きを太く。
   CAD-695（2026-11-27 Claude/Opus）：「工事を追加」にバルコニー（FRP防水・手すり）・ロフト（床・はしご）・スロープ（手すり）・家庭用蓄電池（全国平均の仮単価）。 */
(function(){
  "use strict";
  if (window.KAKU3) return;
  var VER = 6, NS = "http://www.w3.org/2000/svg";
  var A = null, down = null, nDown = 0, editing = false, vb0 = null, key0 = "", tmClose = 0, tmMsg = 0, obsPad = null, hinted = false, wasOpen = false;

  function sw(){ try { return !!(window.WALK2 && window.WALK2.isOn()); } catch(e){ return false; } }
  function zumen(){ var z = window.ZUMEN; return (z && typeof z.isOpen === "function") ? z : null; }
  function zopen(){ var z = zumen(); try { return !!(z && z.isOpen()); } catch(e){ return false; } }
  function rd(){ try { var m = window.MADO; return m ? m.read() : null; } catch(e){ return null; } }
  function warn(m, e){ try { console.warn("[KAKU3] " + m, e || ""); } catch(x){} }
  function busy(){
    try { if (window.KAKU && window.KAKU.state().tracing) return true; } catch(e){}
    try { if (window.KAKU2 && window.KAKU2.state().tool) return true; } catch(e){}
    return false;
  }
  /* CAD-1103（翔伍 12/14「掴んだらコントローラーもだしてほしい。微調整様に」）：［つかむ］を持っている時は、つかんだ物の帯（十字の微調整）を開いてよい */
  function busyG(){
    try { if (window.KAKU && window.KAKU.state().tracing) return true; } catch(e){}
    try { var t = window.KAKU2 && window.KAKU2.state().tool; if (t && t !== "grab") return true; } catch(e){}
    return false;
  }
  function appOk(){
    try { if (typeof HB !== "undefined" && HB && HB.__nbtut) return false; } catch(e){}
    try { return typeof S !== "undefined" && S && Array.isArray(S.edges) && S.edges.length >= 3 && typeof editEdge === "function" && typeof pts === "function"; } catch(e){ return false; }
  }
  function f1(){ var r = rd(); return !!(r && r.ok && !r.empty); }   /* CAD-709：2階でも使える（名前は昔のまま） */
  function usable(){ return sw() && zopen() && appOk() && f1(); }
  function plan(){ return A ? A.root.querySelector('svg[aria-label="平面図"]') : null; }
  function pad(){ return document.getElementById("pad"); }
  function padOpen(){ var p = pad(); return !!(p && !p.hidden); }
  function boxKey(){ try { return JSON.stringify(pts()); } catch(e){ return ""; } }

  /* ===== 1. 取り付け ===== */
  var css = document.createElement("style");
  css.textContent = "body.k3pad #pad{z-index:2147483100!important}" +
    "#k3Ov .k3sel{animation:none}";
  document.head.appendChild(css);
  function attach(){
    var root = document.getElementById("zumenRoot"); if (!root) return null;
    var svg = root.querySelector('svg[aria-label="平面図"]'), mid = svg ? svg.parentNode : null; if (!mid) return null;
    if (A && A.root === root && A.mid === mid && mid.contains(A.ov)) return A;
    detach();
    var ov = document.createElementNS(NS, "svg"); ov.id = "k3Ov"; ov.setAttribute("preserveAspectRatio", "xMidYMid meet");
    ov.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;z-index:1";
    var msg = document.createElement("div"); msg.id = "k3Msg";
    msg.style.cssText = "position:absolute;left:10px;right:10px;top:10px;padding:8px 12px;border-radius:12px;background:rgba(24,32,42,.88);color:#fff;font-size:13px;font-weight:700;line-height:1.45;text-align:center;pointer-events:none;display:none;z-index:3";
    mid.appendChild(ov); mid.appendChild(msg);
    A = { root: root, mid: mid, ov: ov, msg: msg, obs: new MutationObserver(syncVb) };
    A.obs.observe(svg, { attributes: true, attributeFilter: ["viewBox"] }); syncVb();
    mid.addEventListener("pointerdown", onDown, true); mid.addEventListener("pointermove", onMove, true);
    mid.addEventListener("pointerup", onUp, true); mid.addEventListener("pointercancel", onUp, true);
    return A;
  }
  function detach(){
    if (!A) return;
    if (editing) endEdit(true);
    try { A.obs.disconnect(); A.mid.removeEventListener("pointerdown", onDown, true); A.mid.removeEventListener("pointermove", onMove, true); A.mid.removeEventListener("pointerup", onUp, true); A.mid.removeEventListener("pointercancel", onUp, true); A.ov.remove(); A.msg.remove(); } catch(e){}
    closePart(); closeRoom(); closeSash(); closeThing(); A = null; down = null; nDown = 0;
  }
  function syncVb(){ var s = plan(); if (A && s){ var v = s.getAttribute("viewBox"); if (v) A.ov.setAttribute("viewBox", v); } }
  function say(t){ if (!A) return; clearTimeout(tmMsg); A.msg.textContent = t || ""; A.msg.style.display = t ? "block" : "none"; if (t) tmMsg = setTimeout(function(){ if (A) A.msg.style.display = "none"; }, 3200); }

  /* ===== 2. タップを拾う（図面の動かし方・部屋の選び方は邪魔しない） ===== */
  function toPlan(cx, cy){ var s = plan(), m = s && s.getScreenCTM(); if (!m) return null; var p = s.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }
  function pxmm(){ var s = plan(), m = s && s.getScreenCTM(); return (m && m.a) ? 1 / m.a : 1; }
  function segD(x, y, a, b){ var ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey, t = L2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)) : 0; return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); }
  function edgeAt(p){ var P = pts(), n = P.length, best = -1, bd = 16 * pxmm(), i, d; for (i = 0; i < n; i++){ d = segD(p[0], p[1], P[i], P[(i + 1) % n]); if (d < bd){ bd = d; best = i; } } return best; }
  function selNow(){ try { var z = zumen(); return z ? z.selected() : null; } catch(e){ return null; } }
  /* CAD-737：帯のボタンなど（図面の外）を押した指は、図面のタップとして扱わない。
     前は、ボタンを押した指を図面のタップと読んで帯を閉じてしまい、ボタンが効かなかった（スマホの指の時だけ） */
  function onUi(t){ try { if (!t || !A) return false; var sv = plan(); if (sv && sv.contains(t)) return false; if (A.ov && (t === A.ov || A.ov.contains(t))) return false; return !!(t.closest && t.closest("button,input,select,textarea,label,#k3SashBar,#k3ThingBar,[id^='k3'],[id^='kaku']")); } catch(e){ return false; } }
  function onDown(e){
    nDown++;
    if (onUi(e.target)){ down = null; return; }
    if (nDown === 1 && !busy() && !editing){ var gb = grab780(e); if (gb){ hdrag780 = { t: gb.t, k: gb.k, id: e.pointerId, c: null }; down = null; e.preventDefault(); e.stopPropagation(); try { A.mid.setPointerCapture(e.pointerId); } catch(x){} return; } }   /* CAD-780：端の丸・緑の点をつまむ */
    if (partObj && busy()) closePart();
    if (roomCid != null && busy()) closeRoom();
    if (sashObj && busy()) closeSash();
    if (thObj && busy()) closeThing();
    down = (nDown === 1 && !busy() && !editing) ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), sel: selNow() } : null;
  }
  function onMove(e){ if (hdrag780 && e.pointerId === hdrag780.id){ e.preventDefault(); e.stopPropagation(); hMove780(e); return; } if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down = null; }
  function onUp(e){
    nDown = Math.max(0, nDown - 1);
    if (hdrag780 && e.pointerId === hdrag780.id){ e.stopPropagation(); hUp780(e.type === "pointerup"); return; }
    var d = down; if (!d || e.pointerId !== d.id) return; down = null;
    if (e.type !== "pointerup" || Date.now() - d.t > 500 || busy() || !usable()) return;
    var p = toPlan(e.clientX, e.clientY); if (!p) return;
    window.__dot780 = null;   /* CAD-780：前の緑の点は忘れる（帯が開けば、そこに新しい点） */
    if (multi){ var mi = sashAt(p); if (mi >= 0) multiTap(mi); return; }   /* CAD-713：まとめて変える物を選んでいる間は、窓・ドアのタップは選ぶだけ */
    if (flo1229()){ flTap1229(p, d); return; }   /* CAD-1229：［床］がオンの間は、窓・壁・照明・寸法・部屋の帯を開かない（床だけ） */
    var bs = belowAt747(p); if (bs){ closePart(); closeRoom(); closeSash(); closeThing(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openBelow747(bs); return; }   /* CAD-747：2階で、下の階の階段（下り） */
    var li = ltAt(p), ki = li < 0 ? tkAt(p) : -1;
    var fi = (li < 0 && ki < 0 && window.KAKU2 && window.KAKU2.fxAt) ? window.KAKU2.fxAt(p[0], p[1]) : -1;   /* CAD-700：置いた壁の物（コンセントなど）をタップ→その物の帯 */
    if (fi >= 0 && /^(accent|board|tile|eco|shikkui|waist|demo|under)$/.test(String(((S.fx || [])[fi] || {}).k || "")) && sashAt(p) >= 0) fi = -1;   /* CAD-969：壁一面の仕上げ（アクセントクロスなど）の上の窓・ドアは、窓・ドアを先に選ぶ（前はクロスが選ばれて窓を選べなかった） */
    if (fi >= 0){ closePart(); closeRoom(); closeSash(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openThing("fx", fi); return; }
    if (li >= 0 || ki >= 0){ closePart(); closeRoom(); closeSash(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openThing(li >= 0 ? "lt" : "k", li >= 0 ? li : ki); return; }
    closeThing();
    var si = sashAt(p);
    if (si >= 0){ closePart(); closeRoom(); closeThing(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openSash(si); return; }
    closeSash();
    lastP = p;
    var i = edgeAt(p);
    if (i >= 0 && window.KOHO && S.edges && S.edges[i] && !unk()){ closePart(); closeRoom(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openWall(i, p); return; }   /* CAD-699：寸法がそろっている時の外壁は、触って候補の帯（［寸法］も帯の中）。決まっていない辺がある間は、今までどおりすぐ数字パッド */
    if (i < 0) i = dimEdgeAt(p);
    if (i < 0){ var ds = dimSegAt(p); if (ds){ closePart(); closeRoom(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); tapT = Date.now(); innerPad(ds); return; } }   /* CAD-703：間仕切りで分かれた内側の寸法の数字 */
    if (i < 0){ var ti = tareAt(p); if (ti >= 0){ closeRoom(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openTare(ti); return; } }   /* CAD-687：垂れ壁（別の記録 S.tare）→帯［下がり］（今の tareEdit） */
    if (i < 0){ var pi = partAt(p); if (pi >= 0){ closeRoom(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0); openPart(pi); } else { closePart(); setTimeout(roomAfterTap, 0); } return; }
    closeRoom();
    closePart();
    setTimeout(function(){ try { var z = zumen(); if (z) z.select(d.sel); } catch(x){} }, 0);   /* 図面の「部屋を選ぶ」タップは打ち消す */
    tapT = Date.now(); open(i);
  }
  /* ---------- CAD-1229（翔伍 12/29「床の時は床だけ触れるようにって言ってるのに、他のことができるから紛らわしい」）----------
     ［床］がオンの間に図面を押して出るのは、床の事だけ：
     ・囲って作った床（畳・土間・キッチンのCF など）を押す → その床の帯（種類・大きさ・角の形・消す）
     ・ほかの所を押す（床を持っていない時）→「先に、下から床を選んでください」＋下の並びを緑の枠で知らせる
     逆に、［床］がオフの間は、囲って作った床を押しても床の帯を出さない（部屋の帯。CAD-1100「オフの時はゆかはいじれない」にそろえる） */
  function flo1229(){ try { return !!(window.FLON1100 && FLON1100()); } catch(e){ return false; } }
  function flTap1229(p, d){
    closePart(); closeSash(); closeThing(); lastP = p;
    var r = roomAtPt(p), pf = r && r.cid != null ? partAt818(p, r) : null;
    if (pf){ roomCid = r.cid; openPart818(pf, r); setTimeout(function(){ try { var z = zumen(); if (z) z.select("r" + r.cid); } catch(x){} }, 0); return; }   /* 選んだ印が消えると、名前の見張りが帯を閉じる */
    closeRoom(); setTimeout(function(){ try { var z = zumen(); if (z) z.select(null); } catch(x){} }, 0);
    if (r && r.cid != null){ say("先に、下から床を選んでください"); try { if (window.UR1092 && UR1092.yobu) UR1092.yobu(); } catch(x){} }
  }
  /* 外側の寸法の数字 → 外形の辺（その数字とちょうど同じ長さで、向きが同じ、一番近い辺） */
  /* CAD-703：寸法の数字の区間（dimEdgeAt と同じ見つけ方）。外形の辺と同じ区間でも返す（呼ぶ側が先に dimEdgeAt を見る） */
  function dimSegAt(p){
    var z = zumen(), L = null; try { L = z && z.layout ? z.layout() : null; } catch(e){ L = null; }
    if (!L || !L.ok || !Array.isArray(L.labels)) return null;
    var pad8 = 8 * pxmm(), hitL = null;
    L.labels.forEach(function(q){ if (q.k !== "dim" || !q.bx) return; var b = q.bx; if (p[0] >= b[0] - pad8 && p[0] <= b[2] + pad8 && p[1] >= b[1] - pad8 && p[1] <= b[3] + pad8) hitL = q; });
    if (!hitL) return null;
    var v = parseFloat(String(hitL.text).replace(/,/g, "")); if (!(v > 0)) return null;
    var seg = null, sd = Infinity, segHz = false, rows = Array.isArray(L.dims) ? L.dims : [], ticks = Array.isArray(L.ticks) ? L.ticks : [];
    rows.forEach(function(r){
      var hz = Math.abs(r[1] - r[3]) < 1; if (hitL.rot ? hz : !hz) return;
      var at = hz ? r[1] : r[0], cs = [hz ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]), hz ? Math.max(r[0], r[2]) : Math.max(r[1], r[3])];
      ticks.forEach(function(t){ if (Math.abs((hz ? t[1] : t[0]) - at) < 1) cs.push(hz ? t[0] : t[1]); });
      cs.sort(function(x, y){ return x - y; });
      for (var q = 0; q + 1 < cs.length; q++){
        var s0 = cs[q], s1 = cs[q + 1]; if (s1 - s0 < 1 || Math.abs((s1 - s0) - v) > 1) continue;
        var mx = hz ? (s0 + s1) / 2 : at, my = hz ? at : (s0 + s1) / 2, dd = Math.hypot(hitL.cx - mx, hitL.cy - my);
        if (dd < sd){ sd = dd; seg = [s0, s1]; segHz = hz; }
      }
    });
    return seg ? { hz: segHz, s0: seg[0], s1: seg[1], v: v } : null;
  }
  /* 内側の寸法：区間の右（下）の端が間仕切りならそれを、無ければ左（上）の端の間仕切りを動かす。同じ線の上の間仕切りは全部（戻す1回） */
  function partsOn(hz, at){ return (S.parts2D || []).filter(function(q){ if (pState(q) === "remove") return false; var vt = Math.abs(q.x1 - q.x2) < 1; return hz ? (vt && Math.abs(q.x1 - at) < 2) : (!vt && Math.abs(q.y1 - at) < 2 && Math.abs(q.y1 - q.y2) < 1); }); }
  function innerPad(ds){
    var right = partsOn(ds.hz, ds.s1), left = partsOn(ds.hz, ds.s0), useR = right.length > 0;
    if (!right.length && !left.length){ say("この寸法の両端に間仕切りがありません。外壁の線をタップして直してください"); return; }
    if (typeof openPad !== "function") return;
    openPad({ title: (ds.hz ? "横" : "縦") + "の寸法 " + Math.round(ds.v).toLocaleString("ja-JP"), sub: "芯々。" + (useR ? (ds.hz ? "右" : "下") : (ds.hz ? "左" : "上")) + "側の間仕切りが動きます", unit: "mm", std: false, value: Math.round(ds.v), done: function(nv){
      if (!(nv > 0)) return;
      var dlt = Math.round(nv) - Math.round(ds.v); if (!dlt) return;
      var L0 = undoStack.length, ok = 0, Q = useR ? right : left;
      Q.forEach(function(q){ try { var r = window.KAKU2.movePartBy(q, useR ? dlt : -dlt); if (r && r.ok !== false) ok++; } catch(e){ warn("内側の寸法", e); } });
      if (undoStack.length > L0 + 1) undoStack.splice(L0 + 1);   /* 何本動いても、戻すは1回 */
      say(ok ? "寸法を " + Math.round(nv).toLocaleString("ja-JP") + "mm にしました（戻すで戻せます）" : "そこへは動かせませんでした（となりの部屋が狭くなりすぎる・外壁を越える時は止まります）");
    } });
  }
  function dimEdgeAt(p){
    var z = zumen(), L = null; try { L = z && z.layout ? z.layout() : null; } catch(e){ L = null; }
    if (!L || !L.ok || !Array.isArray(L.labels)) return -1;
    var pad8 = 8 * pxmm(), hitL = null;
    L.labels.forEach(function(q){ if (q.k !== "dim" || !q.bx) return; var b = q.bx; if (p[0] >= b[0] - pad8 && p[0] <= b[2] + pad8 && p[1] >= b[1] - pad8 && p[1] <= b[3] + pad8) hitL = q; });
    if (!hitL) return -1;
    var v = parseFloat(String(hitL.text).replace(/,/g, "")); if (!(v > 0)) return -1;
    /* CAD-684：数字の区間（寸法線の上の点と点の間で、数字と同じ長さ・数字に一番近い区間）と、範囲が一致する辺だけ。
       数字は重ならないよう区間の真ん中からずれて置かれることがあるので、数字の位置ではなく寸法線から区間を出す。L字で同じ長さの辺が2本あっても取り違えない */
    var seg = null, sd = Infinity, rows = Array.isArray(L.dims) ? L.dims : [], ticks = Array.isArray(L.ticks) ? L.ticks : [];
    rows.forEach(function(r){
      var hz = Math.abs(r[1] - r[3]) < 1; if (hitL.rot ? hz : !hz) return;
      var at = hz ? r[1] : r[0], cs = [hz ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]), hz ? Math.max(r[0], r[2]) : Math.max(r[1], r[3])];
      ticks.forEach(function(t){ if (Math.abs((hz ? t[1] : t[0]) - at) < 1) cs.push(hz ? t[0] : t[1]); });
      cs.sort(function(x, y){ return x - y; });
      for (var q = 0; q + 1 < cs.length; q++){
        var s0 = cs[q], s1 = cs[q + 1]; if (s1 - s0 < 1 || Math.abs((s1 - s0) - v) > 1) continue;
        var mx = hz ? (s0 + s1) / 2 : at, my = hz ? at : (s0 + s1) / 2, dd = Math.hypot(hitL.cx - mx, hitL.cy - my);
        if (dd < sd){ sd = dd; seg = [s0, s1]; }
      }
    });
    if (!seg) return -1;
    var P = pts(), n = P.length, best = -1, bd = Infinity, k, lo = seg[0], hi = seg[1];
    for (k = 0; k < n; k++){
      var a = P[k], b2 = P[(k + 1) % n], len = Math.hypot(b2[0] - a[0], b2[1] - a[1]), horiz = Math.abs(a[1] - b2[1]) < 1;
      if (Math.abs(len - v) > 1) continue;
      if (hitL.rot ? horiz : !horiz) continue;
      var e0 = horiz ? Math.min(a[0], b2[0]) : Math.min(a[1], b2[1]), e1 = horiz ? Math.max(a[0], b2[0]) : Math.max(a[1], b2[1]);
      if (Math.abs(e0 - lo) > 2 || Math.abs(e1 - hi) > 2) continue;
      var d = segD(hitL.cx, hitL.cy, a, b2); if (d < bd){ bd = d; best = k; }
    }
    return best;
  }
  /* ===== 3e. 照明・階段の帯 ===== */
  var thBar = null, thObj = null, thKind = "";
  /* 照明の当たり方は今の ltNear と同じ（中心・レールの線から260mm以内）。小さく見えている時も指で押せるよう、最低12px */
  function ltAt(p){ var best = -1, bd = Math.max(260, 12 * pxmm()); (S.lights || []).forEach(function(l, i){ var d; if (l.k === "rail"){ var L = l.len || 1500, hz = l.dir !== "v"; d = segD(p[0], p[1], hz ? [l.x - L / 2, l.y] : [l.x, l.y - L / 2], hz ? [l.x + L / 2, l.y] : [l.x, l.y + L / 2]); } else d = Math.hypot(p[0] - l.x, p[1] - l.y); if (d < bd){ bd = d; best = i; } }); return best; }
  function tkAt(p){   /* CAD-743：押せる範囲は最低でも指の大きさ（半分 22px＝約44pt）。エアコン用コンセントは下の「天井コ」の字まで（2階の外壁ぎわで、細い四角と字を押すと外壁が選ばれていた） */
    var best = -1, ba = Infinity, f = 22 * pxmm();
    (S.tenken || []).forEach(function(o, i){
      if (typeof tkExt !== "function" || typeof o.x !== "number") return;
      var e = tkExt(o), ex = Math.max(e[0], f), up = Math.max(e[1], f), dn = o.k === "acout" ? Math.max(e[1] + 20 * pxmm(), f) : up;
      if (p[0] >= o.x - ex && p[0] <= o.x + ex && p[1] >= o.y - up && p[1] <= o.y + dn){ var a = e[0] * e[1] + Math.hypot(p[0] - o.x, p[1] - o.y); if (a < ba){ ba = a; best = i; } }
    });
    return best;   /* 重なっている時は小さい方（同じ大きさなら近い方） */
  }
  var ACT = { "new": "新設", remove: "撤去", swap: "交換" };
  function thLab(){
    if (!thObj) return ""; if (thKind === "fx"){ var it = fxName(thObj.k), A2 = adjInfo(); return it + (A2 && A2.z != null ? "　床から" + Math.round(A2.z) : "") + (A2 ? "　" + A2.posLab + Math.round(A2.pos) : ""); }
    if (thKind === "lt") return (thObj.k === "down" ? "ダウンライト（DL）" : thObj.k === "ceil" ? "シーリング（CL）" : "ライティングレール") + (isRf() ? "　" + (ACT[thObj.act || "new"] || "") : "");
    var nm = ""; try { nm = (typeof TKN !== "undefined" && TKN[thObj.k]) || thObj.k; } catch(e){ nm = thObj.k; }
    var sz = (typeof thObj.d === "number") ? thObj.w + "×" + thObj.d : thObj.w + "角";
    return (thObj.k === "stair" ? "階段　上り：" + ({ n: "上", e: "右", s: "下", w: "左" }[thObj.dir || "n"] || "") + "　" : nm + "　") + sz;
  }
  function openThing(kind, i){
    if (!A || busyG() || editing) return { ok: false };
    var o = kind === "lt" ? (S.lights || [])[i] : kind === "fx" ? (S.fx || [])[i] : (S.tenken || [])[i]; if (!o) return { ok: false };
    thObj = o; thKind = kind; thNid = o.nid || null;
    if (!thBar){ thBar = document.createElement("div"); thBar.id = "k3ThingBar"; thBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(thBar)) A.mid.appendChild(thBar);
    var lab = thLab(); thBar.dataset.lab = lab;
    var B = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    thBar.innerHTML = '<div style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:800">' + lab + "</div>";
    var mk = function(t, fn, on){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B; if (on){ b.style.background = "#E6EFFA"; b.style.borderColor = "var(--ai,#2563B0)"; b.style.color = "var(--ai,#2563B0)"; } b.onclick = fn; thBar.appendChild(b); return b; };
    if (kind === "fx"){ /* 帯の動かす段で全部（位置・高さ・矢印・消す） */ }
    if (kind === "lt" && o.k !== "rail") mk("並べる", function(){ var bx = document.createElement("div"); bx.style.cssText = "position:absolute;left:0;right:0;bottom:calc(100% + 6px);display:flex;flex-wrap:wrap;gap:6px;padding:8px;border-radius:12px;background:#fff;border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.18)"; thBar.appendChild(bx);   /* CAD-1172 */
      arrangePick1172(bx, "lt", o, function(r){ if (bx.parentNode) bx.parentNode.removeChild(bx); if (!r) return; if (r.ok === false){ try { toast(r.why); } catch(e){} return; } try { toast(r.n + "灯を等間隔に並べました（" + r.cols + "×" + r.rows + "・戻すで戻せます）"); } catch(e){} reopenThing(); }); });
    if ((kind === "lt" || kind === "k") && o.k !== "stair" && o.k !== "pillar" && o.k !== "dansa") mk("部屋の芯へ", function(){ var r = mid1171(); if (r && r.ok === false && r.why){ try { toast(r.why); } catch(e){} } else reopenThing(); });   /* CAD-1171 */
    else if (kind === "lt"){
      if (isRf()) ["new", "remove", "swap"].forEach(function(a){ mk(ACT[a], function(){ setAct(a); }, (o.act || "new") === a); });
      if (o.k === "rail") mk("縦横", railDir);
    } else {
      if (o.k === "stair") mk("回す", turnStair);
      if (o.k === "stair" && window.KS1213) mk("種類・色", function(){ KS1213.open("kaidan", function(){ try { drawPlan(); } catch(e){} }); });   /* CAD-1213：立体の帯と同じ */
      if (o.k === "stair" && window.__st395 && __st395.open) mk("形", function(){ try { __st395.open(o, null, false); } catch(e){ warn("階段の形", e); } });   /* CAD-749：直・下回り・上回り・上下回り・かね折れ、段数と廻りの向き（今までの階段の形の画面） */
      else if (o.k !== "pillar" && o.k !== "dansa" && o.k !== "rail") mk("回す", function(){ try { pushUndo(); o.dir = ({ n: "e", e: "s", s: "w", w: "n" })[o.dir] || "e"; if (typeof moveTenken === "function") moveTenken(o, 0, 0); save(); if (typeof drawPlan === "function") drawPlan(); say("向きを替えました（押すたびに90°）"); } catch(e){} });   /* CAD-723：キッチンなども回せる（立体と同じ） */
      if (o.k !== "pillar" && o.k !== "dansa") mk("幅", function(){ tkSize("w"); });
      if (typeof o.d === "number" && o.k !== "dansa") mk("奥行", function(){ tkSize("d"); });
      if (o.k === "bath" && window.UBD734 && UBD734.zoneOf(o)) mk("入口", function(){ ubPlan(UBD734.zoneOf(o)); });   /* CAD-734 */
    }
    if (kind === "fx" && window.SW1074 && SW1074.ok(o)){ thBar.style.flexWrap = "wrap"; mk(o.cat705 ? "商品・色✓" : "商品・色", function(){ SW1074.pick(o, function(){ try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} }); }); }   /* CAD-1074 */
    if (window.SAME1047 && o.k !== "stair"){ thBar.style.flexWrap = "wrap"; mk("同じ物", function(){ var j = thIdx(), L = thList(), oo = j >= 0 ? L[j] : thObj, lst = thKind === "lt" ? "lights" : thKind === "fx" ? "fx" : "tenken"; closeThing(); window.SAME1047.hold(lst, oo); }); }   /* CAD-1047 */
    var x = mk("×", closeThing); x.style.padding = "0"; x.style.width = "44px";
    if (o.k === "stair" && window.stairWarn748){ var W749 = stairWarn748(o); if (W749.length){ thBar.style.flexWrap = "wrap"; thBar.insertAdjacentHTML("afterbegin", stairWarnHtml748(W749)); } }   /* CAD-749 */
    adjRow(thBar, B);   /* CAD-700：置いた後の微調整（位置・高さを数字で、矢印で10mmずつ、消す） */
    return { ok: true, kind: kind, label: lab };
  }
  /* CAD-734：平面図で浴室の入口を直す（同じ帯の中で。押すたびに書き直す） */
  function ubPlan(z){
    if (!thBar || !window.UBD734) return;
    var B = "flex:0 0 auto;min-height:44px;padding:0 10px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13.5px;font-weight:800;color:var(--ink,#18202A)";
    var again = function(){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} ubPlan(z); };
    thBar.style.flexWrap = "wrap";
    thBar.innerHTML = '<div style="flex:1 1 100%;min-width:0;font-size:13px;font-weight:800">' + UBD734.label(z) + "</div>";
    UBD734.acts(z, again).forEach(function(a){ var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; b.style.cssText = B + (a[2] ? ";color:#B91C1C" : ""); b.onclick = a[1]; thBar.appendChild(b); });
    var x = document.createElement("button"); x.type = "button"; x.textContent = "戻る"; x.style.cssText = B; x.onclick = function(){ thBar.style.flexWrap = ""; var j = thIdx(); if (j >= 0) openThing("tk", j); }; thBar.appendChild(x);
  }
  function thList(){ return thKind === "lt" ? (S.lights || []) : thKind === "fx" ? (S.fx || []) : (S.tenken || []); }
  function thIdx(){ var L = thList(), j = L.indexOf(thObj); if (j < 0 && thNid){ for (var q = 0; q < L.length; q++) if (L[q] && L[q].nid === thNid){ thObj = L[q]; j = q; break; } } return j; }   /* 書く窓口で物が入れ替わっても、名札で同じ物を追う */
  var thNid = null;
  /* ===== CAD-700：置いた後の微調整 =====
     壁の物：壁の端から（横の壁は左の端、縦の壁は上の端から）・床からの高さ（点の物だけ）・矢印で壁に沿って10mm。
     照明・設備：左の壁から・上の壁から（壁の面まで。設備は外形の端から、照明は真ん中から）・矢印で上下左右に10mm。
     書き方は今の書く窓口 MADO.write の set／remove（戻す1回で戻る）。設備は今の moveTenken で外形の中に収める */
  function fxName(k){ var nm = k; try { (window.KAKU2.puts() || []).forEach(function(g){ g[1].forEach(function(it){ if (it[0] === "fx" && it[1] === k) nm = it[2]; }); }); } catch(e){} return nm; }
  function rdNow(){ try { return window.MADO.read(); } catch(e){ return null; } }
  function adjInfo(){
    thIdx(); var o = thObj, r = rdNow(); if (!o || !r || !r.ok) return null;
    if (thKind === "fx"){
      var t = null; (r.things || []).forEach(function(q){ if (q.list === "fx" && q.id === o.nid) t = q; }); if (!t) return null;
      var w = null; (r.walls || []).forEach(function(q){ if (q.id === t.wall) w = q; }); if (!w) return null;
      var hz = Math.abs(w.uy) < .5, fwd = hz ? w.ux > 0 : w.uy > 0, len = typeof t.len === "number" ? t.len : 0, u = typeof t.u === "number" ? t.u : 0;
      return { fx: true, t: t, w: w, hz: hz, fwd: fwd, len: len, u: u, pos: fwd ? u : w.len - u - len, posLab: hz ? "左の端から" : "上の端から", z: (typeof t.z === "number" && fxPt(t.kind)) ? t.z : null };
    }
    var ex = [0, 0]; if (thKind === "k" && typeof tkExt === "function"){ try { ex = tkExt(o); } catch(e){} }
    var L = null, T = null, R = null, B = null;
    (r.walls || []).forEach(function(w){
      if (!w.a || w.state === "remove" || w.t === "z") return; var b = [w.a[0] + w.ux * w.len, w.a[1] + w.uy * w.len], th = (w.th || 120) / 2;
      if (Math.abs(w.ux) < .01){ var y0 = Math.min(w.a[1], b[1]), y1 = Math.max(w.a[1], b[1]), xf = w.a[0] + th, xr = w.a[0] - th; if (o.y >= y0 - 1 && o.y <= y1 + 1 && xf <= o.x - ex[0] + 1 && (L == null || xf > L)) L = xf; if (o.y >= y0 - 1 && o.y <= y1 + 1 && xr >= o.x + ex[0] - 1 && (R == null || xr < R)) R = xr; }
      else if (Math.abs(w.uy) < .01){ var x0 = Math.min(w.a[0], b[0]), x1 = Math.max(w.a[0], b[0]), yf = w.a[1] + th, yb = w.a[1] - th; if (o.x >= x0 - 1 && o.x <= x1 + 1 && yf <= o.y - ex[1] + 1 && (T == null || yf > T)) T = yf; if (o.x >= x0 - 1 && o.x <= x1 + 1 && yb >= o.y + ex[1] - 1 && (B == null || yb < B)) B = yb; }
    });
    return { fx: false, ex: ex, L: L, T: T, R: R, B: B,   /* CAD-1171：右・下の壁の面も（部屋の真ん中へ） */ left: L == null ? null : o.x - ex[0] - L, top: T == null ? null : o.y - ex[1] - T };
  }
  function fxPt(k){ try { return !!(typeof FK !== "undefined" && FK[k] && FK[k][1] === "pt"); } catch(e){ return false; } }
  function wrSet(c){ var m = window.MADO; if (!m || !thObj || !thObj.nid) return false; c.op = "set"; c.id = thObj.nid; var r = null; try { r = m.write([c]); } catch(e){ warn("微調整", e); } try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} return !!(r && r.ok); }
  function nudge(dx, dy){
    var A2 = adjInfo(); if (!A2) return { ok: false };
    if (A2.fx){
      var d = A2.hz ? dx : dy; if (!d) return { ok: false }; var du = A2.fwd ? d : -d, nu = Math.max(0, Math.min(A2.w.len - A2.len, A2.u + du));
      if (Math.abs(nu - A2.u) < .5) return { ok: false }; var ok = wrSet({ u: Math.round(nu) }); reopenThing(); return { ok: ok };
    }
    var o = thObj, ok2 = false;
    if (thKind === "k"){ try { pushUndo(); var bf833 = { x: o.x, y: o.y, w: o.w }; if (typeof moveTenken === "function") moveTenken(o, dx, dy); else { o.x += dx; o.y += dy; } if (typeof tkFit830 === "function") tkFit830(o); var h833 = (typeof tkOpenHit830 === "function") ? tkOpenHit830(o) : null; if (h833){ Object.assign(o, bf833); say("そこは" + h833.name + "の前なので置けません"); } save(); if (typeof drawPlan === "function") drawPlan(); ok2 = true; } catch(e){ warn("設備を動かす", e); } }
    else ok2 = wrSet({ x: Math.round(o.x + dx), y: Math.round(o.y + dy) });
    reopenThing(); return { ok: ok2 };
  }
  function setPos(which, v){
    var A2 = adjInfo(); if (!A2 || !(v >= 0)) return { ok: false };
    if (A2.fx){
      if (which === "z") return { ok: wrSet({ z: Math.round(v) }) };
      var nu = A2.fwd ? v : A2.w.len - v - A2.len; nu = Math.max(0, Math.min(A2.w.len - A2.len, nu)); return { ok: wrSet({ u: Math.round(nu) }) };
    }
    var o = thObj, dx = 0, dy = 0;
    if (which === "left"){ if (A2.L == null) return { ok: false }; dx = A2.L + A2.ex[0] + v - o.x; }
    else { if (A2.T == null) return { ok: false }; dy = A2.T + A2.ex[1] + v - o.y; }
    if (thKind === "k"){ try { pushUndo(); var bf833b = { x: o.x, y: o.y, w: o.w }; if (typeof moveTenken === "function") moveTenken(o, Math.round(dx), Math.round(dy)); if (typeof tkFit830 === "function") tkFit830(o); var h833b = (typeof tkOpenHit830 === "function") ? tkOpenHit830(o) : null; if (h833b){ Object.assign(o, bf833b); say("そこは" + h833b.name + "の前なので置けません"); save(); if (typeof drawPlan === "function") drawPlan(); return { ok: false, why: "msg" }; } save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ return { ok: false }; } return { ok: true }; }
    return { ok: wrSet({ x: Math.round(o.x + dx), y: Math.round(o.y + dy) }) };
  }
  function padFor(which, title, cur){
    if (typeof openPad !== "function") return;
    openPad({ title: title, sub: which === "z" ? "床から物の真ん中まで" : thKind === "fx" ? "壁の端から物まで（芯ではなく、仕上がった壁の内側の目安）" : "壁の面から" + (thKind === "k" ? "設備の端" : "照明の真ん中") + "まで", unit: "mm", std: false, value: Math.round(cur || 0), done: function(v){ if (v == null) return; var r = setPos(which, v); say(r.ok ? title + "を " + Math.round(v).toLocaleString("ja-JP") + "mm にしました（戻すで戻せます）" : title + "は変えられませんでした"); reopenThing(); } });
  }
  function adjRow(bar, B){
    var A2 = adjInfo(); if (!A2) return;
    var row = document.createElement("div"); row.className = "k847adj"; row.style.cssText = "display:flex;gap:6px;align-items:center;width:100%;margin-top:6px";
    var S2 = B.replace("padding:0 12px", "padding:0 8px").replace("font-size:14px", "font-size:13px");
    var mk2 = function(t, fn, wide){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = S2 + (wide ? ";flex:1 1 0;min-width:0" : ";flex:0 0 44px;padding:0"); b.onclick = fn; b.dataset.k847 = /^[◀▶▲▼]$/.test(t) ? "arr" : /^高さ/.test(t) ? "z" : t === "消す" ? "del" : "num"; row.appendChild(b); return b; };
    if (A2.fx){
      mk2(A2.posLab.replace("の端から", "から") + " " + Math.round(A2.pos), function(){ padFor("pos", A2.posLab, adjInfo().pos); }, true);
      if (A2.z != null) mk2("高さ " + Math.round(A2.z), function(){ padFor("z", "床からの高さ", adjInfo().z); }, true);
      if (A2.hz){ mk2("◀", function(){ nudge(-10, 0); }); mk2("▶", function(){ nudge(10, 0); }); }
      else { mk2("▲", function(){ nudge(0, -10); }); mk2("▼", function(){ nudge(0, 10); }); }
    } else {
      if (A2.left != null) mk2("左から " + Math.round(A2.left), function(){ padFor("left", "左の壁から", adjInfo().left); }, true);
      if (A2.top != null) mk2("上から " + Math.round(A2.top), function(){ padFor("top", "上の壁から", adjInfo().top); }, true);
      mk2("◀", function(){ nudge(-10, 0); }); mk2("▲", function(){ nudge(0, -10); }); mk2("▼", function(){ nudge(0, 10); }); mk2("▶", function(){ nudge(10, 0); });
    }
    var del = mk2("消す", function(){ delThing(); }); del.style.color = "#C62828"; del.style.flex = "0 0 auto"; del.style.padding = "0 10px";
    bar.style.flexWrap = "wrap"; bar.appendChild(row);
    bar.dataset.sig = adjSig();
  }
  function adjSig(){ var A2 = adjInfo(); return A2 ? [Math.round(A2.pos || 0), Math.round(A2.z || 0), Math.round(A2.left || 0), Math.round(A2.top || 0)].join(",") : ""; }
  function delThing(){
    var m = window.MADO, o = thObj; if (!o) return { ok: false };
    var ok = false;
    if (o.nid && m){ try { var r = m.write([{ op: "remove", id: o.nid }]); ok = !!(r && r.ok); } catch(e){ warn("消す", e); } }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    say(ok ? "消しました（戻すで戻せます）" : "消せませんでした"); closeThing(); return { ok: ok };
  }
  function setAct(a){
    var m = window.MADO; if (!thObj || !thObj.nid || !m) return { ok: false };
    if ((thObj.act || "new") === a) return { ok: true, same: true };
    var r = m.write([{ op: "set", id: thObj.nid, act: a }]); if (!r || !r.ok){ say("変えられませんでした"); return { ok: false }; }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    say("照明を「" + ACT[a] + "」にしました（戻すで戻せます）"); reopenThing(); return { ok: true };
  }
  function railDir(){
    if (!thObj) return { ok: false };
    try { pushUndo(); thObj.dir = thObj.dir === "v" ? "h" : "v"; if (typeof moveLight476 === "function") moveLight476(thObj, 0, 0); save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("レールの向き", e); return { ok: false }; }
    reopenThing(); return { ok: true, dir: thObj.dir };
  }
  function turnStair(){
    if (!thObj) return { ok: false };
    var ord = ["n", "e", "s", "w"], k = ord.indexOf(thObj.dir || "n");
    try { pushUndo(); thObj.dir = ord[(k + 1) % 4]; if (typeof moveTenken === "function") moveTenken(thObj, 0, 0); save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("階段を回す", e); return { ok: false }; }
    reopenThing(); return { ok: true, dir: thObj.dir };
  }
  function tkSize(key){
    var o = thObj; if (!o || typeof openPad !== "function") return { ok: false };
    var nm = ""; try { nm = (typeof TKN !== "undefined" && TKN[o.k]) || o.k; } catch(e){ nm = o.k; }
    var sp830 = null; if (key === "w" && typeof tkFit830 === "function"){ try { var cl833 = Object.assign({}, o, { w: 99999 }), f0 = tkFit830(cl833, true); if (f0) sp830 = { span: cl833.w, door: !!f0.door }; } catch(e){} }   /* CAD-830/833：壁と壁の間（内法）。同じ壁にドア・開口があれば、それをよけた長さ */
    var apply830 = function(v){
      var f = null, bf = { x: o.x, y: o.y, w: o.w, d: o.d };
      try { pushUndo(); o[key] = Math.round(v); if (typeof moveTenken === "function") moveTenken(o, 0, 0); if (typeof tkFit830 === "function") f = tkFit830(o, true);
        var hit = (typeof tkOpenHit830 === "function") ? tkOpenHit830(o) : null;
        if (hit){ Object.assign(o, bf); save(); if (typeof drawPlan === "function") drawPlan(); say(nm + "をこの大きさにすると、" + hit.name + "の前をふさぎます。ふさがない大きさにしてください（元のままです）"); reopenThing(); return; }   /* CAD-833 */
        save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("設備の大きさ", e); return; }
      if (f && f.cut && f.door) say(nm + "はドア・開口をよけると " + f.span.toLocaleString("ja-JP") + "mm までしか入らないので、" + o.w.toLocaleString("ja-JP") + "mm にしました（戻すで戻せます）");
      else if (f && f.cut) say(nm + "は壁と壁の間（内法）" + f.span.toLocaleString("ja-JP") + "mm までしか入らないので、" + o.w.toLocaleString("ja-JP") + "mm にしました。図面の寸法は壁の芯から芯なので、壁の厚みぶん短くなります（戻すで戻せます）");
      else say(nm + "の" + (key === "w" ? "幅" : "奥行") + "を " + Math.round(o[key]).toLocaleString("ja-JP") + "mm にしました" + (f && f.moved ? "（壁にめり込まないよう内側へ寄せました）" : "") + "（戻すで戻せます）");
      reopenThing();
    };
    openPad({   /* パッドは、新しい図面が開いている間は KAKU2 の印（k2z）で一番手前に出る */ title: nm + "の" + (key === "w" ? "幅" : "奥行"), sub: key === "w" ? ("壁に沿った長さ（mm）" + (sp830 ? (sp830.door ? "。ドア・開口をよけた壁と壁の間は " : "。壁と壁の間（内法）は ") + sp830.span.toLocaleString("ja-JP") + "mm" : "")) : "壁からの出（mm）", unit: "mm", value: o[key] || "",
      extra: sp830 ? [{ label: "壁から壁まで（" + (Math.floor(sp830.span / 5) * 5).toLocaleString("ja-JP") + "）", fn: function(){ try { closePad(); } catch(e){} apply830(Math.floor(sp830.span / 5) * 5); } }] : undefined,
      done: function(v){
      if (v == null || !(v >= 100) || v > 6000 || v === o[key]) return;
      apply830(v);
    } });
    return { ok: true };
  }
  var adjQuiet = false;   /* CAD-753：立体から同じ微調整を使う時は、平面図の帯を開き直さない */
  function withThing753(kind, obj, fn){ var k0 = thKind, o0 = thObj, n0 = thNid; thKind = kind; thObj = obj; thNid = obj && obj.nid; adjQuiet = true; try { return fn(); } finally { adjQuiet = false; thKind = k0; thObj = o0; thNid = n0; } }
  /* 動かした後、置けない所（ドアの開く所・戸袋など）になったら元に戻して理由を返す */
  function guard753(obj, kind, before){
    if (kind !== "fx" || !window.KAKU2 || !KAKU2.clashOf || !obj || !obj.nid) return { ok: true };
    var cl = null; try { cl = KAKU2.clashOf(obj.nid); } catch(e){}
    if (!cl) return { ok: true };
    try { var m = window.MADO; if (m) m.write([Object.assign({ op: "set", id: obj.nid }, before)]); } catch(e){}
    return { ok: false, why: KAKU2.clashMsg ? KAKU2.clashMsg(cl) : "ここには置けません" };
  }
  /* CAD-1171（翔伍 12/16「窓とか、ライトとか部屋の芯に一発でおけるボタンがほしい」）：
     照明・点検口など＝部屋の真ん中（左右・上下の壁の面の真ん中）へ。窓・ドア＝その部屋の中の壁（直角に当たる壁の面から面まで）の真ん中へ */
  function mid1171(){
    var A2 = adjInfo(); if (!A2 || A2.fx) return { ok: false, why: "真ん中が分かりません" };
    if (A2.L == null || A2.R == null || A2.T == null || A2.B == null) return { ok: false, why: "まわりの壁が見つからないので、真ん中が分かりません" };
    var o = thObj, nx = Math.round((A2.L + A2.R) / 2), ny = Math.round((A2.T + A2.B) / 2), dx = nx - o.x, dy = ny - o.y;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return { ok: false, why: "もう部屋の真ん中です" };
    var r1 = setPos("left", nx - A2.ex[0] - A2.L); var r2 = setPos("top", ny - A2.ex[1] - A2.T);
    return { ok: !!((r1 && r1.ok) || (r2 && r2.ok)) };
  }
  function sashMid1171(o){   /* 窓・ドアの新しい pos（壁の始めから窓の端まで）。分からなければ null */
    if (!o || !o.host || typeof hostSeg !== "function") return null; var sg = hostSeg(o.host), r = rdNow(); if (!sg || !r || !r.ok) return null;
    var Lh = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]); if (!(Lh > 0)) return null; var ux = (sg[1][0] - sg[0][0]) / Lh, uy = (sg[1][1] - sg[0][1]) / Lh;
    var c = (+o.pos || 0) + o.w / 2, lo = 0, hi = Lh;
    (r.walls || []).forEach(function(w){
      if (!w.a || w.state === "remove" || w.t === "z" || !(w.len > 0) || w.form === "open") return; if (Math.abs(w.ux * ux + w.uy * uy) > .02) return;   /* 直角の壁だけ */
      var den = ux * w.uy - uy * w.ux; if (Math.abs(den) < 1e-6) return;
      var qx = w.a[0] - sg[0][0], qy = w.a[1] - sg[0][1], t = (qx * w.uy - qy * w.ux) / den, s2 = (qx * uy - qy * ux) / den, th = (w.th || 120) / 2, hth = 200;   /* t＝壁の線の上の場所、s2＝相手の壁の上の場所 */
      if (s2 < -hth || s2 > w.len + hth) return;   /* 相手の壁がこの壁まで届いている（T字・L字） */
      if (t < c && t + th > lo && t + th < c) lo = t + th; if (t > c && t - th < hi && t - th > c) hi = t - th;
    });
    if (lo === 0 && hi === Lh) return null;
    var np = Math.round((lo + hi) / 2 - o.w / 2); return Math.max(0, Math.min(Lh - o.w, np));
  }
  /* CAD-1172（翔伍 12/16 ダウンライトの通り・「数を選ぶと等間隔に並ぶ」）：選んだ照明と同じ種類の照明を、その部屋に n 灯、等間隔（壁からは間の半分）に並べ直す。
     足りない分は選んだ物を写して足し、多い分は消す（戻すで戻せる）。長い方に列を多く */
  var LAY1172 = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [3, 2], 8: [4, 2], 9: [3, 3], 12: [4, 3] };
  function arrange1172(n){
    var A2 = adjInfo(), o = thObj; if (!A2 || A2.fx || !o || !LAY1172[n]) return { ok: false, why: "並べられません" };
    if (A2.L == null || A2.R == null || A2.T == null || A2.B == null) return { ok: false, why: "まわりの壁が見つからないので、並べられません" };
    var W = A2.R - A2.L, D = A2.B - A2.T, cr = LAY1172[n].slice(); if (W < D) cr = [cr[1], cr[0]];
    var P = []; for (var j = 0; j < cr[1]; j++) for (var i = 0; i < cr[0]; i++) P.push([Math.round((A2.L + W * (i + .5) / cr[0]) / 5) * 5, Math.round((A2.T + D * (j + .5) / cr[1]) / 5) * 5]);
    var same = (S.lights || []).filter(function(q){ return q && q.k === o.k && (q.act || "new") !== "remove" && q.x > A2.L && q.x < A2.R && q.y > A2.T && q.y < A2.B; });
    if (same.indexOf(o) < 0) same.unshift(o); else { same.splice(same.indexOf(o), 1); same.unshift(o); }
    pushUndo();
    P.forEach(function(p, k){ var q = same[k]; if (!q){ q = JSON.parse(JSON.stringify(o)); delete q.nid; S.lights.push(q); } q.x = p[0]; q.y = p[1]; });
    same.slice(P.length).forEach(function(q){ var ix = S.lights.indexOf(q); if (ix >= 0) S.lights.splice(ix, 1); });
    try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    return { ok: true, n: P.length, cols: cr[0], rows: cr[1] };
  }
  function arrangePick1172(box, kind, obj, done){   /* 数の札を並べる（立体と平面図で同じ見た目） */
    box.textContent = ""; var B = "flex:1 1 0;min-width:40px;min-height:44px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#fff;font:inherit;font-size:15px;font-weight:800;color:var(--ai,#2563B0)";
    var lab = document.createElement("div"); lab.style.cssText = "flex:1 1 100%;font-size:12px;font-weight:800;color:var(--sub,#5B6673)"; lab.textContent = "部屋に何灯？（等間隔に並べます。壁からは間の半分）"; box.appendChild(lab);
    [2, 3, 4, 6, 8, 9].forEach(function(n){ var b = document.createElement("button"); b.type = "button"; b.style.cssText = B; b.textContent = n + "灯"; b.onclick = function(){ var r = withThing753(kind, obj, function(){ return arrange1172(n); }); done(r); }; box.appendChild(b); });
    var x = document.createElement("button"); x.type = "button"; x.style.cssText = B.replace("var(--ai,#2563B0);background:#fff", "var(--line,#DCE3EB);background:#fff").replace("color:var(--ai,#2563B0)", "color:var(--ink,#18202A)"); x.textContent = "やめる"; x.onclick = function(){ done(null); }; box.appendChild(x);
  }
  var ADJ753 = {
    arrangePick: arrangePick1172,
    mid: function(kind, obj){ return withThing753(kind, obj, mid1171); },
    sashMid: sashMid1171,
    info: function(kind, obj){ return withThing753(kind, obj, adjInfo); },
    moveU: function(kind, obj, du){ return withThing753(kind, obj, function(){ var A2 = adjInfo(); if (!A2 || !A2.fx) return { ok: false }; var nu = Math.max(0, Math.min(A2.w.len - A2.len, A2.u + du)); if (Math.abs(nu - A2.u) < .5) return { ok: false, why: "壁の端です" }; var bf = { u: Math.round(A2.u) }; wrSet({ u: Math.round(nu) }); return guard753(obj, kind, bf); }); },
    moveZ: function(kind, obj, dz){ return withThing753(kind, obj, function(){ var A2 = adjInfo(); if (!A2 || !A2.fx || A2.z == null) return { ok: false }; var nz = Math.max(0, A2.z + dz); var bf = { z: Math.round(A2.z) }; wrSet({ z: Math.round(nz) }); return guard753(obj, kind, bf); }); },
    nudge: function(kind, obj, dx, dy){ return withThing753(kind, obj, function(){ return nudge(dx, dy); }); },
    set: function(kind, obj, which, v){ return withThing753(kind, obj, function(){ var A2 = adjInfo(); var bf = A2 && A2.fx ? { u: Math.round(A2.u), z: A2.z != null ? Math.round(A2.z) : undefined } : null; var r = setPos(which, v); if (bf && r && r.ok){ if (bf.z === undefined) delete bf.z; return guard753(obj, kind, bf); } return r || { ok: false }; }); }
  };
  function reopenThing(){ if (adjQuiet) return; var o = thObj, kd = thKind; setTimeout(function(){ if (thObj !== o) return; var j = thIdx(); if (j >= 0) openThing(kd, j); else closeThing(); }, 60); }
  function closeThing(){ thObj = null; thKind = ""; thNid = null; if (thBar && thBar.parentNode) thBar.parentNode.removeChild(thBar); }

  /* ===== 3d. ドア・窓の帯（変える・向き・状態） ===== */
  var sashBar = null, sashObj = null;
  function sashAt(p){   /* 今の pickCands の建具と同じ近さ（26px・ドアは中心も見る）を、新しい図面の大きさで */
    if (typeof hostSeg !== "function") return -1;
    var rad = Math.min(26 * pxmm(), 250), best = -1, bd = Infinity;   /* CAD-691：引いて見ている時に指の26pxが図面で300mmを超え、ドアのとなりの部屋（トイレなど）のタップまでドアに取られていた。250mmまで */
    (S.sashes || []).forEach(function(sa, i){
      if (!sa.drawn || !sa.host) return; var sg = hostSeg(sa.host); if (!sg) return;
      var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L];
      var a = [sg[0][0] + u[0] * sa.pos, sg[0][1] + u[1] * sa.pos], b = [a[0] + u[0] * sa.w, a[1] + u[1] * sa.w], dd = segD(p[0], p[1], a, b);
      if (typeof typeOf === "function" && typeOf(sa) === "door"){ var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; dd = Math.min(dd, Math.max(0, Math.hypot(p[0] - m[0], p[1] - m[1]) - sa.w * 0.45)); }
      if (dd < rad && dd < bd){ bd = dd; best = i; }
    });
    return best;
  }
  /* CAD-694：窓の付属のシート（雨戸・窓シャッター・面格子・霧除け）。押すたびに付ける／外す。戻す1回で戻る */
  function accSheet(){
    var sa = sashObj; if (!sa) return;
    var a = sa.acc || {}, on = function(k, v){ return a[k] === v; };
    var it = [["amado", "m", "雨戸（手動）"], ["amado", "e", "窓シャッター（電動）"], ["koshi", 1, "面格子"], ["kiri", 1, "霧除け（窓上の庇）"]];
    $("mbox").innerHTML = "<h3>窓の付属</h3><p class='hint' style='margin:2px 0 8px'>" + String(sashLab(sa)).replace(/[<&]/g, "") + "。押すと付く／もう一度で外れます。見積に窓1か所ずつ入ります</p>"
      + '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">' + it.map(function(q, n){ return '<button type="button" class="btn sub" data-acc694="' + n + '" aria-pressed="' + on(q[0], q[1]) + '" style="min-height:48px' + (on(q[0], q[1]) ? ";background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : "") + '">' + (on(q[0], q[1]) ? "✓ " : "") + q[2] + "</button>"; }).join("") + "</div>"
      + '<div class="row" style="margin-top:10px"><button type="button" class="btn" id="acc694Ok" style="width:100%;min-height:46px">閉じる</button></div>';
    $("modal").hidden = false;
    $("acc694Ok").onclick = function(){ $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-acc694]").forEach(function(b){ b.onclick = function(){ var q = it[+b.dataset.acc694]; setAcc(q[0], q[1]); accSheet(); }; });
  }
  function setAcc(k, v){
    var sa = sashObj; if (!sa || (S.sashes || []).indexOf(sa) < 0) return { ok: false };
    try { pushUndo(); var a = Object.assign({}, sa.acc || {}); if (a[k] === v) delete a[k]; else a[k] = v; if (Object.keys(a).length) sa.acc = a; else delete sa.acc; save(); } catch(e){ warn("窓の付属", e); return { ok: false }; }
    return { ok: true, acc: sa.acc || null };
  }
  function sashLab(sa){ try { return (typeof sashLabel === "function" ? sashLabel(sa) : (sa.name || sa.cat)) + "　" + sa.w + "×" + sa.h; } catch(e){ return sa.cat + " " + sa.w; } }
  /* CAD-712：窓・ドアの大きさを後から変える。同じ物（種類・形・大きさが同じ）が他にもあれば「全部まとめて」も選べる */
  function sameAs(sa){ return (S.sashes || []).filter(function(o){ return o !== sa && o.cat === sa.cat && o.name === sa.name && o.w === sa.w && o.h === sa.h; }); }
  function sizeRows(sa){
    var W = ["掃き出し", "腰窓", "小窓", "FIX"];
    return (typeof SASH !== "undefined" ? SASH : []).filter(function(x){ return W.indexOf(sa.cat) >= 0 ? W.indexOf(x.cat) >= 0 && x.cat === sa.cat : (x.cat === sa.cat && x.name === sa.name); });
  }
  /* CAD-713：まとめて変える物は、図面でタップして選ぶ（全部同じことは少ないため） */
  var multi = null, multiBar = null;
  function grp(o){ return ["掃き出し", "腰窓", "小窓", "FIX"].indexOf(o.cat) >= 0 ? "win" : o.cat + "|" + o.name; }
  function markMulti(){
    if (!A) return; while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild);
    (multi || []).forEach(function(sa){ if ((S.sashes || []).indexOf(sa) < 0 || typeof hostSeg !== "function") return; var sg = hostSeg(sa.host); if (!sg) return;
      var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L];
      var l = document.createElementNS(NS, "line"); l.setAttribute("class", "k3sel");
      l.setAttribute("x1", sg[0][0] + u[0] * sa.pos); l.setAttribute("y1", sg[0][1] + u[1] * sa.pos); l.setAttribute("x2", sg[0][0] + u[0] * (sa.pos + sa.w)); l.setAttribute("y2", sg[0][1] + u[1] * (sa.pos + sa.w));
      l = box737(l); A.ov.appendChild(l); });
  }
  function multiEnd(){ multi = null; if (multiBar && multiBar.parentNode) multiBar.parentNode.removeChild(multiBar); if (A) while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild); }
  function multiShow(){
    if (!A || !multi) return;
    if (!multiBar){ multiBar = document.createElement("div"); multiBar.id = "k3MultiBar"; }
    multiBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:#fff;border:1px solid var(--ai,#2563B0);box-shadow:0 2px 10px rgba(24,32,42,.12)";
    if (!A.mid.contains(multiBar)) A.mid.appendChild(multiBar);
    var B = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    multiBar.innerHTML = '<div style="flex:1 1 auto;min-width:0;font-size:13px;font-weight:800;line-height:1.3">' + multi.length + 'か所えらび中<br><span style="font-size:11px;font-weight:700;color:var(--sub,#5B6673)">まとめて変える物をタップ</span></div>';
    var b1 = document.createElement("button"); b1.type = "button"; b1.textContent = "大きさを決める"; b1.style.cssText = B + ";border-color:var(--ai,#2563B0);background:#F3F7FC;color:var(--ai,#2563B0)"; b1.onclick = function(){ sizeSheet(true); }; multiBar.appendChild(b1);
    var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = "やめる"; b2.style.cssText = B; b2.onclick = function(){ multiEnd(); }; multiBar.appendChild(b2);
    markMulti();
  }
  function multiStart(){ var sa = sashObj; if (!sa) return; closeSash(); sashObj = sa; multi = [sa]; multiShow(); say("ほかに同じ大きさにしたい物をタップしてください"); }
  function multiTap(si){
    var o = (S.sashes || [])[si]; if (!o || !multi) return;
    var k = multi.indexOf(o);
    if (k >= 0){ if (multi.length > 1) multi.splice(k, 1); }
    else if (grp(o) !== grp(multi[0])) { say("種類が違う物は一緒に変えられません（窓は窓、ドアは同じ種類のドアどうし）"); return; }
    else multi.push(o);
    multiShow();
  }
  function setSize(w, h, list){
    var sa = sashObj; if (!sa || (S.sashes || []).indexOf(sa) < 0 || !(w > 0) || !(h > 0)) return { ok: false };
    var L = (list && list.length ? list : [sa]).filter(function(o){ return (S.sashes || []).indexOf(o) >= 0; });
    try { pushUndo(); L.forEach(function(o){ o.w = Math.round(w); o.h = Math.round(h); if (o.cat705) delete o.cat705; try { sashYobi1215(o); } catch(e){} }); save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("大きさ", e); return { ok: false }; }
    say((L.length > 1 ? L.length + "か所を" : "") + Math.round(w) + "×" + Math.round(h) + "にしました（戻すで戻せます）");
    return { ok: true, n: L.length };
  }
  function sizeSheet(isMulti){
    var sa = sashObj; if (!sa) return;
    var R = sizeRows(sa), same = sameAs(sa).length, list = isMulti && multi ? multi.slice() : null;
    var T = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:60px;padding:6px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:16px;font-weight:800;color:var(--ink,#18202A)";
    var draw = function(){
      $("mbox").innerHTML = "<h3>大きさ</h3><p class='hint' style='margin:2px 0 8px'>" + String(sashLab(sa)).replace(/[<&]/g, "") + "（幅×高さ・枠の外の寸法）</p>"
        + (list ? '<p style="margin:0 0 8px;font-size:13px;font-weight:800;color:var(--ai,#2563B0)">選んだ ' + list.length + 'か所をまとめて変えます</p>' : ((S.sashes || []).length > 1 ? '<button type="button" id="sz712All" style="width:100%;min-height:44px;margin-bottom:8px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#F3F7FC;color:var(--ai,#2563B0);font:inherit;font-size:14px;font-weight:800">ほかの物もタップして選んで、まとめて変える</button>' : ""))
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + R.map(function(x, n){ var on = x.w === sa.w && x.h === sa.h; return '<button type="button" data-sz712="' + n + '" style="' + T + (on ? ";border-color:var(--ai,#2563B0);background:#E6EFFA;color:var(--ai,#2563B0)" : "") + '">' + x.w.toLocaleString("ja-JP") + " × " + x.h.toLocaleString("ja-JP") + (/\d{5}/.test(x.name) ? '<span style="font-size:11px;color:var(--sub,#5B6673)">' + x.name + "</span>" : "") + "</button>"; }).join("")
        + '<button type="button" id="sz712Pad" style="' + T + '"><span style="font-size:14px">寸法を入れる</span><span style="font-size:11px;color:var(--sub,#5B6673)">幅と高さを数字で</span></button></div>'
        + '<div class="row" style="margin-top:10px"><button type="button" class="btn" id="sz712Ok" style="width:100%;min-height:46px">閉じる</button></div>';
      $("modal").hidden = false;
      $("sz712Ok").onclick = function(){ $("modal").hidden = true; };
      if ($("sz712All")) $("sz712All").onclick = function(){ $("modal").hidden = true; multiStart(); };
      $("mbox").querySelectorAll("[data-sz712]").forEach(function(b){ b.onclick = function(){ var x = R[+b.dataset.sz712]; $("modal").hidden = true; setSize(x.w, x.h, list); if (list) multiEnd(); }; });
      $("sz712Pad").onclick = function(){
        $("modal").hidden = true; var all = list;
        if (typeof openPad !== "function") return;
        openPad({ title: "幅（枠外・W）", unit: "mm", value: sa.w, done: function(w){ if (!w) return; openPad({ title: "高さ（枠外・H）", unit: "mm", value: sa.h, done: function(h){ if (!h) return; setSize(w, h, all); if (all) multiEnd(); } }); } });
      };
    };
    draw();
  }
  function openSash(i){
    if (!A || busyG() || editing) return { ok: false };
    var sa = (S.sashes || [])[i]; if (!sa) return { ok: false };
    sashObj = sa;
    if (!sashBar){ sashBar = document.createElement("div"); sashBar.id = "k3SashBar"; sashBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(sashBar)) A.mid.appendChild(sashBar);
    var lab = sashLab(sa); sashBar.dataset.lab = lab + "|" + (sa.flip || 0);
    var B = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    sashBar.innerHTML = '<div style="flex:1 1 100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:800">' + String(lab).replace(/[<&]/g, "") + "</div>"; sashBar.style.flexWrap = "wrap";   /* CAD-723：ボタンが増えたので2段に */
    var mk = function(t, fn){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B; b.onclick = fn; sashBar.appendChild(b); return b; };
    var idx = function(){ return (S.sashes || []).indexOf(sashObj); };
    mk("種類", function(){ var j = idx(); if (j < 0) return; var so = S.sashes[j]; if (window.KAKU2 && KAKU2.choose) KAKU2.choose({ where: so.host && so.host.t === "e" ? "ext" : "part", room: "", replace: j }); else if (typeof changeSheet === "function") changeSheet(j); });   /* CAD-723：立体と同じ小分けの選び方で種類を替える */
    mk("大きさ", function(){ sizeSheet(); });   /* CAD-712 */
    mk("部屋の芯へ", function(){ var so = sashObj, np = sashMid1171(so), msg = null; if (!so) return;   /* CAD-1171：その部屋の中の壁の真ん中へ */
      if (np == null) msg = "この部屋の壁の端が分からないので、芯が出せません"; else if (Math.abs(np - (+so.pos || 0)) < 1) msg = "もう部屋の芯です";
      else { var hit = (S.sashes || []).some(function(q){ return q !== so && q.drawn && q.host && so.host && q.host.t === so.host.t && q.host.i === so.host.i && np < q.pos + q.w && np + so.w > q.pos; });
        if (hit) msg = "芯へ動かすと、隣のドア・窓に重なります";
        else { var p0 = so.pos; pushUndo(); so.pos = np; save(); try { var cl = KAKU2.clashOf && so.nid && KAKU2.clashOf(so.nid); if (cl){ so.pos = p0; save(); msg = KAKU2.clashMsg ? KAKU2.clashMsg(cl) : "芯には動かせません"; } } catch(e){} try { drawPlan(); } catch(e){} } }
      if (msg){ try { toast(msg); } catch(e){} } else { try { toast("部屋の芯へ動かしました（戻すで戻せます）"); } catch(e){} var j = idx(); if (j >= 0) openSash(j); } });
    if (window.KS1213 && KS1213.isMado(sa)){   /* CAD-1213：窓枠（立体の帯と同じ呼び方） */
      mk("窓枠：" + (sa.waku1135 === "cloth" ? "クロス巻き" : "あり"), function(){ var so = sashObj; if (!so) return; var c = so.waku1135 === "cloth"; quick737(function(){ if (c) delete so.waku1135; else so.waku1135 = "cloth"; }, c ? "この窓は窓枠ありにしました" : "この窓はクロス巻き（3方クロス・下はカウンター）にしました"); var j = idx(); if (j >= 0) openSash(j); });
      if (sa.waku1135 !== "cloth") mk("窓枠の種類", function(){ KS1213.open("madowaku", function(){ try { drawPlan(); } catch(e){} }); }); }
    if (window.CAT705 && window.CAT705.groupOf(sa)) mk("カタログ", function(){ var j = idx(); if (j >= 0) window.CAT705.open(j); });   /* CAD-705 */
    var ty = (typeof typeOf === "function") ? typeOf(sa) : "";
    var fl723 = function(bit, msg){ return function(){ var so = sashObj; if (!so){ say("建具をもう一度タップしてください"); return; } quick737(function(){ so.flip = (so.flip || 0) ^ bit; }, msg); }; };
    if ((ty === "door" || ty === "hiki") && window.doorRec752){ var wo752 = window.doorWarnObj752 ? doorWarnObj752(sa) : null, r752 = ty === "door" ? doorRec752(sa) : null, fx752 = wo752 && wo752.fix != null ? wo752.fix : (r752 != null && ((+sa.flip || 0) & 3) !== r752 ? (((+sa.flip || 0) & ~3) | r752) : null);
      if (fx752 != null) mk("おすすめの向き", function(){ var so = sashObj; if (!so) return; quick737(function(){ so.flip = fx752; }, ty === "hiki" ? "戸袋の側を入れ替えました（通る所が吹き抜けに向かない向き）" : "おすすめの向き（部屋の中へ開く・吊元は壁の側）にしました"); });
      if (wo752) sashBar.insertAdjacentHTML("beforeend", "<div style='flex:1 1 100%;font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px'>⚠ " + wo752.why + "</div>"); }   /* CAD-752/754：片引き戸も */
    if (ty === "door" || ty === "closet"){ mk("吊元", fl723(2, "吊元を替えました")); mk("開き勝手", fl723(1, "開く向きを替えました")); }   /* CAD-723：立体と同じ呼び方 */
    else if (ty === "hiki") mk("戸袋の側", fl723(2, "戸袋の側を替えました"));
    else if (ty === "chigai") sashBar.insertAdjacentHTML("beforeend", "<div style='flex:1 1 100%;font-size:12.5px;line-height:1.45;color:var(--sub,#5B6673);font-weight:700'>引違い戸は2枚とも動くので、吊元・戸袋はありません。片引き戸にするなら［種類］から</div>");   /* CAD-1071 */
    if (window.KATA734 && KATA734.ok(sa)){ mk("扉の走る面", fl723(1, "扉の走る面を替えました（反対側の面にはスイッチ・コンセントを付けられます）")); if (sa.frame !== "outset") mk("戸袋の形", function(){ var so = sashObj; if (!so) return; var m = ""; quick737(function(){ m = KATA734.toggle(so); }, function(){ return m; }); }); }   /* CAD-735 */
    try { if (typeof ipOK === "function" && typeof sashAskState === "function" && (ipOK(sa) || (S.mode !== "zo" && window.RM1039))) mk("状態", function(){ var j = idx(); if (j >= 0) sashAskState(j); }); } catch(e){}
    if (typeof winAccOK694 === "function" && winAccOK694(sa)) mk("付属", function(){ accSheet(); });   /* CAD-694 */
    if (window.SAME1047) mk("同じ物", function(){ var j = idx(), so = j >= 0 ? S.sashes[j] : sashObj; closeSash(); window.SAME1047.hold("sashes", so); });   /* CAD-1047：商品・色・大きさまで同じ物を持つ（壁をタップで続けて付く） */
    try { if (window.SJ987) SJ987.bar(sa, sashBar, null); } catch(e){}   /* CAD-987：柱を227.5にずらして筋交いが取れない時の赤い字と、置くための手（値段つき） */
    var x = mk("×", closeSash); x.style.padding = "0"; x.style.width = "44px";
    markSash();
    return { ok: true, i: i, label: lab };
  }
  /* CAD-737：帯のボタンで記録を直す時の決まった流れ。戻すの記録・保存が失敗しても、直した事は図面に必ず出し、失敗した時は理由を出す（黙って何も起きないのをやめる） */
  function quick737(fn, msg){
    var err = "";
    try { pushUndo(); } catch(e){ err = "戻すの記録ができませんでした"; }
    try { fn(); } catch(e){ say("直せませんでした：" + String((e && e.message) || e).slice(0, 60)); return; }
    try { save(); } catch(e){ err = "保存できませんでした（端末の保存の空きが足りない時に起きます）：" + String((e && e.message) || e).slice(0, 40); }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    try { window.dispatchEvent(new CustomEvent("mado-change", { detail: { src: "app", ops: null } })); } catch(e){}
    try { if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()) RITTAI.sync(); } catch(e){}
    say(err || (typeof msg === "function" ? msg() : msg));
  }
  /* CAD-738：選んだ物の印は、点線で囲むだけ（点滅なし・細い線）。前のピンクの太い線は主張が強すぎた（翔伍さんの指摘） */
  function box737(l){
    var x1 = +l.getAttribute("x1"), y1 = +l.getAttribute("y1"), x2 = +l.getAttribute("x2"), y2 = +l.getAttribute("y2");
    var D = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / D, uy = (y2 - y1) / D, nx = -uy, ny = ux, h = 190, e = 70;
    var P = [[x1 - ux * e + nx * h, y1 - uy * e + ny * h], [x2 + ux * e + nx * h, y2 + uy * e + ny * h], [x2 + ux * e - nx * h, y2 + uy * e - ny * h], [x1 - ux * e - nx * h, y1 - uy * e - ny * h]];
    var g = document.createElementNS(NS, "polygon"); g.setAttribute("class", "k3sel");
    g.setAttribute("points", P.map(function(q){ return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "));
    g.setAttribute("fill", "none"); g.setAttribute("stroke", "#2563B0"); g.setAttribute("stroke-width", "1.3"); g.setAttribute("stroke-dasharray", "5 4"); g.setAttribute("vector-effect", "non-scaling-stroke");
    return g;
  }
  function markSash(){
    if (!A) return; while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild);
    var sa = sashObj; if (!sa || typeof hostSeg !== "function") return; var sg = hostSeg(sa.host); if (!sg) return;
    var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L];
    var l = document.createElementNS(NS, "line"); l.setAttribute("class", "k3sel");
    l.setAttribute("x1", sg[0][0] + u[0] * sa.pos); l.setAttribute("y1", sg[0][1] + u[1] * sa.pos); l.setAttribute("x2", sg[0][0] + u[0] * (sa.pos + sa.w)); l.setAttribute("y2", sg[0][1] + u[1] * (sa.pos + sa.w));
    l = box737(l);
    A.ov.appendChild(l);
  }
  function closeSash(){ sashObj = null; if (sashBar && sashBar.parentNode) sashBar.parentNode.removeChild(sashBar); if (A && !editing && !partObj) while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild); }

  /* ===== 3c. 選んだ部屋の帯（名前・仕上げ） ===== */
  var roomBar = null, roomCid = null;
  function roomAfterTap(){   /* 図面が部屋を選んだ後で見る（図面のタップの処理が先に走る） */
    var z = zumen(), id = null; try { id = z ? z.selected() : null; } catch(e){}
    if (!id || !/^r\d+$/.test(id)){ closeRoom(); return; }
    openRoom(+id.slice(1));
  }
  /* 広さは図面の部屋名と同じ出し方（部屋の形の面積−穴）。同じ画面で数字が食い違わないように */
  function areaOf(cid, r){
    try {
      var rd2 = window.MADO.read(), q = null; (rd2.rooms || []).forEach(function(x){ if (x.id === "r" + cid) q = x; });
      if (q && Array.isArray(q.poly) && q.poly.length >= 3){
        var pa = function(P){ var a = 0; for (var k = 0; k < P.length; k++){ var u = P[k], v = P[(k + 1) % P.length]; a += u[0] * v[1] - v[0] * u[1]; } return Math.abs(a / 2); };
        var a = pa(q.poly); (q.holes || []).forEach(function(hh){ if (Array.isArray(hh) && hh.length >= 3) a -= pa(hh); });
        return a / 1e6;
      }
    } catch(e){}
    return (r && r.area) || 0;
  }
  function roomNm(r){ try { return (typeof roomDispNm366 === "function" ? roomDispNm366(r) : "") || (typeof roomLbl === "function" ? roomLbl(r) : "") || r.label || "部屋"; } catch(e){ return (r && r.label) || "部屋"; } }
  function roomObj(cid){ try { var R = roomsCalc(); return (R && R.byCid) ? R.byCid[cid] || null : null; } catch(e){ return null; } }
  function openRoom(cid){
    if (flo1229()) return { ok: false, floor: true };   /* CAD-1229：［床］がオンの間は、部屋の帯（付ける・壁・天井）を開かない */
    if (arm810) return { ok: false, armed: true };   /* CAD-810：床を持っている間は、部屋の帯を開かない（トンで床が変わる） */
    if (!A || busy() || editing) return { ok: false };
    var r = roomObj(cid); if (!r){ closeRoom(); return { ok: false }; }
    /* CAD-818 の「囲って作った床の帯」は、［床］がオンの時だけ（CAD-1229：flTap1229 から開く） */
    roomCid = cid;
    if (!roomBar){ roomBar = document.createElement("div"); roomBar.id = "k3RoomBar"; roomBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(roomBar)) A.mid.appendChild(roomBar);
    var nm = roomNm(r); roomBar.dataset.nm = nm; delete roomBar.dataset.fl1229;
    var B = "flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    roomBar.style.flexWrap = "";
    roomBar.innerHTML = '<div style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:800">' + String(nm).replace(/[<&]/g, "") + '<span style="font-weight:600;font-size:12px;color:var(--sub,#5B6673)">　' + areaOf(cid, r).toFixed(1) + "㎡</span></div>";
    var mk = function(t, fn){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B; b.onclick = fn; roomBar.appendChild(b); return b; };
    /* CAD-1104（翔伍 12/14「名前はなくしてコントローラーのLDKをタップしたらかえれるように」「仕上げもあちこちで床いじれたら迷うからここではいらない」）：
       ［名前］［仕上げ］のボタンはなくす。名前は帯の上の部屋名を押して変える（room1104）。床は［床］だけで変える */
    mk("壁", function(){ finRoom("w"); });   /* CAD-1104（翔伍「名前の欄が減るから、壁と天井別々で作ろう」） */
    mk("天井", function(){ finRoom("c"); });
    /* CAD-1229：［角の形］（床の一部分の角）は床の事なので、部屋の帯には出さない（［床］をオンにして、その床を押した帯にある） */   /* CAD-782：土間・床の一部分の角を 斜め／R に（781 の［框の角］を広げた） */   /* CAD-744：床ぜんぶ（今の［床］／リフォームは部屋の仕上げ）と床の一部分を1つの［仕上げ］に */
    /* CAD-698：部屋の横幅・奥行を数字で（今の CAD-139 の仕組み）。動かせる間仕切りがある向きだけ出す */
    var dz = roomDims(r), seen = {};
    dz.forEach(function(en){ if (seen[en.dim]) return; seen[en.dim] = 1; var b = mk("", function(){ dimPad(en); });
      var u954 = dimMode954() === "uchi", fc954 = 0; try { fc954 = faces954(en); } catch(e){} var ms954 = u954 ? meas954(r, en.dim) : null, val954 = u954 ? (ms954 ? ms954.v : en.cur - fc954) : en.cur;   /* CAD-954：内法（実測／仮）か芯々 */
      b.innerHTML = '<span style="display:block;font-size:11px;font-weight:700;line-height:1.1">' + (en.dim === "w" ? "横幅" : "奥行") + (u954 ? (ms954 ? '<span style="color:#1F7A44">実測</span>' : '<span style="color:#9A4A08">仮</span>') : "") + '</span><span style="display:block;font-size:13px;line-height:1.2">' + Math.round(val954).toLocaleString("ja-JP") + "</span>"; b.style.padding = "0 8px"; });
    var x = mk("×", function(){ window.__dot780 = null; closeRoom(); try { var z = zumen(); if (z) z.select(null); } catch(e){} }); x.style.padding = "0"; x.style.width = "44px";
    /* CAD-699：触った所（床・天井）に置く候補。触った点が今の部屋の中にある時だけ */
    var rp = (lastP && roomAtPt(lastP) && roomAtPt(lastP).cid === cid) ? lastP.slice() : null;
    if (rp){ roomBar.dataset.kp = rp.join(","); kohoRow(roomBar, "room", rp, r); }
    return { ok: true, cid: cid, name: nm };
  }
  /* ===== CAD-688：新築・増築の部屋の床。今の「床を構えて部屋をタップ」（HB.__ltSeg50）をそのまま1回呼ぶ
     （部屋の形どおりに四角で置く・囲みで置いた土間や畳は守る・二重取りの引き算・戻す1回、まで今と同じ） ===== */
  var FLK = [["flComp", "フローリング"], ["floorFin", "フロアタイル"], ["flCF", "クッションフロア"], ["flMuku", "無垢板15ミリ"], ["flHerring", "ヘリンボーン"], ["flCarpet", "タイルカーペット"], ["tatami", "畳"], ["flDoma", "土間"]];
  function floorNow(r){
    var p = r && r.p, fk = null; if (!p) return "";
    (S.tatami || []).forEach(function(o){ if (o && !o.h && p[0] >= o.x0 && p[0] <= o.x1 && p[1] >= o.y0 && p[1] <= o.y1) fk = o.fk || (/^fl:/.test(String(o.st || "")) ? String(o.st).slice(3) : "tatami"); });
    if (!fk) fk = S.flType || "floorFin";
    var N = (HB && HB.__FLN) || {}; return N[fk] || (fk.indexOf("tatami") >= 0 ? "畳" : fk);
  }
  /* ===== CAD-793：床の商品をカタログから選ぶ（じゅうちゃんの定価データ。メーカー→商品の順に小分け・選ばなくてもよい）。
     選んだ物は、この部屋の床の記録に tk388（今の「定価から選ぶ」と同じ所）。見積は材料＝定価×掛率＋張り手間になる ===== */
  var PFK793 = { flComp: "flComp", flMuku: "flComp", flMuku30: "flComp", floorFin: "floorFin", flCF: "flCF", flHerring: "flComp" };
  function floorKey793(r){ var p = r && r.p, fk = null; if (!p) return null; (S.tatami || []).forEach(function(o){ if (o && !o.h && p[0] >= o.x0 && p[0] <= o.x1 && p[1] >= o.y0 && p[1] <= o.y1) fk = o.fk || (/^fl:/.test(String(o.st || "")) ? String(o.st).slice(3) : "tatami"); }); return fk || S.flType || "floorFin"; }
  function recs793(r){ var c = r && r.cid; return (S.tatami || []).filter(function(o){ if (!o || o.h) return false; var q = roomAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); return q && q.cid === c; }); }
  function prodRow793(r){
    var fk = floorKey793(r), pk = PFK793[fk]; if (!pk || typeof TEIKA388 === "undefined") return "";
    var R = recs793(r), cur = R.length && R[0].tk388 ? tkEntry388(R[0].tk388) : null;
    return '<div style="margin-top:12px;padding:8px 10px;border:1px solid #D8CBB2;border-radius:6px;background:#FFFAF0"><div style="font-size:13px;font-weight:700;color:#6B5B45">商品（カタログ）</div>'
      + '<div style="display:flex;gap:8px;align-items:center;margin-top:4px"><div style="flex:1;font-size:14px;font-weight:700">' + (cur ? (cur.hex ? '<span style="display:inline-block;width:18px;height:18px;border-radius:4px;border:1px solid rgba(0,0,0,.2);vertical-align:-3px;margin-right:6px;background:' + cur.hex + '"></span>' : "") + esc(cur.maker + " " + cur.name) + '<br><small style="font-weight:600;color:#6B5B45">定価 ' + fmt(cur.price) + "円/㎡" + (cur.hb ? "・" + esc(cur.hb) : "") + "</small>" : '<span style="color:#9C8F7C">選んでいません（今の単価）</span>') + "</div>"
      + '<button type="button" id="k793Pick" style="flex:0 0 auto;min-height:44px;padding:0 14px">' + (cur ? "変える" : "選ぶ") + "</button></div></div>";
  }
  function prodSet793(r, id){
    var R = recs793(r); if (!R.length){ say("先にこの部屋の床の種類を選んでください"); return; }
    pushUndo(); R.forEach(function(o){ if (id) o.tk388 = id; else delete o.tk388; }); save(); if (typeof drawPlan === "function") drawPlan();
    var e = id ? tkEntry388(id) : null; say(e ? "床を「" + e.maker + " " + e.name + "」にしました（見積は 定価×掛率＋張り手間）" : "床の商品を外しました（今の単価に戻ります）");
  }
  function prodPick793(r, maker){
    var fk = floorKey793(r), pk = PFK793[fk]; if (!pk) return;
    var L = TEIKA388.filter(function(t){ return (t.fk || "flComp") === pk; }), mb = $("mbox");
    var B = function(a, t, sub, hex){ return '<button type="button" ' + a + ' style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px">' + (hex ? '<span style="flex:0 0 auto;width:34px;height:34px;border-radius:6px;border:1px solid rgba(0,0,0,.18);background:' + hex + '"></span>' : "") + "<span>" + t + (sub ? '<br><small style="font-weight:600;color:#6B5B45">' + sub + "</small>" : "") + "</span></button>"; };   /* CAD-827：色見本 */
    var h = "<h3>" + esc(roomNm(r)) + "の床：" + (maker ? esc(maker) + "の商品" : "メーカーを選ぶ") + "</h3>";
    if (!maker){
      var M = []; L.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
      h += M.map(function(m){ var n = L.filter(function(t){ return t.maker === m; }).length; return B('data-m793="' + esc(m) + '"', esc(m), n + "件"); }).join("");
      h += B('data-x793="none"', "選ばない（今の単価のまま）") ;
    } else {
      h += '<input type="text" id="k793Q" placeholder="名前・品番で探す" style="width:100%;min-height:40px;margin-top:4px;font-size:16px;padding:0 10px;border:1px solid #AB9479;border-radius:6px">';
      h += '<div id="k793L"></div>' + B('data-back793="1"', "◀ メーカーに戻る");
    }
    h += '<button type="button" id="k793X" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>';
    mb.innerHTML = h; $("modal").hidden = false;
    $("k793X").onclick = function(){ $("modal").hidden = true; };
    mb.querySelectorAll("[data-m793]").forEach(function(b){ b.onclick = function(){ prodPick793(r, b.dataset.m793); }; });
    var nx = mb.querySelector("[data-x793]"); if (nx) nx.onclick = function(){ $("modal").hidden = true; prodSet793(r, null); };
    var bk = mb.querySelector("[data-back793]"); if (bk) bk.onclick = function(){ prodPick793(r); };
    if (maker){
      var list = function(q){ var A = L.filter(function(t){ return t.maker === maker && (!q || (t.name + " " + (t.hb || "")).indexOf(q) >= 0); }).slice(0, 120);
        $("k793L").innerHTML = A.length ? A.map(function(t){ return B('data-id793="' + t.id + '"', esc(t.name), "定価 " + fmt(t.price) + "円/㎡" + (t.hb ? "・" + esc(t.hb) : "") + (t.col ? "・" + esc(t.col) : ""), t.hex); }).join("") : '<p class="hint">見つかりません</p>';
        $("k793L").querySelectorAll("[data-id793]").forEach(function(b){ b.onclick = function(){ $("modal").hidden = true; prodSet793(r, b.dataset.id793); }; }); };
      var qi = $("k793Q"); qi.oninput = function(){ list(qi.value.trim()); }; list("");
    }
  }
  function floorSheet(){
    var r = roomObj(roomCid); if (!r || !r.p) return;
    var cur = floorNow(r), nm = roomNm(r);
    $("mbox").innerHTML = "<h3>" + String(nm).replace(/[<&]/g, "") + "の床</h3><p class='hint' style='margin:2px 0 8px'>今は <b>" + cur + "</b>。選ぶとこの部屋の床がそれになります。</p>"
      + '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">' + FLK.map(function(f){ return '<button type="button" class="btn sub" data-k688="' + f[0] + '" aria-pressed="' + (f[1] === cur ? "true" : "false") + '" style="min-height:56px;display:flex;align-items:center;gap:8px;justify-content:flex-start;padding:4px 8px' + (f[1] === cur ? ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : "") + '">' + (window.FLPAT789 ? window.FLPAT789.svg(f[0], 46, 32) : "") + '<span style="flex:1;text-align:left">' + f[1] + (f[1] === cur ? '<br><small style="font-weight:800">✓ 今これ</small>' : "") + "</span></button>"; }).join("") + "</div>"
      + domaRow(r) + prodRow793(r)
      + '<div class="row" style="margin-top:10px"><button type="button" class="btn" id="k688Ok" style="width:100%;min-height:46px">閉じる</button></div>';
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-dz692]").forEach(function(b){ b.onclick = function(){ var v = b.dataset.dz692; if (v === "pad"){ $("modal").hidden = true; if (typeof openPad === "function") openPad({ title: "土間の下がり", sub: "まわりの床から土間の面まで（上がり框の高さ）", unit: "mm", std: false, value: domaDz(r) || 180, done: function(nv){ if (nv != null && nv >= 0 && nv <= 600) setDz(Math.round(nv)); floorSheet(); } }); } else { setDz(+v); floorSheet(); } }; });
    $("k688Ok").onclick = function(){ $("modal").hidden = true; };
    var pb793 = document.getElementById("k793Pick"); if (pb793) pb793.onclick = function(){ prodPick793(r); };
    $("mbox").querySelectorAll("[data-k688]").forEach(function(b){ b.onclick = function(){ $("modal").hidden = true; setFloor(b.dataset.k688); }; });
  }
  /* CAD-692：土間の下がり（まわりの床から土間の面までの mm）。この部屋の土間の床の記録に dz として持つ（MADO.read の things の raw.dz で立体が読む）。無い時は 180 を目安に表示 */
  function domaRecs(r){ var p = r && r.p; if (!p) return []; return (S.tatami || []).filter(function(o){ if (!o || o.fk !== "flDoma") return false; var c = roomAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); return c && c.cid === r.cid; }); }
  function domaDz(r){ var L = domaRecs(r); for (var i = 0; i < L.length; i++) if (typeof L[i].dz === "number") return L[i].dz; return null; }
  function domaRow(r){
    if (!domaRecs(r).length) return "";
    var v = domaDz(r);
    return '<div style="margin-top:12px;font-size:14px;font-weight:800">土間の下がり：' + (v == null ? "180mm（目安）" : v + "mm") + '</div><p class="hint" style="margin:2px 0 6px">まわりの床から土間の面まで。上がり框の高さです（立体の段差に使います。見積は変わりません）</p>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' + [150, 180, 200].map(function(n){ return '<button type="button" class="btn sub" data-dz692="' + n + '" style="min-height:44px' + (v === n ? ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : "") + '">' + n + "</button>"; }).join("") + '<button type="button" class="btn sub" data-dz692="pad" style="min-height:44px">数字</button></div>';
  }
  function setDz(v){ var r = roomObj(roomCid), L = domaRecs(r); if (!L.length) return { ok: false }; try { pushUndo(); L.forEach(function(o){ o.dz = v; }); save(); } catch(e){ warn("土間の下がり", e); return { ok: false }; } return { ok: true, dz: v }; }
  function setFloor(fk){
    var r = roomObj(roomCid); if (!r || !r.p || !HB || typeof HB.__ltSeg50 !== "function") return { ok: false };
    var arm0 = HB.__floorArm, sel0 = sel, ok = false, pt = [r.p[0], r.p[1]], before = JSON.stringify(S.tatami || []), rp0 = HB.__roomPt433;
    try {
      HB.__roomPt433 = null;   /* CAD-808（翔伍 11/30「床の仕上げ変わらない」）：古い画面で最後に選んだ部屋の印が残っていると、別の部屋と見なして「選び直し」で終わり、床が変わらなかった。ここは今開いている部屋に置くので、その印を使わない */
      sel = null; HB.__floorArm = fk; ok = !!HB.__ltSeg50(pt);
      /* 囲みで置いた床（印なし）だけで部屋が埋まっていると、今の仕組みはそれを守って何も置かない。
         ここは「この部屋の床」をはっきり選んだので、この部屋の中だけにある床（小上がりは除く）に部屋タップの印を付けて置き換える。戻すは1回 */
      if (ok && JSON.stringify(S.tatami || []) === before){
        if (undoStack.length && undoStack[undoStack.length - 1] === undoSnap()) undoStack.pop();
        var inR = function(o){ var e = Math.min(200, (o.x1 - o.x0) / 4, (o.y1 - o.y0) / 4), c = [[(o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2], [o.x0 + e, o.y0 + e], [o.x1 - e, o.y0 + e], [o.x1 - e, o.y1 - e], [o.x0 + e, o.y1 - e]]; return c.every(function(q){ var rr = roomAt(q[0], q[1]); return rr && rr.cid === r.cid; }); };
        var mine = (S.tatami || []).filter(function(o){ return o && !o.h && o.fk !== "flAge" && !o.rm && inR(o); });
        if (mine.length){
          pushUndo(); var top = undoStack.length;
          mine.forEach(function(o){ o.rm = 1; });
          var mid = JSON.stringify(S.tatami || []);
          HB.__floorArm = fk; HB.__ltSeg50(pt);
          if (undoStack.length > top) undoStack.splice(top, undoStack.length - top);
          if (JSON.stringify(S.tatami || []) === mid){ mine.forEach(function(o){ delete o.rm; }); undoStack.pop(); }
        }
      }
    } catch(e){ warn("部屋の床", e); }
    finally { HB.__floorArm = arm0 || null; HB.__roomPt433 = rp0; if (!ok) sel = sel0; }
    setTimeout(function(){ if (roomCid != null){ var r2 = roomObj(roomCid); if (r2) openRoom(roomCid); } }, 60);
    return { ok: ok, now: floorNow(roomObj(roomCid)) };
  }
  /* ===== CAD-698：部屋の横幅・奥行（今の②間取りの CAD-139／CAD-176 と同じ選び方）。
     部屋の辺に乗っている間仕切りの中で一番長く重なる1本から、今の roomDimsFor でこの部屋の分を出す。四角くない部屋は出さない。
     入れた数字はぴったり（5mm単位）。今の applyRoomDim は 227.5mm の目に吸い付けるので、その時だけ吸い付きを外して呼ぶ（戻す1回で戻る・T字の壁も一緒に伸び縮み） ===== */
  function roomDims(r){
    try {
      if (!r || !r.p || !HB || !HB.__roomDimsFor139 || !HB.__applyRoomDim139 || typeof roomRectAt !== "function") return [];
      var rr = roomRectAt(r.p[0], r.p[1]); if (!rr || rr.bad) return [];
      var best = null, bestOv = 100;
      (S.parts2D || []).forEach(function(q){
        if (pState(q) === "remove") return;
        var vt = Math.abs(q.x1 - q.x2) < 1, hz = Math.abs(q.y1 - q.y2) < 1, ov = 0;
        if (vt && (Math.abs(q.x1 - rr.x0) < 2 || Math.abs(q.x1 - rr.x1) < 2)) ov = Math.min(Math.max(q.y1, q.y2), rr.y1) - Math.max(Math.min(q.y1, q.y2), rr.y0);
        if (hz && (Math.abs(q.y1 - rr.y0) < 2 || Math.abs(q.y1 - rr.y1) < 2)) ov = Math.min(Math.max(q.x1, q.x2), rr.x1) - Math.max(Math.min(q.x1, q.x2), rr.x0);
        if (ov > bestOv){ bestOv = ov; best = q; }
      });
      if (!best){   /* CAD-954：間仕切りが無い四角い家（1部屋）は、外壁の辺で横幅・奥行を直す */
        var E4 = S.edges || []; if (E4.length !== 4 || E4.some(function(e){ return e.d === "A"; })) return [];
        var bx = bbox(); if (Math.abs(bx.x0 - rr.x0) > 2 || Math.abs(bx.x1 - rr.x1) > 2 || Math.abs(bx.y0 - rr.y0) > 2 || Math.abs(bx.y1 - rr.y1) > 2) return [];
        return [{ dim: "w", cur: rr.x1 - rr.x0, rect: rr, edge: true, cid: rr.cid }, { dim: "d", cur: rr.y1 - rr.y0, rect: rr, edge: true, cid: rr.cid }];
      }
      var L = HB.__roomDimsFor139(best).filter(function(en){ return en.cid === rr.cid; }), w = null, d = null;
      /* 横幅・奥行が両方とれるよう、もう一方の向きの間仕切りも見る */
      var other = null, oOv = 100, bv = Math.abs(best.x1 - best.x2) < 1;
      (S.parts2D || []).forEach(function(q){
        if (q === best || pState(q) === "remove") return;
        var vt = Math.abs(q.x1 - q.x2) < 1, hz = Math.abs(q.y1 - q.y2) < 1, ov = 0; if (vt === bv) return;
        if (vt && (Math.abs(q.x1 - rr.x0) < 2 || Math.abs(q.x1 - rr.x1) < 2)) ov = Math.min(Math.max(q.y1, q.y2), rr.y1) - Math.max(Math.min(q.y1, q.y2), rr.y0);
        if (hz && (Math.abs(q.y1 - rr.y0) < 2 || Math.abs(q.y1 - rr.y1) < 2)) ov = Math.min(Math.max(q.x1, q.x2), rr.x1) - Math.max(Math.min(q.x1, q.x2), rr.x0);
        if (ov > oOv){ oOv = ov; other = q; }
      });
      if (other) L = L.concat(HB.__roomDimsFor139(other).filter(function(en){ return en.cid === rr.cid; }));
      L.forEach(function(en){ if (en.dim === "w" && !w) w = en; if (en.dim !== "w" && !d) d = en; });
      return [w, d].filter(Boolean);
    } catch(e){ warn("部屋の寸法", e); return []; }
  }
  function applyDim(en, v){
    if (en.edge){   /* CAD-954：外壁の辺（四角い1部屋の家）。向かい合う2辺をそろえる */
      try { pushUndo(); var hz = en.dim === "w"; (S.edges || []).forEach(function(e){ if (hz ? (e.d === "R" || e.d === "L") : (e.d === "U" || e.d === "D")){ e.v = Math.round(v); e.set = true; e.usr = true; } }); solve(); save(); if (typeof drawPlan === "function") drawPlan(); try { if (window.ZUMEN) ZUMEN.redraw(); } catch(e2){} } catch(e){ warn("部屋の寸法を変える", e); return null; }
      return Math.round(v);
    }
    var g0 = gSnap, fin = null;
    try { gSnap = function(x){ return Math.round(x / 5) * 5; }; fin = HB.__applyRoomDim139(en, Math.round(v)); }
    catch(e){ warn("部屋の寸法を変える", e); }
    finally { gSnap = g0; }
    try { save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    if (fin == null) return null;
    var rr = en.rect; return Math.round(en.side === "x0" ? rr.x1 - fin : en.side === "x1" ? fin - rr.x0 : en.side === "y0" ? rr.y1 - fin : fin - rr.y0);
  }
  /* ===== CAD-954：内法で入れる（翔伍 12/07「実測でしかやってない」）=====
     リフォームは 内法（壁の面から面＝実測）で入れるのが標準。芯々＝内法＋両側の［壁の中］（柱/2＋ボード）をアプリが出す。
     測った内法は S.uchi954＝[{p: 部屋の点, dim: "w"|"d", v}] に残し（実測）、あとで［壁の中］を変えても内法がそのままになるよう芯々を出し直す。
     測っていない所は計算の内法（仮）。新築は芯々が標準。パッドの［内法で入れる］［芯々で入れる］で切り替え（S.dimMode954） */
  function dimMode954(){ return S.dimMode954 || (S.mode === "rf" ? "uchi" : "shin"); }
  function faces954(en){ var rr = en.rect, sd = sides954({ x0: rr.x0, x1: rr.x1, y0: rr.y0, y1: rr.y1 }), f = function(q){ return q.p / 2 + q.b; }; return en.dim === "w" ? f(sd.l) + f(sd.r) : f(sd.t) + f(sd.b); }
  function meas954(r, dim){ var hit = null; (S.uchi954 || []).forEach(function(m){ if (hit || m.dim !== dim) return; var q = roomAtPt(m.p); if (q && q.cid === r.cid) hit = m; }); return hit; }
  function setMeas954(r, dim, v){ var M = (S.uchi954 || []).filter(function(m){ var q = roomAtPt(m.p); return !(m.dim === dim && q && q.cid === r.cid); }); if (v != null) M.push({ p: r.p.slice(), dim: dim, v: Math.round(v * 10) / 10 }); S.uchi954 = M; }
  function reUchi954(){   /* ［壁の中］を変えた後：測った内法がそのままになるよう芯々を出し直す（動いた数） */
    var n = 0; (S.uchi954 || []).slice().forEach(function(m){ try { var r = roomAtPt(m.p); if (!r) return; var en = roomDims(r).filter(function(e){ return e.dim === m.dim; })[0]; if (!en) return; var t = m.v + faces954(en); if (Math.abs(t - en.cur) >= 1 && applyDim(en, t) != null) n++; } catch(e){ warn("内法の出し直し", e); } });
    return n;
  }
  function dimPad(en){
    var r = roomObj(roomCid), nm = r ? roomNm(r) : "部屋", lab = en.dim === "w" ? "横幅" : "奥行";
    if (typeof openPad !== "function") return;
    var fc = 0; try { fc = faces954(en); } catch(e){} var uchi = dimMode954() === "uchi" && fc > 0, ms = (r && uchi) ? meas954(r, en.dim) : null;
    openPad({ title: nm + "の" + lab + (uchi ? "（内法）" : "（芯々）"), sub: uchi ? "壁の面から面（測った寸法）。芯々は［壁の中］から自動で出します" : "壁の芯から芯まで。間仕切りが動きます", unit: "mm", std: false, value: uchi ? Math.round(ms ? ms.v : en.cur - fc) : Math.round(en.cur),
      extra: [{ label: uchi ? "芯々で入れる" : "内法で入れる", fn: function(){ closePad(); S.dimMode954 = uchi ? "shin" : "uchi"; try { save(); } catch(e){} setTimeout(function(){ dimPad(en); }, 60); } }],
      done: function(v){
      if (!(v > 0)) return;
      var nd = applyDim(en, uchi ? v + fc : v);
      if (nd == null || (Math.abs(nd - Math.round(en.cur)) < 1 && !uchi)) say(lab + "は変えられませんでした（となりの部屋が狭くなりすぎる・外壁を越える時は止まります）");
      else { if (r){ setMeas954(r, en.dim, uchi ? v : null); try { save(); } catch(e){} } say(nm + "の" + lab + "を " + (uchi ? "内法 " + Math.round(v).toLocaleString("ja-JP") + "（芯々 " + nd.toLocaleString("ja-JP") + "）" : nd.toLocaleString("ja-JP")) + "mm にしました（戻すで戻せます）"); }
      setTimeout(function(){ if (roomCid != null && roomObj(roomCid)) openRoom(roomCid); }, 80);
    } });
  }
  /* ---------- CAD-818：なぞって作った床（床の一部分・土間）を押すと、その床の帯。種類・大きさ（数字）・角の形・消す・部屋ぜんぶ ---------- */
  function fkN818(k){ k = String(k || "tatami"); return k.indexOf("tatami") >= 0 ? "tatami" : k; }
  function fkName818(k){ var FP = window.FLPAT789, n = fkN818(k); return (FP && FP.names && FP.names[n]) || (n === "tatami" ? "畳" : n === "flDoma" ? "土間" : "床"); }
  function partAt818(p, r){ var hit = null; partRecs782(r).forEach(function(o){ var x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1); if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && (!hit || (x1 - x0) * (y1 - y0) < hit._a)){ hit = o; hit._a = (x1 - x0) * (y1 - y0); } }); return hit; }
  function openPart818(o, r){
    if (!roomBar){ openRoomBarShell818(); }
    if (!A.mid.contains(roomBar)) A.mid.appendChild(roomBar);
    var w = Math.abs(o.x1 - o.x0), d = Math.abs(o.y1 - o.y0), nm = fkName818(o.fk), F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
    var B = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    roomBar.dataset.fl1229 = "1"; roomBar.dataset.nm = roomNm(r); roomBar.style.flexWrap = "wrap";   /* 部屋の名前のまま（名前の見張り CAD-…が帯を開き直さないように） */
    roomBar.innerHTML = '<div style="flex:1 1 100%;min-width:0;font-size:14px;font-weight:800">' + nm + '<span style="font-weight:600;font-size:12px;color:var(--sub,#5B6673)">（床の一部分）' + F(w) + "×" + F(d) + "</span></div>";
    var mk = function(t, fn, css){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B + (css || ""); b.onclick = fn; roomBar.appendChild(b); return b; };
    mk("床の種類", function(){ kind818(o, r); });
    mk("大きさ", function(){ closeRoom(); adjRect744({ x0: Math.min(o.x0, o.x1), y0: Math.min(o.y0, o.y1), x1: Math.max(o.x0, o.x1), y1: Math.max(o.y0, o.y1) }, o.fk, nm, o); });
    if (typeof cornerSheet781 === "function") mk("角の形", function(){ cornerSheet781(r); });
    mk("消す", function(){ try { pushUndo(); } catch(e){} var i = (S.tatami || []).indexOf(o); if (i >= 0) S.tatami.splice(i, 1); try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} closeRoom(); redraw744(); say(nm + "を消しました（戻すで戻せます）"); }, ";color:#B42318");
    var x = mk("×", function(){ closeRoom(); try { var z = zumen(); if (z) z.select(null); } catch(e){} }); x.style.padding = "0"; x.style.width = "44px";
    say(nm + "（床の一部分）を選びました");
  }
  function openRoomBarShell818(){ roomBar = document.createElement("div"); roomBar.id = "k3RoomBar"; roomBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.18)"; }
  function kind818(o, r){
    var FP = window.FLPAT789, ks = ["floorFin", "flComp", "flCF", "flMuku", "flHerring", "flCarpet", "tatami", "flDoma"].filter(function(k){ return !FP || !FP.has || FP.has(k); }), cur = fkN818(o.fk);
    roomBar.innerHTML = '<div style="flex:1 1 100%;font-size:13px;font-weight:800">この部分の床を選んでください</div>';
    ks.forEach(function(k){ var b = document.createElement("button"); b.type = "button"; b.textContent = fkName818(k) + (k === cur ? " ✓" : ""); b.style.cssText = "flex:1 1 30%;min-height:44px;border-radius:10px;border:1px solid " + (k === cur ? "#B8923F" : "var(--line,#DCE3EB)") + ";background:" + (k === cur ? "#FFF6DD" : "#fff") + ";font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)";
      b.onclick = function(){ if (k !== cur){ try { pushUndo(); } catch(e){} o.fk = k; try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} redraw744(); say("この部分を" + fkName818(k) + "にしました（戻すで戻せます）"); } openPart818(o, r); }; roomBar.appendChild(b); });
  }
  function closeRoom(){ roomCid = null; dotOff779(); if (roomBar && roomBar.parentNode) roomBar.parentNode.removeChild(roomBar); }


  /* ===== CAD-780：間仕切りの［位置］［長さ］と端の丸 ===== */
  function posPad780(){
    var q = partObj, K = window.KAKU2; if (!q || !K || typeof openPad !== "function") return; var rf = K.partRef(q); if (!rf) return;
    openPad({ title: "間仕切りの位置", sub: rf.lab + "（壁の芯から芯まで）", unit: "mm", value: Math.round(rf.d), done: function(v){
      if (!(v > 0)) return; var r = K.movePartBy(q, rf.base + v - rf.cur);
      setTimeout(function(){ var j = partIdx(); if (j >= 0) openPart(j); }, 60);
      if (!(r && r.ok)) say("その位置へは動かせません（L字のへこみの外・外壁を越える時は止まります）");
    } });
  }
  function lenPad780(k){
    var q = partObj, K = window.KAKU2; if (!q || !K || typeof openPad !== "function") return; var E = K.partEnds(q); if (!E) return;
    var o = k === "1" ? "2" : "1", h = Math.abs(q.y1 - q.y2) < 1, ax = h ? "x" : "y", fixed = q[ax + o], dir = (q[ax + k] - fixed) >= 0 ? 1 : -1;
    openPad({ title: "間仕切りの長さ", sub: E.names[k] + "を動かします（" + E.names[o] + "はそのまま）", unit: "mm", value: E.len,
      extra: [{ label: E.names[o] + "を動かす", fn: function(){ try { closePad(); } catch(e){} setTimeout(function(){ lenPad780(o); }, 30); } }],
      done: function(v){ if (!(v > 0)) return; K.setPartEnd(q, k, fixed + dir * v); setTimeout(function(){ var j = partIdx(); if (j >= 0) openPart(j); }, 60); } });
  }
  var hdrag780 = null;
  function handles780(){
    try { var q = partObj; if (!A || !q || !partBar || !partBar.isConnected) return; A.ov.querySelectorAll(".k780h").forEach(function(e){ e.remove(); });
      var s = plan(), m = s && s.getScreenCTM(), k = (m && m.a) ? 1 / Math.abs(m.a) : 1;
      ["1", "2"].forEach(function(e){ var c = document.createElementNS(NS, "circle"); c.setAttribute("class", "k780h"); c.setAttribute("cx", q["x" + e]); c.setAttribute("cy", q["y" + e]); c.setAttribute("r", (5 * k).toFixed(2)); c.setAttribute("fill", "#fff"); c.setAttribute("stroke", "#2563B0"); c.setAttribute("stroke-width", "1.5"); c.setAttribute("vector-effect", "non-scaling-stroke"); A.ov.appendChild(c); });
    } catch(e){}
  }
  function scr780(p){ var s = plan(), m = s && s.getScreenCTM(); if (!m) return null; var pt = s.createSVGPoint(); pt.x = p[0]; pt.y = p[1]; pt = pt.matrixTransform(m); return [pt.x, pt.y]; }
  function grab780(e){   /* 端の丸・緑の点をつまんだか（指は大きめに 20px） */
    var q = partObj, ks = ["1", "2"], i, sp;
    if (q && partBar && partBar.isConnected && A.ov.querySelector(".k780h")){ for (i = 0; i < 2; i++){ sp = scr780([q["x" + ks[i]], q["y" + ks[i]]]); if (sp && Math.hypot(e.clientX - sp[0], e.clientY - sp[1]) < 20) return { t: "end", k: ks[i] }; } }
    var D = window.__dot780; if (D && D.d && A.ov.querySelector("#k779dot")){ sp = scr780(D.d); if (sp && Math.hypot(e.clientX - sp[0], e.clientY - sp[1]) < 20) return { t: "dot" }; }
    return null;
  }
  function hMove780(e){
    var P = toPlan(e.clientX, e.clientY); if (!P || !hdrag780) return;
    if (hdrag780.t === "dot"){ dotSet780(P); dotDraw780(); dotInfo780(); return; }
    var q = partObj, K = window.KAKU2; if (!q || !K) return; var h = Math.abs(q.y1 - q.y2) < 1, c = K.snapEnd(q, hdrag780.k, h ? P[0] : P[1]); hdrag780.c = c;
    var l = A.ov.querySelector("#k780pv"); if (!l){ l = document.createElementNS(NS, "line"); l.id = "k780pv"; l.setAttribute("stroke", "#2563B0"); l.setAttribute("stroke-width", "5"); l.setAttribute("stroke-opacity", ".5"); l.setAttribute("vector-effect", "non-scaling-stroke"); A.ov.appendChild(l); }
    var o = hdrag780.k === "1" ? "2" : "1"; l.setAttribute("x1", q["x" + o]); l.setAttribute("y1", q["y" + o]); l.setAttribute("x2", h ? c : q.x1); l.setAttribute("y2", h ? q.y1 : c);
    say("長さ " + Math.round(Math.abs(c - (h ? q["x" + o] : q["y" + o]))).toLocaleString("ja-JP") + "mm");
  }
  function hUp780(ok){
    var d = hdrag780; hdrag780 = null; try { var l = A.ov.querySelector("#k780pv"); if (l) l.remove(); } catch(e){}
    if (d && d.t === "end") say("");   /* 動かしている間の「長さ ○mm」を消す（決めた後のお知らせと重ねない） */
    if (!d || d.t !== "end" || !ok || d.c == null) return;
    var q = partObj, K = window.KAKU2; if (!q || !K) return; K.setPartEnd(q, d.k, d.c); setTimeout(function(){ var j = partIdx(); if (j >= 0) openPart(j); }, 60);
  }


  /* ===== CAD-781：土間の角を斜め（隅切り）にする。床側に出ている角（2辺とも壁に付いていない角）だけ ===== */
  var CN781 = { tl: "左上", tr: "右上", br: "右下", bl: "左下" };
  function onWall781(a, b){
    var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = pts(), i;
    for (i = 0; i < P.length; i++){ if (segD(m[0], m[1], P[i], P[(i + 1) % P.length]) < 80) return true; }
    return (S.parts2D || []).some(function(q){ return segD(m[0], m[1], [q.x1, q.y1], [q.x2, q.y2]) < 80; });
  }
  function freeCorners781(o){
    var x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1);
    var T = onWall781([x0, y0], [x1, y0]), R = onWall781([x1, y0], [x1, y1]), B = onWall781([x0, y1], [x1, y1]), L = onWall781([x0, y0], [x0, y1]);
    var out = []; if (!T && !L) out.push("tl"); if (!T && !R) out.push("tr"); if (!B && !R) out.push("br"); if (!B && !L) out.push("bl"); return out;
  }
  function partRecs782(r){ var p = r && r.p; if (!p) return []; return (S.tatami || []).filter(function(o){ if (!o || !(o.part || o.fk === "flDoma")) return false; var c = roomAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); return c && c.cid === r.cid; }); }
  var PN782 = { flCF: "CF", floorFin: "フロアタイル", flComp: "フローリング", flOki: "置き床", flDoma: "土間", flMuku: "無垢板", flMuku30: "無垢板30", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flAge: "小上がり", flSheet: "フローリング" };
  function cvTxt782(x){ var q = window.KCUT781 ? KCUT781.cv(x) : null; return !q ? "直角" : (q.t === "r" ? "R" + q.v.toLocaleString("ja-JP") : "斜め " + q.v.toLocaleString("ja-JP")); }
  function cornerSheet781(r){
    var L = partRecs782(r); if (!L.length) return;
    var h = "<h3>角の形（斜め・R）</h3><p style='font-size:12.5px;color:var(--sub,#5B6673);margin:4px 0 8px'>床の側に出ている角だけ変えられます。土間は上り框、ほかの床は見切りの加工が見積に入ります。</p>", any = false;
    L.forEach(function(o, li){
      var fc = freeCorners781(o), w = Math.round(Math.abs(o.x1 - o.x0)), d = Math.round(Math.abs(o.y1 - o.y0)), nm = o.fk ? (PN782[o.fk] || "床") : "畳";
      h += "<div style='margin:8px 0 4px;font-size:13px;font-weight:800'>" + nm + "（" + w.toLocaleString("ja-JP") + "×" + d.toLocaleString("ja-JP") + "）</div>";
      if (!fc.length){ h += "<div style='font-size:12.5px;color:var(--sub,#5B6673)'>壁から離れた角がありません</div>"; return; }
      any = true;
      h += "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:6px'>" + fc.map(function(k){ return "<button type='button' class='btn sub' data-c781='" + li + "," + k + "' style='min-height:52px'>" + CN781[k] + "の角<br><small>" + cvTxt782(o.cut781 && o.cut781[k]) + "</small></button>"; }).join("") + "</div>";
    });
    h += "<div class='row' style='margin-top:12px'><button type='button' class='btn' id='c781Ok' style='width:100%;min-height:46px'>閉じる</button></div>";
    $("mbox").innerHTML = h; $("modal").hidden = false;
    $("c781Ok").onclick = function(){ $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-c781]").forEach(function(b){ b.onclick = function(){
      var q = b.dataset.c781.split(","), o = L[+q[0]], k = q[1]; if (!o) return; var dm = o.fk === "flDoma", what = dm ? "上り框" : "見切り";
      var cur = window.KCUT781 ? KCUT781.cv(o.cut781 && o.cut781[k]) : null, mx = Math.floor(Math.min(Math.abs(o.x1 - o.x0), Math.abs(o.y1 - o.y0)) * 0.5);
      function setC(t, v){
        try { pushUndo(); if (!o.cut781 || typeof o.cut781 !== "object") o.cut781 = {}; if (t && v > 0) o.cut781[k] = { t: t, v: v }; else { delete o.cut781[k]; if (!Object.keys(o.cut781).length) delete o.cut781; } save(); if (typeof drawPlan === "function") drawPlan(); var z = zumen(); if (z) z.open(); }
        catch(e){ warn("角の形", e); return; }
        say(t && v > 0 ? CN781[k] + "の角を" + (t === "r" ? "R" + v.toLocaleString("ja-JP") : "斜め " + v.toLocaleString("ja-JP") + "mm") + " にしました（見積に「" + what + " " + (t === "r" ? "R" : "斜め") + "加工」1か所。戻すで戻せます）" : CN781[k] + "の角を直角に戻しました");
      }
      function pad(t){ if (typeof openPad !== "function") return; openPad({ title: CN781[k] + "の角を" + (t === "r" ? "R" : "斜め") + "に", sub: t === "r" ? "Rの半径（mm）" : "切る寸法（角から、それぞれの辺に沿って）", unit: "mm", value: cur && cur.t === t ? cur.v : (t === "r" ? 400 : 450), done: function(v){
        if (v == null || !(v > 0)) return; v = Math.round(v); if (v > mx){ say("小さい範囲なので " + mx.toLocaleString("ja-JP") + "mm までです"); return; } setC(t, v); } }); }
      var H = "<h3>" + CN781[k] + "の角の形</h3><div style='display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px'>"
        + [["", "直角"], ["c", "斜め"], ["r", "R"]].map(function(x){ var on = (!cur && !x[0]) || (cur && cur.t === x[0]); return "<button type='button' class='btn" + (on ? "" : " sub") + "' data-t782='" + x[0] + "' style='min-height:64px;font-size:16px'>" + x[1] + "</button>"; }).join("")
        + "</div><div class='row' style='margin-top:12px'><button type='button' class='btn sub' id='c782No' style='width:100%;min-height:44px'>やめる</button></div>";
      $("mbox").innerHTML = H; $("c782No").onclick = function(){ $("modal").hidden = true; };
      $("mbox").querySelectorAll("[data-t782]").forEach(function(bt){ bt.onclick = function(){ var t = bt.dataset.t782; $("modal").hidden = true; if (!t) setC("", 0); else pad(t); }; });
    }; });
    if (!any) say("この部屋の床の一部分には、壁から離れた角がありません");
  }

  /* ===== 3b. リフォームの間仕切り：既存・新設・撤去（今の setPState） ===== */
  var partSel = -1, partObj = null, partBar = null;   /* 選んだ間仕切りは、物そのもので覚える（戻す・足す・消すで番号がずれても取り違えない） */
  function partIdx(){ rebind779(); var i = partObj ? (S.parts2D || []).indexOf(partObj) : -1; partSel = i; return i; }
  /* CAD-779：選んでいる間仕切り・垂れ壁・窓ドアを、中身が同じ物に付け直す。
     2階建てなどで、見積の計算などが階の記録を写し直すと、物が「同じ中身の別の物」に入れ替わる。
     前は「物が無くなった」と見て、間仕切りの帯が1秒ほどで消えていた（翔伍の実機指摘 11/29）。名札（nid）→中身が同じ、の順で探す */
  function same779(L, o){ if (!o || !Array.isArray(L)) return null; if (L.indexOf(o) >= 0) return o; var k, q; if (o.nid){ for (k = 0; k < L.length; k++){ q = L[k]; if (q && q.nid === o.nid) return q; } } var sg = JSON.stringify(o); for (k = 0; k < L.length; k++){ q = L[k]; if (q && JSON.stringify(q) === sg) return q; } return null; }
  function rebind779(){ try { if (partObj){ var a = same779(S.parts2D, partObj); if (a) partObj = a; } if (typeof tareObj !== "undefined" && tareObj){ var b = same779(S.tare, tareObj); if (b) tareObj = b; } if (sashObj){ var c = same779(S.sashes, sashObj); if (c) sashObj = c; } } catch(e){} }
  function isRf(){ try { return S.mode === "rf"; } catch(e){ return false; } }
  /* ===== CAD-699：触って候補（平面図の側）。候補の表は window.KOHO（立体と同じ物を使う） ===== */
  var lastP = null, wallObj = null;
  function pip(p, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
  function roomAtPt(p){ try { var r = roomAt(p[0], p[1]); return r || null; } catch(e){ return null; } }
  function kohoBtn(bar, it, B, fn){ var b = document.createElement("button"); b.type = "button"; b.style.cssText = B; b.textContent = it; b.onclick = fn; bar.appendChild(b); return b; }
  /* 置く：今の［置く］と同じ置き方（KAKU2 の specPut → placeAt）。置いたら道具は持たない */
  function putItem(it, p){
    var K = window.KAKU2; if (!K || !p) return { ok: false };
    /* CAD-780：緑の点の所に置いて、そのまま持つ（続けてタップすると同じ物を置ける。終わりは［やめる］）。置く・理由の言葉は KAKU2 の pick2put（dotPlace） */
    var D = window.__dot780; if (!D || !D.p) window.__dot780 = { where: "wall", p: p.slice(), d: p.slice(), t: Date.now() };
    try { K.off(); K.specPut(it[0], it[1], it[2]); } catch(e){ warn("候補を置く", e); return { ok: false }; }
    return { ok: true };
  }
  /* その他：その場所に置ける物を全部（分け方は今の［置く］と同じ） */
  function moreSheet(where, p, ttl){
    var G = window.KOHO ? window.KOHO.all(where) : [];
    $("mbox").innerHTML = "<h3>" + ttl + "</h3>" + G.map(function(g, gi){ return '<div style="margin:10px 0 4px;font-size:13px;font-weight:800;color:var(--sub,#5B6673)">' + g[0] + '</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + g[1].map(function(it, ii){ var ih73 = window.KOHO && KOHO.iconHtml ? KOHO.iconHtml(it) : it[2], hb73 = window.KOHO && KOHO.icon && KOHO.icon(it); return '<button type="button" class="btn sub' + (hb73 ? " b1173" : "") + '" data-k699="' + gi + "," + ii + '" style="min-height:44px">' + ih73 + "</button>"; }   /* CAD-1173：絵付き */).join("") + "</div>"; }).join("")
      + '<div class="row" style="margin-top:12px"><button type="button" class="btn" id="k699Ok" style="width:100%;min-height:46px">閉じる</button></div>';
    $("modal").hidden = false;
    $("k699Ok").onclick = function(){ $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-k699]").forEach(function(b){ b.onclick = function(){ var q = b.dataset.k699.split(","), it = G[+q[0]][1][+q[1]]; $("modal").hidden = true; putItem(it, p); closeAllBars(); }; });
  }
  function closeAllBars(){ closePart(); closeRoom(); }
  /* 候補の帯の1段目（ここに置く：候補3つ＋その他）を bar に足す */
  /* CAD-779：触った点（物が付く所・付く面）を、ごく小さい緑の点で出す。帯を閉じたら消える（翔伍の実機指摘：どっちの面のどこに置かれるか分からない） */
  function dot779(p){ setTimeout(dotDraw780, 0); }
  function dotDraw780(){ try { var D = window.__dot780; if (!A || !D || !D.d) return; var o = A.ov.querySelector("#k779dot"); if (o) o.remove(); var c = document.createElementNS(NS, "circle"); c.id = "k779dot"; c.setAttribute("cx", D.d[0]); c.setAttribute("cy", D.d[1]); c.setAttribute("r", "80");   /* 翔伍の指定：コンセントの記号と同じ大きさ（半径80mm・図面と一緒に拡大する） */ c.setAttribute("fill", "#16A34A"); c.setAttribute("fill-opacity", ".85"); c.setAttribute("stroke", "#fff"); c.setAttribute("stroke-width", "1.5"); c.setAttribute("vector-effect", "non-scaling-stroke"); A.ov.appendChild(c); } catch(e){} }
  function dotOff779(){ try { var o = A && A.ov.querySelector("#k779dot"); if (o) o.remove(); } catch(e){} }
  /* CAD-780：緑の点は、つまんで動かせる（壁の点は壁に沿って・反対の面へも。床の点は自由に）。位置は「端から○mm」で出し、数字でも直せる */
  function dotSet780(P){
    var D = window.__dot780; if (!D) return;
    var g = D.geo; if (!g){ D.p = P.slice(); D.d = P.slice(); return; }
    var dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2), m = Math.min(.45, 50 / L);
    var t = Math.max(m, Math.min(1 - m, ((P[0] - g.a[0]) * dx + (P[1] - g.a[1]) * dy) / L2)), sd = ((P[0] - g.a[0]) * g.n[0] + (P[1] - g.a[1]) * g.n[1]) >= 0 ? 1 : -1;
    if (g.fixSide) sd = g.s; g.s = sd; g.t = t;
    var cx = g.a[0] + dx * t, cy = g.a[1] + dy * t;
    D.p = [cx + g.n[0] * sd * g.o1, cy + g.n[1] * sd * g.o1]; D.d = [cx + g.n[0] * sd * g.o2, cy + g.n[1] * sd * g.o2];
  }
  function dotRef780(){   /* 物差しの端（縦の壁は上の端、横の壁は左の端）と、そこからの長さ */
    var D = window.__dot780, g = D && D.geo; if (!g) return null;
    var h = Math.abs(g.b[1] - g.a[1]) < Math.abs(g.b[0] - g.a[0]), aFirst = h ? g.a[0] <= g.b[0] : g.a[1] <= g.b[1];
    var L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), t = g.t == null ? .5 : g.t;
    return { lab: h ? "左の端から" : "上の端から", d: Math.round(L * (aFirst ? t : 1 - t)), L: Math.round(L * 10) / 10, aFirst: aFirst };   /* CAD-1090：全長は丸めない（1,137.5） */
  }
  function dotInfo780(){ var el = A && A.mid.querySelector("#k780DotInfo"); var r = dotRef780(); if (el && r) el.innerHTML = '<span style="color:#16A34A">●</span> ' + r.lab + " " + r.d.toLocaleString("ja-JP") + "mm（壁の芯・全長 " + r.L.toLocaleString("ja-JP") + "）"; }
  function dotPad780(){
    var r = dotRef780(), D = window.__dot780; if (!r || !D || typeof openPad !== "function") return;
    /* CAD-1090：外壁の緑の点の数字を開いた人が、辺の長さを直したかった時の出口（翔伍 12/13：ここで辺の寸法を打とうとしていた） */
    var ex1090 = (wallObj && D.where === "wall" && D.geo && D.geo.fixSide) ? [{ label: "この壁の長さを直す", fn: function(){ var j = wallObj ? wallObj.i : -1; try { closePad(); } catch(e){} closePart(); if (j >= 0) setTimeout(function(){ tapT = Date.now(); open(j); }, 80); } }] : [];
    openPad({ title: "緑の点の位置", sub: r.lab + "（壁の芯）", unit: "mm", value: r.d, extra: ex1090, done: function(v){
      if (!(v >= 0)) return; var g = D.geo, L = r.L || 1, f = Math.max(0, Math.min(1, v / L)), t = r.aFirst ? f : 1 - f;
      var cx = g.a[0] + (g.b[0] - g.a[0]) * t, cy = g.a[1] + (g.b[1] - g.a[1]) * t, fs = g.fixSide; g.fixSide = true; dotSet780([cx + g.n[0] * g.s * 10, cy + g.n[1] * g.s * 10]); g.fixSide = fs; dotDraw780(); dotInfo780();
    } });
  }
  function kohoRow(bar, where, p, rm, wk, dotP, geo){
    if (where === "wall" && window.KC1106 && KC1106.pend()){ var p1106 = p.slice(); setTimeout(function(){ closeAllBars(); window.__dot780 = null; KC1106.one(p1106); }, 0); return; }   /* CAD-1106：［一面だけ色を変える］の後に押した壁 */
    if (!window.KOHO || !p) return;
    window.__dot780 = { where: where, p: p.slice(), d: (dotP || p).slice(), geo: geo || null, t: Date.now() };   /* CAD-780：緑の点＝これから置く所 */
    if (geo){ var g0 = geo, dx0 = g0.b[0] - g0.a[0], dy0 = g0.b[1] - g0.a[1]; g0.t = ((p[0] - g0.a[0]) * dx0 + (p[1] - g0.a[1]) * dy0) / ((dx0 * dx0 + dy0 * dy0) || 1); }
    dot779(dotP || p);
    var nm = rm ? roomNm(rm) : "", top = window.KOHO.cands({ where: where, room: nm, mode: isRf() ? "rf" : "zo" });
    var row = document.createElement("div"); row.className = "k847koho"; row._k847 = { where: where, p: p.slice(), top: top, wk: wk, nm: nm }; row.style.cssText = "display:flex;gap:6px;align-items:center;width:100%";
    var B = "flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#F3F7FC;font:inherit;font-size:13px;font-weight:800;color:var(--ai,#2563B0);overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    top.forEach(function(it){ kohoBtn(row, it[2].replace(/（.*?）/g, ""), B, function(){ putItem(it, p); closeAllBars(); }); });
    if (wk && window.KAKU2 && KAKU2.choose) kohoBtn(row, "ドア・窓", B.replace("flex:1 1 0", "flex:0 0 auto").replace("padding:0 4px", "padding:0 8px"), function(){ var D = window.__dot780, pp = (D && D.p) ? D.p.slice() : p; window.__dot780 = null; closeAllBars(); KAKU2.choose({ where: wk, room: nm, p: pp }); });   /* CAD-711：触った壁に付けられる建具だけ */
    kohoBtn(row, "その他", B.replace("flex:1 1 0", "flex:0 0 auto").replace("padding:0 4px", "padding:0 10px"), function(){ moreSheet(where, p, (nm ? nm + "の" : "") + (where === "wall" ? "壁に置く物" : "床・天井に置く物")); });
    bar.insertBefore(row, bar.firstChild);
    if (geo){ var inf = document.createElement("button"); inf.type = "button"; inf.id = "k780DotInfo"; inf.style.cssText = "width:100%;min-height:30px;border:0;background:none;padding:0 2px;font:inherit;font-size:12px;font-weight:700;color:var(--sub,#5B6673);text-align:left"; inf.onclick = dotPad780; bar.insertBefore(inf, bar.firstChild); setTimeout(dotInfo780, 0); }   /* 緑の点の位置（タップで数字） */
    bar.style.flexWrap = "wrap";
    if (where === "wall"){ var cx = bar.querySelector('[aria-label="閉じる"]'), fb = document.createElement("button"); fb.type = "button"; fb.textContent = "仕上げ"; fb.dataset.k847 = "fin"; fb.style.cssText = B.replace("flex:1 1 0", "flex:0 0 auto").replace("padding:0 4px", "padding:0 12px"); fb.onclick = function(){ finWall(p); }; if (cx) bar.insertBefore(fb, cx); else row.appendChild(fb); }   /* CAD-744 */
  }
  /* 外壁の帯：候補＋［寸法］ */
  /* ===== CAD-954（Opus）：［壁の中］＝柱の幅とボードの厚み（翔伍 12/07：解体した時にその場で設定できるように。2回押せば終わり）=====
     柱［90］［105］［120］［数字］／ボード［なし（真壁）］［9.5］［12.5］［数字］→［この壁だけ］［この部屋の壁ぜんぶ］［家じゅう］で決まって閉じる。
     決めた壁は図面で色が変わる。内々・天井の割り付け・枕棚などの寸法・見積は wallOn954 を通るので、その場で直る */
  var WN954 = null;
  function wnClose954(){ if (WN954){ try { WN954.remove(); } catch(e){} WN954 = null; } }
  function wnSheet954(tg){
    if (!A || typeof wnOf954 !== "function") return { ok: false };
    var obj = tg.t === "e" ? (S.edges || [])[tg.i] : tg.q; if (!obj) return { ok: false };
    var cur = wnOf954(obj); try { walls954().forEach(function(w){ if (w.o !== obj) return; var vt = Math.abs(w.x1 - w.x2) < 1, a = vt ? tg.p[1] : tg.p[0]; if (a >= Math.min(vt ? w.y1 : w.x1, vt ? w.y2 : w.x2) && a <= Math.max(vt ? w.y1 : w.x1, vt ? w.y2 : w.x2)) cur = w; }); } catch(e){}   /* 押した所の範囲の値 */
    var v = { p: cur.p, b: cur.b }, P0 = pts(), Lw = tg.t === "e" ? Math.round(Math.hypot(P0[(tg.i + 1) % P0.length][0] - P0[tg.i][0], P0[(tg.i + 1) % P0.length][1] - P0[tg.i][1])) : Math.round(Math.hypot(obj.x2 - obj.x1, obj.y2 - obj.y1));
    wnClose954(); closePart();
    var box = WN954 = document.createElement("div"); box.id = "wn954";
    box.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:6;padding:10px;border-radius:12px;background:#fff;border:1.5px solid #E07B1F;box-shadow:0 4px 14px rgba(0,0,0,.18);color:#18202A";
    box.addEventListener("pointerdown", function(e){ e.stopPropagation(); });
    var B = "flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#18202A;padding:0 4px";
    var on = function(b, y){ b.style.setProperty("background", y ? "#FFF1E3" : "#fff", "important"); b.style.setProperty("border", y ? "2px solid #E07B1F" : "1px solid #DCE3EB", "important"); b.style.setProperty("color", y ? "#9A4A08" : "#18202A", "important"); };
    var row = function(lab, key, opts, padT, padU){
      var r = document.createElement("div"); r.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:8px";
      var l = document.createElement("div"); l.textContent = lab; l.style.cssText = "flex:0 0 52px;font-size:13px;font-weight:800;color:#5B6673"; r.appendChild(l);
      var bs = [], hit = false;
      opts.forEach(function(o){ var b = document.createElement("button"); b.type = "button"; b.textContent = o[1]; b.style.cssText = B; b.onclick = function(){ v[key] = o[0]; paint(); }; b.__v = o[0]; bs.push(b); r.appendChild(b); });
      var nb = document.createElement("button"); nb.type = "button"; nb.style.cssText = B + ";flex:0 0 64px"; r.appendChild(nb);
      nb.onclick = function(){ openPad({ title: padT, unit: "mm", value: v[key], done: function(x){ x = +x; if (!(x >= (key === "b" ? 0 : 30) && x <= (key === "b" ? 60 : 300))){ say(key === "b" ? "ボードは0〜60mmで入れてください" : "柱は30〜300mmで入れてください"); return; } v[key] = x; paint(); } }); };
      var paint1 = function(){ var any = false; bs.forEach(function(b){ var y = Math.abs(b.__v - v[key]) < .01; any = any || y; on(b, y); }); on(nb, !any); nb.textContent = any ? "数字" : String(v[key]); };
      box.appendChild(r); return paint1;
    };
    var hd = document.createElement("div"); hd.style.cssText = "display:flex;align-items:center;gap:8px";
    hd.innerHTML = '<div style="flex:1 1 auto;min-width:0"><b style="font-size:15px">壁の中</b> <span style="font-size:12px;color:#5B6673">' + (tg.t === "e" ? "外壁" : "間仕切り") + " " + Lw.toLocaleString("ja-JP") + "mm</span></div>";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "閉じる"); x.style.cssText = B + ";flex:0 0 44px"; x.onclick = wnClose954; hd.appendChild(x); box.appendChild(hd);
    var pa = row("柱", "p", [[90, "90"], [105, "105"], [120, "120"]], "柱の幅", "mm");
    var pb = row("ボード", "b", [[0, "なし(真壁)"], [9.5, "9.5"], [12.5, "12.5"]], "壁ボードの厚み", "mm");
    var info = document.createElement("div"); info.style.cssText = "margin:8px 2px 0;font-size:12px;color:#5B6673"; box.appendChild(info);
    var sr = document.createElement("div"); sr.style.cssText = "display:flex;gap:6px;margin-top:8px"; box.appendChild(sr);
    function paint(){ pa(); pb(); var t = v.p + 2 * v.b; info.textContent = "壁の厚み " + (Math.round(t * 10) / 10) + "mm（柱" + v.p + (v.b > 0 ? "＋ボード" + v.b + "×2" : "・真壁") + "）。下で決めると内々・天井・見積がその場で直ります"; }
    var rmWalls = function(){   /* 押した側の部屋の、芯々の四角の4辺にのる壁 */
      var r = null, ms = []; try { r = roomAt(tg.p[0], tg.p[1]); ms = roomStats(+S.ch || 2400) || []; } catch(e){}
      var m = r ? ms.find(function(mm){ return mm.r === r || (mm.r && mm.r.cid === r.cid); }) : null; if (!m) return null;
      var cb = coreBB951(m), out = [];
      walls954().forEach(function(w){ var vt = Math.abs(w.x1 - w.x2) < 1, hz = Math.abs(w.y1 - w.y2) < 1;
        var onV = vt && (Math.abs(w.x1 - cb.x0) < 1 || Math.abs(w.x1 - cb.x1) < 1), onH = hz && (Math.abs(w.y1 - cb.y0) < 1 || Math.abs(w.y1 - cb.y1) < 1); if (!onV && !onH) return;
        var lo = Math.max(onV ? Math.min(w.y1, w.y2) : Math.min(w.x1, w.x2), onV ? cb.y0 : cb.x0), hi = Math.min(onV ? Math.max(w.y1, w.y2) : Math.max(w.x1, w.x2), onV ? cb.y1 : cb.x1);
        if (hi - lo > 50 && w.o) out.push({ o: w.o, a: lo, z: hi, vt: onV }); });
      return { list: out, lbl: roomLbl(m.r) };
    };
    var done = function(n, what){ var mv = 0; try { mv = reUchi954(); } catch(e){} try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { if (window.ZUMEN) ZUMEN.redraw(); } catch(e){} try { window.dispatchEvent(new Event("mado-change")); } catch(e){}
      wnClose954(); say(what + "を 柱" + v.p + "・" + (v.b > 0 ? "ボード" + v.b : "真壁") + " にしました" + (n > 1 ? "（" + n + "枚の壁）" : "") + (mv ? "。測った内法はそのままにして、芯々を直しました" : "") + "（戻すで戻せます）"); };
    var set1 = function(o){ if (!o) return; o.wn954 = { p: v.p, b: v.b }; delete o.wn954r; };
    var setR = function(t){   /* 部屋の範囲だけ。壁の全長なら壁ごと */
      var o = t.o, P1 = pts(), ei = (S.edges || []).indexOf(o), a0, a1;
      if (ei >= 0){ var pa = P1[ei], pc = P1[(ei + 1) % P1.length]; a0 = t.vt ? Math.min(pa[1], pc[1]) : Math.min(pa[0], pc[0]); a1 = t.vt ? Math.max(pa[1], pc[1]) : Math.max(pa[0], pc[0]); }
      else { a0 = t.vt ? Math.min(o.y1, o.y2) : Math.min(o.x1, o.x2); a1 = t.vt ? Math.max(o.y1, o.y2) : Math.max(o.x1, o.x2); }
      if (t.a <= a0 + 1 && t.z >= a1 - 1){ set1(o); return; }
      o.wn954r = (Array.isArray(o.wn954r) ? o.wn954r : []).filter(function(r){ return r.z <= t.a + .5 || r.a >= t.z - .5; }).concat([{ a: t.a, z: t.z, p: v.p, b: v.b }]);
    };
    [["one", "この壁だけ"], ["room", "この部屋の壁ぜんぶ"], ["all", "家じゅう"]].forEach(function(k){
      var b = document.createElement("button"); b.type = "button"; b.textContent = k[1]; b.style.cssText = B + ";font-size:13px;line-height:1.2"; sr.appendChild(b);
      b.onclick = function(){
        try { pushUndo(); } catch(e){}
        if (k[0] === "one"){ set1(obj); done(1, "この壁"); return; }
        if (k[0] === "room"){ var rw = rmWalls(); if (!rw || !rw.list.length){ set1(obj); done(1, "この壁（部屋が見つからないので、この壁だけ）"); return; } rw.list.forEach(setR); done(rw.list.length, rw.lbl + "の壁"); return; }
        S.wn954 = { p: v.p, b: v.b }; (S.edges || []).forEach(function(e){ if (e){ delete e.wn954; delete e.wn954r; } }); (S.parts2D || []).forEach(function(q){ if (q){ delete q.wn954; delete q.wn954r; } }); done(1, "家じゅうの壁");
      };
    });
    paint(); A.mid.appendChild(box);
    return { ok: true };
  }
  function openWall(i, p){
    if (!A) return { ok: false };
    var P = pts(), a = P[i], b = P[(i + 1) % P.length]; if (!a || !b) return { ok: false };
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, q = [p[0] + nx * 40, p[1] + ny * 40];
    if (!pip(q, P)) q = [p[0] - nx * 40, p[1] - ny * 40];   /* 家の内側へ少しずらした点で置く（壁の内側の面に付く） */
    wallObj = { i: i, p: q };
    if (!partBar){ partBar = document.createElement("div"); partBar.id = "k3PartBar"; partBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(partBar)) A.mid.appendChild(partBar);
    partBar.dataset.lab = "w|" + i;
    var B = "flex:1 1 0;min-width:0;min-height:40px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)";
    /* CAD-1090（翔伍 12/13「辺の寸法変えたいのに、やりにくい」）：外壁も間仕切り（CAD-891）と同じに、長さは青い札で出し、押すとその辺の長さの数字。
       前は文字だけの「外壁 1,138mm」と［外壁の寸法］のボタンで、壁の上の青い数字（緑の点の位置）の方を辺の寸法と思って押してしまった。長さは丸めない（1,137.5） */
    partBar.innerHTML = "";
    var chip1090 = document.createElement("button"); chip1090.type = "button"; chip1090.id = "k1090LenChip";
    chip1090.style.cssText = "flex:0 0 auto;min-height:44px;padding:4px 10px;border-radius:8px;border:1.5px solid #185FA5;background:#E6F1FB;color:#0C447C;font:inherit;font-size:12px;font-weight:800;line-height:1.3;text-align:center";
    chip1090.style.setProperty("border", "1.5px solid #185FA5", "important"); chip1090.style.setProperty("background", "#E6F1FB", "important"); chip1090.style.setProperty("color", "#0C447C", "important");
    chip1090.innerHTML = "外壁<br>" + (Math.round(L * 10) / 10).toLocaleString("ja-JP") + "mm";
    chip1090.onclick = function(){ var j = wallObj ? wallObj.i : -1; closePart(); if (j >= 0){ tapT = Date.now(); open(j); } };
    partBar.appendChild(chip1090);
    kohoBtn(partBar, "描き直す", B.replace("flex:1 1 0", "flex:0 0 auto") + ";padding:0 12px", function(){ closePart(); var rb = document.getElementById("kakuRedraw"); if (rb) rb.click(); });   /* CAD-953（翔伍 12/07「描き直すも見つからない」）：外壁を押した帯にも */
    kohoBtn(partBar, "壁の中", B.replace("flex:1 1 0", "flex:0 0 auto") + ";padding:0 12px", function(){ var wo = wallObj; if (!wo) return; wnSheet954({t: "e", i: wo.i, p: wo.p}); });   /* CAD-954 */
    var x = kohoBtn(partBar, "×", B + ";flex:0 0 44px", function(){ window.__dot780 = null; closePart(); }); x.setAttribute("aria-label", "閉じる");
    var t779 = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L))), s779 = ((q[0] - p[0]) * nx + (q[1] - p[1]) * ny) >= 0 ? 1 : -1;
    kohoRow(partBar, "wall", q, roomAtPt([q[0] + (q[0] - p[0]) * 4, q[1] + (q[1] - p[1]) * 4]), "ext", [a[0] + (b[0] - a[0]) * t779 + nx * s779 * 170, a[1] + (b[1] - a[1]) * t779 + ny * s779 * 170], { a: a.slice(), b: b.slice(), n: [nx, ny], s: s779, o1: 40, o2: 170, fixSide: true });   /* 外壁の点は内側の面だけ */   /* 緑の点は、壁の内側の面のすぐ外 */   /* 部屋の名前は、壁から少し奥（約200mm）の点で見る */
    try { while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild); var l = document.createElementNS(NS, "line"); l.setAttribute("class", "k3sel"); l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]); l = box737(l); A.ov.appendChild(l); } catch(e){}
    return { ok: true, i: i };
  }
  /* CAD-747：2階に描いている「下の階の階段」。記録は下の階の物なので、帯から［1階で直す］［消す］ */
  function belowAt747(p){
    var md = null; try { md = MADO.read(); } catch(e){} var L = md && md.below && md.below.stairs; if (!L || !L.length || typeof tkExt !== "function") return null;
    var hit = null; L.forEach(function(q){ var o = q.raw || q; if (typeof o.x !== "number") return; var e = tkExt(o); if (Math.abs(p[0] - o.x) <= e[0] && Math.abs(p[1] - o.y) <= e[1]) hit = { fi: md.below.fi, id: q.id || o.nid, raw: o }; });
    return hit;
  }
  function openBelow747(bs){
    if (!A) return;
    if (!partBar){ partBar = document.createElement("div"); partBar.id = "k3PartBar"; partBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(partBar)) A.mid.appendChild(partBar);
    partBar.dataset.lab = "b|" + bs.id; partBar.style.flexWrap = "wrap";
    var B = "flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)", fl = (bs.fi | 0) + 1;
    partBar.innerHTML = "<div style='width:100%;font-size:12.5px;font-weight:700;color:var(--sub,#5B6673);line-height:1.4'>" + fl + "階の階段（ここは下りの吹き抜け）。記録は" + fl + "階にあるので、" + fl + "階で直します</div>";
    var mk2 = function(t, fn, css){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B + (css || ""); b.onclick = fn; partBar.appendChild(b); return b; };
    try { if (window.stairWarnAll748){ var W749 = stairWarnAll748().filter(function(t){ return /この階の間仕切り/.test(t); }); if (W749.length) partBar.insertAdjacentHTML("beforeend", stairWarnHtml748(W749)); } } catch(e){}   /* CAD-749 */
    /* 下の階へ移って、その階の階段を選ぶ（帯が出るまで少し待つ）。then＝選べた後にすること */
    var go = function(then){ closePart(); var id = bs.id; try { flSwitch(bs.fi); } catch(e){ say("階を替えられませんでした"); return; }
      var n = 0, tick = function(){ n++; try { var z = zumen(); if (z && z.open && !(z.isOpen && z.isOpen())) z.open(); } catch(e){} try { sync(); } catch(e){}
        var j = (S.tenken || []).findIndex(function(o){ return o && o.k === "stair" && o.nid === id; }); if (j < 0) j = (S.tenken || []).findIndex(function(o){ return o && o.k === "stair"; });
        var r = (A && j >= 0) ? openThing("k", j) : null; if (r && r.ok !== false){ then(j); return; } if (n < 12) setTimeout(tick, 250); else say(fl + "階に移りました。階段をさわってください"); };
      setTimeout(tick, 250); };
    mk2(fl + "階で直す", function(){ go(function(){ say(fl + "階の階段です。大きさ・向き・動かす・消すができます"); }); }, ";color:var(--ai,#2563B0);border-color:var(--ai,#2563B0)");
    mk2("消す", function(){ go(function(j){ try { pushUndo(); S.tenken.splice(j, 1); save(); if (typeof drawPlan === "function") drawPlan(); closeThing(); } catch(e){ warn("階段を消す", e); return; } say(fl + "階の階段を消しました（戻すで戻せます）"); }); }, ";color:#B91C1C");
    var x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "閉じる"); x.style.cssText = B + ";flex:0 0 44px"; x.onclick = closePart; partBar.appendChild(x);
    return { ok: true };
  }
  var tareObj = null;
  function tareLab(q){ return "垂れ壁 下がり" + (q.h || 400) + "|" + Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)); }
  function openTare(i){
    var q = (S.tare || [])[i]; if (!A || !q) return { ok: false };
    closePart(); tareObj = q;
    if (!partBar){ partBar = document.createElement("div"); partBar.id = "k3PartBar"; partBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)"; }
    if (!A.mid.contains(partBar)) A.mid.appendChild(partBar);
    var B = "flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)", lb = tareLab(q).split("|");
    partBar.dataset.lab = "t|" + tareLab(q);
    partBar.innerHTML = '<div style="flex:0 0 auto;font-size:12px;font-weight:700;color:var(--sub,#5B6673);line-height:1.3">' + lb[0] + "<br>" + (+lb[1]).toLocaleString("ja-JP") + "mm</div>";
    var hb = document.createElement("button"); hb.type = "button"; hb.textContent = "下がり"; hb.style.cssText = B; hb.onclick = function(){ var j = (S.tare || []).indexOf(tareObj); if (j >= 0 && typeof tareEdit === "function") tareEdit(j); }; partBar.appendChild(hb);
    var x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "閉じる"); x.style.cssText = B + ";flex:0 0 44px"; x.onclick = closePart; partBar.appendChild(x);
    markPart();
    return { ok: true, i: i };
  }
  function tareAt(p){
    var best = -1, bd = 16 * pxmm();
    (S.tare || []).forEach(function(q, i){ var d = segD(p[0], p[1], [q.x1, q.y1], [q.x2, q.y2]); if (d < bd){ bd = d; best = i; } });
    return best;
  }
  function partAt(p){
    var best = -1, bd = 16 * pxmm();
    (S.parts2D || []).forEach(function(q, i){ var d = segD(p[0], p[1], [q.x1, q.y1], [q.x2, q.y2]); if (d < bd){ bd = d; best = i; } });
    return best;
  }
  function formLab(q){   /* 帯の左の名前：形と高さ（垂れ壁は天井からの下がり、腰壁は床からの高さ） */
    var f = "full"; try { if (typeof partForm292 === "function") f = partForm292(q); } catch(e){}
    if (f === "tare") return "垂れ壁 下がり" + (q.wfh || 600);
    if (f === "koshi") return "腰壁 H" + (q.top || q.wfh || 900);
    return f === "fuka" ? "ふかし壁" : f === "open" ? "開放（壁なし）" : "間仕切り";
  }
  function stName(st){ return st === "new" ? "新設" : st === "remove" ? "撤去" : "既存"; }
  function openPart(i){
    if (!A || typeof setPState !== "function" || typeof pState !== "function") return { ok: false };
    var q = (S.parts2D || [])[i]; if (!q) return { ok: false };
    partSel = i; partObj = q; tareObj = null;
    if (!partBar){
      partBar = document.createElement("div"); partBar.id = "k3PartBar";
      partBar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)";
    }
    if (!A.mid.contains(partBar)) A.mid.appendChild(partBar);
    var L = Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1) * 10) / 10, cur = pState(q), B = "flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";   /* CAD-1090：丸めない（1,137.5） */
    partBar.dataset.lab = formLab(q) + "|" + cur;
    partBar.innerHTML = "";
    /* CAD-891（翔伍の指示 2026-12-03）：名前と長さは図面と同じ青枠チップで出し、押すと長さを変えられる */
    var chip891 = document.createElement("button"); chip891.type = "button"; chip891.id = "k891LenChip";
    chip891.style.cssText = "flex:0 0 auto;min-height:44px;padding:4px 10px;border-radius:8px;border:1.5px solid #185FA5;background:#E6F1FB;color:#0C447C;font:inherit;font-size:12px;font-weight:800;line-height:1.3;text-align:center";
    /* テーマのボタン規則（!important）に勝つため、色は important で固定する */
    chip891.style.setProperty("border", "1.5px solid #185FA5", "important");
    chip891.style.setProperty("background", "#E6F1FB", "important");
    chip891.style.setProperty("color", "#0C447C", "important");
    chip891.innerHTML = formLab(q) + "<br>" + L.toLocaleString("ja-JP") + "mm";
    chip891.onclick = function(){
      if (ends780 && cur !== "remove"){ lenPad780(ends780.free); return; }
      if (typeof openPad === "function" && typeof setLen === "function") openPad({ title: "間仕切りの長さ", value: L, extra: [1, 2, 4, 6, 8].map(function(k){ return k * MOD * 2; }).map(function(v){ return { label: v.toLocaleString("ja-JP"), fn: function(){ closePad(); pushUndo(); setLen(q, v); save(); drawPlan(); var j = partIdx(); if (j >= 0) openPart(j); } }; }), done: function(v){ if (v){ pushUndo(); setLen(q, v); save(); drawPlan(); var j = partIdx(); if (j >= 0) openPart(j); } } });
    };
    partBar.appendChild(chip891);
    if (isRf()) [["keep", "既存"], ["new", "新設"], ["remove", "撤去"]].forEach(function(o){
      var b = document.createElement("button"); b.type = "button"; b.textContent = o[1]; b.style.cssText = B;
      if (o[0] === cur){ b.style.background = o[0] === "remove" ? "#FDECEC" : "#E6EFFA"; b.style.borderColor = o[0] === "remove" ? "#C62828" : "var(--ai,#2563B0)"; b.style.color = o[0] === "remove" ? "#C62828" : "var(--ai,#2563B0)"; }
      b.onclick = function(){ setSt(o[0]); }; partBar.appendChild(b);
    });
    /* CAD-687：形（普通の壁・垂れ壁・腰壁・ふかす・開放）。今の partFormSheet292 をそのまま開く（新築・リフォームどちらも） */
    if (typeof partFormSheet292 === "function"){ var fb = document.createElement("button"); fb.type = "button"; fb.textContent = "形"; fb.style.cssText = B; fb.onclick = function(){ var j = partIdx(); if (j >= 0) partFormSheet292(j); }; partBar.appendChild(fb); }
    /* CAD-954：［壁の中］（柱・ボード厚）。押した側の部屋を「この部屋」にする */
    if (cur !== "remove"){ var wb954 = document.createElement("button"); wb954.type = "button"; wb954.textContent = "壁の中"; wb954.style.cssText = B; wb954.onclick = function(){ var j = partIdx(); if (j < 0) return; var q2 = S.parts2D[j], Lq2 = Math.hypot(q2.x2 - q2.x1, q2.y2 - q2.y1) || 1, nx2 = -(q2.y2 - q2.y1) / Lq2, ny2 = (q2.x2 - q2.x1) / Lq2, tp = lastP || [(q2.x1 + q2.x2) / 2, (q2.y1 + q2.y2) / 2], sd2 = ((tp[0] - q2.x1) * nx2 + (tp[1] - q2.y1) * ny2) >= 0 ? 1 : -1, tq2 = Math.max(.1, Math.min(.9, ((tp[0] - q2.x1) * (q2.x2 - q2.x1) + (tp[1] - q2.y1) * (q2.y2 - q2.y1)) / (Lq2 * Lq2)));
      wnSheet954({t: "p", q: q2, p: [q2.x1 + (q2.x2 - q2.x1) * tq2 + nx2 * sd2 * 150, q2.y1 + (q2.y2 - q2.y1) * tq2 + ny2 * sd2 * 150]}); }; partBar.appendChild(wb954); }
    /* CAD-780：［位置］［長さ］を数字で。端の丸をつまむと伸び縮み */
    var K780 = window.KAKU2, ref780 = (K780 && K780.partRef) ? K780.partRef(q) : null, ends780 = (K780 && K780.partEnds) ? K780.partEnds(q) : null;
    if (ref780 && cur !== "remove"){ var pb = document.createElement("button"); pb.type = "button"; pb.style.cssText = B + ";line-height:1.1"; pb.innerHTML = '<span style="display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)">位置</span>' + Math.round(ref780.d).toLocaleString("ja-JP"); pb.onclick = function(){ posPad780(); }; partBar.appendChild(pb); }
    if (ends780 && cur !== "remove"){ var lb = document.createElement("button"); lb.type = "button"; lb.style.cssText = B + ";line-height:1.1"; lb.innerHTML = '<span style="display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)">長さ</span>' + ends780.len.toLocaleString("ja-JP"); lb.onclick = function(){ lenPad780(ends780.free); }; partBar.appendChild(lb); setTimeout(handles780, 0); }
    /* CAD-896（翔伍 12/03）：ふかし壁は［厚み］を数字で変えられる（壁の面から仕上げまで。図面と立体の厚みが変わる。見積は面積と長さなので金額は変わらない） */
    var f896 = "full"; try { f896 = partForm292(q); } catch(e){}
    if (f896 === "fuka" && cur !== "remove" && typeof openPad === "function"){ var tb = document.createElement("button"); tb.type = "button"; tb.style.cssText = B + ";line-height:1.1"; var th896 = +q.fkD >= 20 ? +q.fkD : 120;
      tb.innerHTML = '<span style="display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)">厚み</span>' + th896;
      var setTh896 = function(v){ v = Math.round(+v); if (!(v >= 20 && v <= 400)){ say("厚みは20〜400mmで入れてください"); return; } try { pushUndo(); } catch(e){} q.fkD = v; try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { if (window.ZUMEN) ZUMEN.redraw(); } catch(e){} var j = partIdx(); if (j >= 0) openPart(j); say("ふかし壁の厚みを " + v + "mm にしました（戻すで戻せます）"); };
      tb.onclick = function(){ openPad({ title: "ふかし壁の厚み", sub: "下地と仕上げを合わせた厚み", unit: "mm", value: th896, extra: [45, 60, 75, 90, 120, 150].map(function(v){ return { label: String(v), fn: function(){ closePad(); setTh896(v); } }; }), done: function(v){ if (v) setTh896(v); } }); };
      partBar.appendChild(tb); }
    var x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "閉じる"); x.style.cssText = B + ";flex:0 0 44px"; x.onclick = function(){ window.__dot780 = null; closePart(); }; partBar.appendChild(x);
    /* CAD-699：触った側の面に置く候補（タップした点を間仕切りから40mm、触った側へ） */
    if (lastP && pState(q) !== "remove"){ var Lq = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1, nx = -(q.y2 - q.y1) / Lq, ny = (q.x2 - q.x1) / Lq, sd = ((lastP[0] - q.x1) * nx + (lastP[1] - q.y1) * ny) >= 0 ? 1 : -1, tq = ((lastP[0] - q.x1) * (q.x2 - q.x1) + (lastP[1] - q.y1) * (q.y2 - q.y1)) / (Lq * Lq), t2 = Math.max(.05, Math.min(.95, tq)); var pp = [q.x1 + (q.x2 - q.x1) * t2 + nx * sd * 40, q.y1 + (q.y2 - q.y1) * t2 + ny * sd * 40]; kohoRow(partBar, "wall", pp, roomAtPt([pp[0] + nx * sd * 160, pp[1] + ny * sd * 160]), "part", [q.x1 + (q.x2 - q.x1) * t2 + nx * sd * 150, q.y1 + (q.y2 - q.y1) * t2 + ny * sd * 150], { a: [q.x1, q.y1], b: [q.x2, q.y2], n: [nx, ny], s: sd, o1: 40, o2: 150 });   /* 点はコンセントの記号が描かれる所（壁の面から約95mm） */ }   /* 緑の点は、触った側の面のすぐ外 */
    markPart();
    return { ok: true, i: i, state: cur };
  }
  function setSt(st){
    var pi0 = partIdx(), q = pi0 >= 0 ? S.parts2D[pi0] : null; if (!q) { closePart(); return { ok: false }; }
    if (pState(q) === st) return { ok: true, same: true };
    try { pushUndo(); setPState(q, st); save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("間仕切りの状態", e); return { ok: false }; }
    say("間仕切りを「" + stName(st) + "」にしました（戻すで戻せます）");
    var qq = q; setTimeout(function(){ if (partObj === qq){ var j = partIdx(); if (j >= 0) openPart(j); else closePart(); } }, 60);
    return { ok: true, state: st };
  }
  function markPart(){
    if (!A) return; while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild);
    var pi1 = partIdx(), q = pi1 >= 0 ? S.parts2D[pi1] : ((S.tare || []).indexOf(tareObj) >= 0 ? tareObj : null); if (!q) return;
    var l = document.createElementNS(NS, "line"); l.setAttribute("class", "k3sel");
    l.setAttribute("x1", q.x1); l.setAttribute("y1", q.y1); l.setAttribute("x2", q.x2); l.setAttribute("y2", q.y2);
    l = box737(l);
    A.ov.appendChild(l);
  }
  function closePart(){ wnClose954(); partSel = -1; partObj = null; tareObj = null; wallObj = null; dotOff779(); if (partBar && partBar.parentNode) partBar.parentNode.removeChild(partBar); if (A && !editing) while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild); }
  /* 指を離した直後、同じ場所に「クリック」が届く。開いたばかりのパッドのボタン（×など）に当たって閉じないよう、それだけ捨てる */
  var tapT = 0;
  document.addEventListener("click", function(e){
    if (!tapT || Date.now() - tapT > 450) return;
    var t = e.target; if (t && t.closest && t.closest("#pad")){ tapT = 0; e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ===== 3. 数字パッドを開く（今の editEdge をそのまま） ===== */
  function open(i){
    if (!usable() || busy() || !(i >= 0) || !S.edges[i]) return { ok: false };
    var z = zumen();
    if (!editing){ vb0 = z ? z.view() : null; key0 = boxKey(); try { edSnap = S.edges.map(function(e){ return e.v + "|" + (e.set ? 1 : 0); }); } catch(e){ edSnap = null; } }
    editing = true; document.body.classList.add("k3pad"); say("");
    try { editEdge(i); } catch(e){ warn("editEdge", e); endEdit(true); return { ok: false }; }
    setTimeout(onPadShown, 30);
    return { ok: true, edge: i };
  }
  function onPadShown(){
    if (!editing || !A) return;
    if (!padOpen()){ endEdit(); return; }
    fitAbovePad(); mark();
  }
  /* CAD-787 翔伍「ここ図面の大きさ大きく保てないの？」：iPhone でキーボードが出た時と同じに、図面の大きさは変えず、入れている辺が
     パッドの上に見える所へ動かすだけにする（前は家全体をパッドの上に収めるため、図面を小さく縮めていた）。
     今の大きさで家全体がパッドの上に収まる時だけ、家をパッドの上の真ん中に。follow＝前へ／次へで辺が変わった時：見えていれば動かさない */
  function fitAbovePad(follow){
    try {
      var z = zumen(), s = plan(); if (!z || !s) return;
      var r = s.getBoundingClientRect(), pr = pad().getBoundingClientRect(), W = r.width, H = r.height, h1 = Math.max(80, Math.min(H, pr.top - r.top) - 8), cur = z.view();
      if (!(W > 0 && H > 0) || !cur) return;
      var M = s.getScreenCTM(), inv = M && M.inverse(), mm = function(cx, cy){ var q = s.createSVGPoint(); q.x = cx; q.y = cy; q = q.matrixTransform(inv); return [q.x, q.y]; };
      var k = Math.max(cur[2] / W, cur[3] / H), P = pts(), xs = P.map(function(p){ return p[0]; }), ys = P.map(function(p){ return p[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), m = 900;
      var i = (typeof HB !== "undefined" && HB) ? HB.__edgeSel : null, a = i >= 0 ? P[i] : null, b = i >= 0 ? P[(i + 1) % P.length] : null, t = null;
      if (a && b){ var n = [0, 0]; try { n = edgeOutNormal(i); } catch(e){} t = [(a[0] + b[0]) / 2 + n[0] * 700, (a[1] + b[1]) / 2 + n[1] * 700]; }
      if (follow){ if (!t || !inv) return; var A2 = mm(r.left + 24, r.top + 24), B2 = mm(r.right - 24, r.top + h1 - 24); if (t[0] > A2[0] && t[0] < B2[0] && t[1] > A2[1] && t[1] < B2[1]) return; }
      var fits = (x1 - x0 + 2 * m) / k <= W && (y1 - y0 + 2 * m) / k <= h1, c = (fits || !t) ? [(x0 + x1) / 2, (y0 + y1) / 2] : t;
      z.view([c[0] - W * k / 2, c[1] - h1 * k / 2, W * k, H * k]);
    } catch(e){ warn("寄せる", e); }
  }
  function mark(){
    if (!A) return; while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild);
    var i = (typeof HB !== "undefined" && HB) ? HB.__edgeSel : null; if (!(i >= 0)) return;
    var P = pts(), a = P[i], b = P[(i + 1) % P.length]; if (!a || !b) return;
    var l = document.createElementNS(NS, "line"); l.setAttribute("class", "k3sel");
    l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
    l = box737(l);
    A.ov.appendChild(l);
  }
  /* CAD-701：外形の辺を入れた時、向かいの辺と合わなくなったら（四角の上と下など、その向きの辺が2本だけの時）向かいの辺を同じ長さにそろえる。
     今のアプリ（CAD-317）は合わない時に警告だけ出すが、新しい図面ではその警告が見えず「入れても変わらない」になっていた。
     その向きの辺が3本以上（L字など）の時は、どの辺で合わせるか決められないので、合わないことと合計の差をはっきり出す */
  var edSnap = null;
  function fixClose(){
    try {
      if (!edSnap || !S.edges || typeof solve !== "function") return null;
      var chg = []; S.edges.forEach(function(e, i){ if (edSnap[i] !== e.v + "|" + (e.set ? 1 : 0)) chg.push(i); });
      edSnap = null; if (!chg.length) return null;
      var done = [], msg = null;
      [["R", "L", "横"], ["D", "U", "縦"]].forEach(function(ax){
        var idx = []; S.edges.forEach(function(e, i){ if (e.d === ax[0] || e.d === ax[1]) idx.push(i); });
        var sum = 0; idx.forEach(function(i){ sum += (S.edges[i].d === ax[0] ? 1 : -1) * S.edges[i].v; });
        S.edges.forEach(function(e){ if (e.d === "A") sum += ax[0] === "R" ? (+e.dx || 0) : (+e.dy || 0); });   /* CAD-783：斜めの壁の横・縦の分も入れて合わせる */
        if (Math.abs(sum) <= .5) return;
        var mine = chg.filter(function(i){ return idx.indexOf(i) >= 0; }); if (!mine.length) return;
        if (idx.length === 2){
          var me = mine[mine.length - 1], other = idx[0] === me ? idx[1] : idx[0];
          S.edges[other].v = S.edges[me].v; S.edges[other].set = true; S.edges[other].usr = true; done.push([other, S.edges[me].v]);
        } else msg = ax[2] + "の辺の合計が " + Math.round(Math.abs(sum)).toLocaleString("ja-JP") + "mm 合いません。ほかの" + ax[2] + "の辺の数字も直してください";
      });
      if (done.length){ solve(); save(); if (typeof drawPlan === "function") drawPlan(); return { fixed: done }; }
      return msg ? { msg: msg } : null;
    } catch(e){ warn("向かいの辺", e); return null; }
  }
  function endEdit(quiet){
    clearTimeout(tmClose);
    if (!editing) return; editing = false;
    var fc = fixClose();
    document.body.classList.remove("k3pad");
    if (A) while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild);
    try { var z = zumen(); if (z && z.isOpen()){ if (boxKey() !== key0 || !vb0) z.home(); else z.view(vb0); } } catch(e){}
    vb0 = null;
    if (fc && fc.fixed){ say("向かいの辺も " + fc.fixed.map(function(q){ return Math.round(q[1]).toLocaleString("ja-JP"); }).join("・") + "mm にそろえました（戻すで戻せます）"); return; }
    if (fc && fc.msg){ say(fc.msg); return; }
    if (!quiet) hint(true);
  }
  /* パッドの開け閉めを見張る。前へ／次へは「閉じてすぐ開く」ので、少し待ってから閉じたと決める */
  function watchPad(){
    var p = pad(); if (!p || obsPad) return;
    obsPad = new MutationObserver(function(){
      if (!editing) return;
      if (padOpen()){ clearTimeout(tmClose); setTimeout(function(){ if (editing && padOpen()){ fitAbovePad(true); mark(); } }, 30); }
      else { clearTimeout(tmClose); tmClose = setTimeout(function(){ if (editing && !padOpen()) endEdit(); }, 120); }
    });
    obsPad.observe(p, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* 初めて開いた時の案内（1回だけ） */
  function firstHint(){
    try {
      if (!A || !usable() || busy() || !window.WALK2 || window.WALK2.get("hint681")) return false;
      window.WALK2.set("hint681", 1);
      clearTimeout(tmMsg); A.msg.textContent = "部屋・ドア・間仕切り・照明をタップすると、名前や向きを変えられます。物を足すのは［置く］、窓・ドアは［窓・ドア］、壁を引くのは［壁］"; A.msg.style.display = "block";
      tmMsg = setTimeout(function(){ if (A) A.msg.style.display = "none"; }, 6000);
      return true;
    } catch(e){ return false; }
  }
  /* ===== 4. 案内（寸法の決まっていない辺がある時だけ、1回） ===== */
  function unk(){ try { return typeof unknown === "function" ? unknown() : 0; } catch(e){ return 0; } }
  function hint(after){
    if (!A || !usable() || busy() || editing) return;
    var n = unk();
    if (n > 0 && (!hinted || after)){ hinted = true; say("寸法の決まっていない辺があります。外壁の線をタップして、数字を入れてください"); }
    else if (after && n === 0 && hinted){ hinted = false; say("寸法がそろいました"); }
  }

  /* ===== 5. 見張り ===== */
  function sync(){
    if (!sw()){ detach(); wasOpen = false; return; }
    rebind779();
    var o = zopen();
    if (!o){ if (editing){ try { if (typeof closePad === "function") closePad(); } catch(e){} endEdit(true); } closePart(); wasOpen = false; return; }
    if (partObj && (busyG() || partIdx() < 0)) closePart();   /* CAD-1103：つかむ中は帯を残す */
    else if (partObj && partBar && partBar.dataset.lab !== formLab(partObj) + "|" + pState(partObj)) openPart(partIdx());   /* 形・状態を変えたら帯も変える */
    if (tareObj){ var tj = (S.tare || []).indexOf(tareObj); if (busyG() || tj < 0) closePart(); else if (partBar && partBar.dataset.lab !== "t|" + tareLab(tareObj)) openTare(tj); }
    if (thObj && (busyG() || thIdx() < 0)) closeThing();
    else if (thObj && thBar && thBar.isConnected && !padOpen() && thBar.dataset.sig !== adjSig()) openThing(thKind, thIdx());   /* CAD-700：数字や矢印で動かしたら、帯の数字も変える */
    if (sashObj){
      var sj = (S.sashes || []).indexOf(sashObj);
      if (busyG() || sj < 0) closeSash();
      else if (sashBar && sashBar.dataset.lab !== sashLab(sashObj) + "|" + (sashObj.flip || 0)) openSash(sj);   /* 変えたら帯も変える */
    }
    if (roomCid != null){
      var zs = null; try { zs = zumen().selected(); } catch(e){}
      if (busy() || zs !== "r" + roomCid || !roomObj(roomCid)) closeRoom();
      else if (roomBar && roomBar.dataset.nm !== roomNm(roomObj(roomCid))) openRoom(roomCid);   /* 名前を変えたら、帯の名前も変える */
    }
    watchPad();
    if (attach()){ if (!wasOpen){ wasOpen = true; hinted = false; setTimeout(function(){ if (!firstHint()) hint(false); }, 400); } }
  }
  window.addEventListener("walk2-switch", function(e){ if (!(e && e.detail && e.detail.on)) detach(); setTimeout(sync, 0); });
  setInterval(function(){ if (sw()) sync(); else if (A) detach(); }, 500);

  /* ===== CAD-744：［仕上げ］（2026-11-27 Opus）翔伍の頼み：さわって床・壁の仕上げを変える。1面だけでなく一部分も（テレビ裏だけタイル、キッチンの足元だけCF、置き床の所だけ など）
     ・壁：この面ぜんぶ＝アクセントクロス（柄）／一部分＝板張り・タイル・エコカラット・漆喰・腰壁（幅・高さ・下端を選ぶ／数字でも）。記録は今の壁の物（S.fx の面の物）と同じ＝見積・立体もそのまま
     ・床：部屋ぜんぶ（今の［床］と同じ）／一部分＝指で四角に囲む（立体は触った所を真ん中に大きさを選ぶ）。記録は今の床の範囲（S.tatami、HB.__pushFloor）と同じ
     ・天井の一部分は記録の仕組みがまだ無いので、あとで */
  var FINW744 = ["accent", "board", "tile", "eco", "shikkui", "waist", "kpanel"];
  var FLK744 = [["flComp", "フローリング"], ["flCF", "クッションフロア"], ["floorFin", "フロアタイル"], ["flOki", "置き床"], ["tatami", "畳"], ["flDoma", "土間"], ["flMuku", "無垢板15ミリ"], ["flMuku30", "無垢板30ミリ"], ["flHerring", "ヘリンボーン"], ["flCarpet", "タイルカーペット"], ["flAge", "小上がり"]];   /* 翔伍：床は全部の種類が一部分になり得る（綾羅木の畳など） */
  var PRE744 = { board: { w: [910, 1820, 2730], h: [600, 900, 1200, 2000] }, tile: { w: [600, 910, 1200, 1820], h: [600, 900, 1200, 2000] }, eco: { w: [455, 910, 1820, 2730], h: [900, 1200, 2000, 2400] }, shikkui: { w: [910, 1820, 2730], h: [900, 1200, 2100] }, waist: { w: [910, 1820, 2730], h: [600, 900, 1200] } };
  var DEF744 = { board: [1820, 900, 0], tile: [1200, 900, 900], eco: [1820, 1200, 900], shikkui: [1820, 2100, 0], waist: [1820, 900, 0] };
  function finItems744(){ var g = []; try { g = (window.KAKU2 && KAKU2.puts) ? KAKU2.puts() : []; } catch(e){} var hit = null; g.forEach(function(x){ x[1].forEach(function(it){ if (it[0] === "fx" && FINW744.indexOf(it[1]) >= 0){ hit = hit || []; hit.push(it); } }); }); return hit || []; }
  function esc744(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var BT744 = "min-height:48px;padding:6px 12px;font-size:15px;text-align:left;white-space:normal";
  window.SHEET931 = function(title, B, back){   /* CAD-931：絵つきの選ぶ画面（3つずつ並べる）。戻るで前の画面へ */
    var R = [], i; for (i = 0; i < B.length; i += 3) R.push({ id: i / 3, title: i ? "" : "選んでください（" + B.length + "件）", btns: B.slice(i, i + 3) });
    if (back) R.push({ id: "bk", title: "", btns: [{ t: "◀ 戻る", fn: back }] });
    sheet744(title, "カタログの実際の商品です。色見本は目安です", R, null);
  };
  function sheet744(title, hint, rows, foot){
    var h = "<h3 style='margin-bottom:4px'>" + esc744(title) + "</h3>" + (hint ? "<p class='hint' style='margin:0 0 8px'>" + hint + "</p>" : "");
    h += rows.map(function(r){ return r.title != null ? "<div style='margin:10px 0 4px;font-size:13px;font-weight:800;color:var(--sub,#5B6673)'>" + esc744(r.title) + "</div><div style='display:flex;flex-wrap:wrap;gap:6px'>" + r.btns.map(function(b, i){ return "<button type='button' class='btn sub' data-f744='" + r.id + ":" + i + "' style='" + BT744 + ";width:auto;flex:0 1 auto" + (b.on ? ";background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : "") + (b.img ? ";display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 4px 7px;text-align:center;flex:1 1 0;min-width:0;font-size:13.5px" : "") + "'>" + (b.img ? "<img src='" + b.img + "' alt='' style='width:100%;max-width:84px;aspect-ratio:1/1;height:auto;border-radius:9px;border:1px solid rgba(0,0,0,.14);display:block;object-fit:cover'>" : "") + esc744(b.t) + (b.sub ? "<br><span style='font-size:12px;font-weight:600;color:var(--sub,#5B6673)'>" + esc744(b.sub) + "</span>" : "") + "</button>"; }).join("") + "</div>" : ""; }).join("");
    h += "<div style='display:flex;gap:6px;margin-top:12px'>" + (foot ? "<button type='button' class='btn' id='f744ok' style='flex:1;min-height:46px'>" + esc744(foot.t) + "</button>" : "<span style='flex:1'></span>") + "<button type='button' class='btn sub' id='f744x' style='flex:0 0 auto;width:auto;min-height:46px'>やめる</button></div>";
    $("mbox").innerHTML = h; $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-f744]").forEach(function(b){ b.onclick = function(){ var q = b.dataset.f744.split(":"), r = rows.filter(function(x){ return String(x.id) === q[0]; })[0]; var bb = r && r.btns[+q[1]]; if (bb && bb.fn) bb.fn(); }; });
    $("f744x").onclick = function(){ $("modal").hidden = true; };
    if (foot) $("f744ok").onclick = foot.fn;
  }
  function redraw744(){ try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){} }
  /* 壁：p は平面図の点（壁から40mm、置く面の側） */
  var wall3d755 = false;
  function finWall(p, back, opt){ wall3d755 = !!(opt && opt.from3d);
    if (window.WP841 && !(opt && opt.old744)){ WP841.open(p, opt); return; }   /* CAD-841：打ち合わせの順で選ぶ画面 */
    closeAllBars();
    var IT = finItems744();
    var acc = IT.filter(function(it){ return it[1] === "accent"; })[0], parts = IT.filter(function(it){ return it[1] !== "accent"; });
    var rows = [{ id: 0, title: "どこに貼る", btns: [] }];
    if (acc) rows[0].btns.push({ t: "この面ぜんぶ", sub: "アクセントクロス（色・柄を選ぶ）", fn: function(){ accSheet744(acc, p, back); } });
    if (parts.length) rows[0].btns.push({ t: "一部分だけ", sub: "板張り・タイル・エコカラット・漆喰・腰壁（大きさを選ぶ）", fn: function(){ partKind744(parts, p, back); } });
    sheet744("壁の仕上げ", "", rows, null);
  }
  function accSheet744(it, p, back){
    var A0 = (typeof ACC !== "undefined" && ACC) || { gray: ["グレー系"] };
    /* CAD-829：翔伍「一回貼った所やりなおせれない」「玄関の一面かと思ったら部屋またいで全面」
       → 触った側の部屋の面だけに貼る。もう貼ってある面は選び直すと貼り直し、［外す］で元の壁に戻す */
    var K2 = window.KAKU2, go = function(pat, nm){ $("modal").hidden = true;
      var r = (K2 && K2.acc829) ? K2.acc829(p, pat) : { ok: false };
      if (r.ok){ redraw744(); say(r.how === "new" ? "この面をアクセントクロス（" + nm + "）にしました（この部屋の面だけ。戻すで戻せます）" : r.how === "redo" ? "この面を「" + nm + "」に貼り直しました（この部屋の面だけ。戻すで戻せます）" : r.how === "off" ? "アクセントクロスを外して、元の壁に戻しました" : "この面はアクセントクロスではありません"); }
      else say("ここには貼れません：" + (window.WHY724 ? WHY724(r.why) : "壁の近くを触ってください"));
      if (back) back(r); };
    var useCat931 = function(it){
        if (!it) return;   /* 「選ばない」は何もしない */
        var r = (K2 && K2.acc829) ? K2.acc829(p, "cat") : { ok: false };
        if (r.ok && r.fi >= 0 && S.fx[r.fi]){ S.fx[r.fi].pat = "cat"; S.fx[r.fi].cat = { g: it.g, maker: it.maker, name: it.name, hb: it.hb || "", price: it.price || 0, unit: it.unit || "", hex: it.hex, tx: it.tx || "cloth", size: it.size || "", colName: it.colName || "" }; try { save(); } catch(e){} redraw744();
          say("この面を「" + it.maker + " " + it.name + (it.colName ? "・" + it.colName : "") + "」にしました（この部屋の面だけ。見積は 定価×掛率＋張り手間）");
          if (wall3d755 && window.REN839) REN839.start({ mode: "face", cat: it, label: catNm839(it) }); }   /* CAD-839：続けて、ほかの面にも同じ物を貼れる */
        else say("ここには貼れません：" + (window.WHY724 ? WHY724(r.why) : "壁の近くを触ってください"));
        if (back) back(r);
      };
    var cat832 = function(){   /* CAD-832：カタログの実際の商品（エコカラット・タイル・クロス・羽目板・腰壁）から選ぶ。色はその商品の色 */
      if (!window.WCAT828 || !WCAT828.pick){ say("カタログが使えません"); return; }
      var rr = null; try { rr = roomAt(p[0], p[1]); } catch(e){}
      WCAT828.pick(rr || { label: "" }, "a", null, null, useCat931);
    };
    /* CAD-931：翔伍「木目調とか選んだら、実際にある木目が出てきて、選んだらアプリに反映」。
       おおまかな種類（木目調・タイル調・柄物・色の系統）は探しやすくするための入口で、中身はカタログの実際の商品だけ。商品が無い種類は出さない */
    if (window.WCAT828 && WCAT828.rows && window.ACCG931){
      say("カタログを読んでいます…");
      ACCG931.load().then(function(A){
        var C = ACCG931.cats(A);
        if (!C.length){ cat832(); return; }
        sheet744("この面ぜんぶ（アクセント）", "触った側の部屋の面だけに貼ります。種類を選ぶと、カタログの実際の商品が出ます", [{ id: 0, title: "種類から探す", btns: C.map(function(c){ return { t: c.name, sub: c.items.length + "件", img: ACCG931.img(c.items[0]), fn: function(){ ACCG931.list(c, useCat931, function(){ accSheet744(it, p, back); }); } }; }) },
          { id: 2, title: "名前・メーカーから", btns: [{ t: "カタログから選ぶ", sub: "メーカー → 商品の順", fn: cat832 }] },
          { id: 1, title: "やめる時", btns: [{ t: "外す（元の壁に戻す）", fn: function(){ go(null, ""); } }] }], null);
      }).catch(function(){ cat832(); });
      return;
    }
    sheet744("この面ぜんぶ（アクセントクロス）", "触った側の部屋の面だけに貼ります。もう貼ってある面は、選び直すと貼り直します", [{ id: 2, title: "実際の商品から", btns: [{ t: "カタログから選ぶ", sub: "エコカラット・タイル・クロス・羽目板・腰壁（その商品の色になります）", fn: cat832 }] }, { id: 0, title: "色・柄（おおまかに）", btns: Object.keys(A0).map(function(k){ var im = null; try { im = window.RITTAI && RITTAI.swatch ? RITTAI.swatch((window.ACCMK929 || {})[k]) : null; } catch(e){} return { t: A0[k][0], img: im, fn: function(){ go(k, A0[k][0]); } }; }) },   /* CAD-839：どんな色・柄になるか、立体と同じ絵の見本を付ける */
      { id: 1, title: "やめる時", btns: [{ t: "外す（元の壁に戻す）", fn: function(){ go(null, ""); } }] }], null);
  }
  function partKind744(parts, p, back){
    sheet744("一部分だけ貼る", "", [{ id: 0, title: "何を貼る", btns: parts.map(function(it){ var im = null; try { var mk = { board: "wood", waist: "wood", tile: "tileW839", eco: "ecoR839", shikkui: "shikkui" }[it[1]]; im = mk && window.RITTAI && RITTAI.swatch ? RITTAI.swatch(mk) : null; } catch(e){} return { t: it[2], img: im, sub: CATG839[it[1]] ? "カタログから" : "", fn: function(){
      /* CAD-839：翔伍「最初からカタログで選ばそう」→ エコカラット・タイル・羽目板・腰壁は、まずカタログの商品（色）を選んでから貼る */
      var g = CATG839[it[1]];
      if (g && window.WCAT828 && WCAT828.pick){ var rr = null; try { rr = roomAt(p[0], p[1]); } catch(e){}
        WCAT828.pick(rr || { label: "" }, "p", { g: g }, null, function(c){ if (!c) return; cur839 = c; placePart839(it, p, back); }); return; }
      cur839 = null; placePart839(it, p, back); } }; }) }], null);
  }
  /* CAD-839：一部分に貼る（立体は引っ張って大きさを決める・平面図は大きさを選ぶ）。カタログの商品を選んでいたら、その商品の色・柄と見積（定価×掛率＋張り手間）にする */
  var CATG839 = { eco: "エコカラット", tile: "内装タイル", board: "羽目板", waist: "腰壁パネル" }, cur839 = null;
  function catOf839(c){ return c ? { g: c.g, maker: c.maker, name: c.name, hb: c.hb || "", price: c.price || 0, unit: c.unit || "", hex: c.hex, tx: c.tx || "cloth", size: c.size || "", colName: c.colName || "" } : null; }
  function catNm839(c){ return c ? c.maker + " " + c.name + (c.colName ? "・" + c.colName : "") : ""; }
  function placePart839(it, p, back){
    if (wall3d755 && window.RITTAI && typeof RITTAI.rect === "function"){   /* CAD-755：立体は「引っ張って決める」道具で */
      $("modal").hidden = true; var cat = cur839;
      RITTAI.rect({ kind: "wall", x: p[0], y: p[1], name: cat ? cat.name : it[2], fk: it[1] }, function(r){ if (!r) return; var n0 = (S.fx || []).length, q = putItem(it, p);
        if (q && q.ok && S.fx.length > n0){ var f = S.fx[S.fx.length - 1]; f.u = Math.round(r.u0); f.len = Math.round(r.w); f.z = Math.round(r.z0); f.hgt = Math.round(r.h); if (cat) f.cat = catOf839(cat); redraw744();
          say((cat ? "「" + catNm839(cat) + "」" : it[2]) + "を貼りました　幅" + Math.round(r.w).toLocaleString("ja-JP") + "×高さ" + Math.round(r.h).toLocaleString("ja-JP") + "（戻すで戻せます）");
          if (window.REN839) REN839.start({ mode: "part", it: it, cat: cat, label: cat ? catNm839(cat) : it[2] }); } });   /* 続けて、ほかの壁にも同じ物を貼れる */
      return;
    }
    partSize744(it, p, back, null);
  }
  /* ===== CAD-841：壁の仕上げを、打ち合わせの順で選ぶ（翔伍 11/30「一部分と全面がまざってる」「お客さんと打ち合わせながら決めていく順番」「見比べれる方がいい」「隠すボタン」）
     何にする → どこまで → 商品と色（押すとその場で壁が変わり、見積の増え方も出る）→ これにする（続けて、ほかの壁にも貼れる）。［隠す］で立体を全部見る。
     面ぜんぶ＝アクセントの面（今までと同じ記録）、腰まで・テレビの後ろ・指で四角＝壁の一部分の物（今までと同じ記録）。見ている間は仮に貼り、やめたら元に戻す（戻すの記録も残さない） */
  var WK841 = [
    { k: "cloth", t: "クロス", g: "クロス", sw: "accent", rng: ["face"] },
    { k: "eco", t: "エコカラット", g: "エコカラット", fx: "eco", sw: "ecoR839", rng: ["tv", "face", "waist", "rect"] },
    { k: "tile", t: "タイル", g: "内装タイル", fx: "tile", sw: "tileW839", rng: ["tv", "face", "waist", "rect"] },
    { k: "board", t: "板張り", g: "羽目板", fx: "board", sw: "wood", rng: ["face", "waist", "tv", "rect"] },
    { k: "waist", t: "腰壁", g: "腰壁パネル", fx: "waist", sw: "wood", rng: ["waist", "rect"] },
    { k: "kpanel", t: "キッチンパネル", fx: "kpanel", sw: "kpanel1131", rng: ["kitchen", "rect"] },   /* CAD-1132：カタログが届くまでは色だけ（g を付ければカタログの商品が出る） */
    { k: "plaster", t: "塗り壁", fx: "shikkui", sw: "shikkui", rng: ["face", "waist", "rect"] }
  ];
  var RNG841 = { kitchen: ["キッチンの後ろ", "カウンターの上（床から850）〜吊戸棚の下（無ければ天井）まで、キッチンの幅。あとで指で直せます"], face: ["この面ぜんぶ", "窓・ドアはよけて貼ります"], waist: ["腰の高さまで", "床から900"], tv: ["テレビの後ろ", "幅1,820×高さ1,200（床から900〜2,100）"], rect: ["指で四角を引く", "立体で、引っ張って大きさを決める"] };
  var PL841 = [
    { name: "珪藻土", k841: "diato", wk: "wallDiato", cols: [["ベージュ", "#e6d9c2"], ["ホワイト", "#efe9dc"], ["ライトグレー", "#dcd9d2"]] },
    { name: "聚楽", k841: "juraku", wk: "wallJuraku", cols: [["黄土", "#d6c3a0"], ["白茶", "#e2d5bb"], ["うぐいす", "#c9c49a"]] },
    { name: "漆喰", k841: "shikkui", wk: "wallShikkui", cols: [["白", "#f2f0ea"], ["生成り", "#ece5d6"]] }
  ];
  var ROUGH841 = [["gray", "グレー系"], ["dark", "ダーク系"], ["tile", "タイル調"], ["pattern", "柄物"], ["wood", "木目調"]];
  var KP1131 = [["ホワイト", "#f4f3ef", "cloth"], ["ベージュ", "#e8dfcf", "cloth"], ["グレー", "#bfc2c4", "cloth"], ["石目", "#ddd8cf", "wtStone"], ["木目", "#c9a77a", "wtWood"]];   /* CAD-1132：キッチンパネルの色（商品はカタログが届いたら） */
  var W841 = null, EL841 = null;
  function e841(t){ return esc744(t); }
  function sw841(mk){ try { return window.RITTAI && RITTAI.swatch ? RITTAI.swatch(mk, 120) : null; } catch(e){ return null; } }
  function swTx841(tx, hx){ try { return window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(tx, hx, 120) : null; } catch(e){ return null; } }
  function kindOf841(k){ return WK841.filter(function(x){ return x.k === k; })[0]; }
  function cat841(c){ var o = catOf839(c); if (c.wk) o.wk = c.wk; if (c.k841) o.k841 = c.k841; return o; }
  function total841(){ try { return (calc().rows || []).reduce(function(a, r){ return a + (+r.cost || 0); }, 0); } catch(e){ return 0; } }
  function snap841(){ return JSON.stringify({ fx: S.fx || [], wc: S.wcat827 || [] }); }
  function restore841(){ if (!W841) return; var o = JSON.parse(W841.snap); S.fx = o.fx; S.wcat827 = o.wc; }
  function quiet841(fn){ var pu0 = window.pushUndo; window.pushUndo = function(){}; try { return fn(); } finally { window.pushUndo = pu0; } }
  function faceSpan841(f, p){   /* 貼った物の壁と、触った部屋の面の始まり・終わり（壁の芯の上の位置） */
    try { var md = MADO.read(), th = (md.things || []).filter(function(t){ return t.list === "fx" && t.id === f.nid; })[0], ww = th && (md.walls || []).filter(function(w){ return w.id === th.wall; })[0]; if (!ww) return null;
      var c = (p[0] - ww.a[0]) * ww.ux + (p[1] - ww.a[1]) * ww.uy, fc = (md.faces || []).filter(function(q){ return q.wall === th.wall && q.side === th.side && q.s0 - 1 <= c && c <= q.s1 + 1; })[0];
      var s0 = fc ? fc.s0 : 0, s1 = fc ? fc.s1 : ww.len, tr = 60; return { c: c, s0: s0 + tr, s1: s1 - tr, len: ww.len, ww: ww }; } catch(e){ return null; }
  }
  function apply841(c, p){   /* c＝{ kind, rng, cat|pat, rect } をこの面に貼る。うまくいったら true */
    var K2 = window.KAKU2;
    if (c.rng === "face"){
      var r = (K2 && K2.acc829) ? K2.acc829(p, c.pat || "cat") : { ok: false };
      if (!(r.ok && r.fi >= 0 && S.fx[r.fi])){ W841 && (W841.why = r.why); return false; }
      var f = S.fx[r.fi]; if (c.pat){ f.pat = c.pat; delete f.cat; } else { f.pat = "cat"; f.cat = cat841(c.cat); }
      return true;
    }
    var kd = kindOf841(c.kind), it = finItems744().filter(function(x){ return x[1] === kd.fx; })[0]; if (!it) return false;
    var n0 = (S.fx || []).length, q = putItem(it, p); if (!(q && q.ok && S.fx.length > n0)){ W841 && (W841.why = q && q.why); return false; }
    var f2 = S.fx[S.fx.length - 1], sp = faceSpan841(f2, p);
    if (c.rng === "rect" && c.rect){ f2.u = Math.round(c.rect.u0); f2.len = Math.round(c.rect.w); f2.z = Math.round(c.rect.z0); f2.hgt = Math.round(c.rect.h); }
    else if (sp){
      if (c.rng === "waist"){ f2.u = Math.round(sp.s0); f2.len = Math.round(sp.s1 - sp.s0); f2.z = 0; f2.hgt = 900; }
      else if (c.rng === "kitchen"){ var ch31 = +(S.ch || 2400), u31 = sp.s0, v31 = sp.s1, top31 = ch31;
        /* CAD-1136：壁付けキッチンがこの壁の前にあれば、キッチンの幅で、上は吊戸棚の下（立体の吊戸と同じ 床から min(1500, 天井−900)）まで */
        try { var w31 = sp.ww, kt = (S.tenken || []).filter(function(o){ return o && o.k === "kitchen" && o.state !== "remove"; }).map(function(o){ var dx = o.x - w31.a[0], dy = o.y - w31.a[1]; return { o: o, u: dx * w31.ux + dy * w31.uy, d: Math.abs(-dx * w31.uy + dy * w31.ux) }; }).filter(function(q){ return q.d < (Math.max(+q.o.d || 650, 650) / 2 + 500) && q.u > sp.s0 - 300 && q.u < sp.s1 + 300; }).sort(function(a, b){ return a.d - b.d; })[0];
          if (kt){ var kw = Math.max(+kt.o.w || 0, 900); u31 = Math.max(sp.s0, kt.u - kw / 2); v31 = Math.min(sp.s1, kt.u + kw / 2); if (!(kt.o.kf === "island" || kt.o.kf === "peni")) top31 = Math.min(1500, ch31 - 900); } } catch(e){}
        f2.u = Math.round(u31); f2.len = Math.round(v31 - u31); f2.z = 850; f2.hgt = Math.max(300, Math.round(top31 - 850)); }   /* CAD-1132 */
      else { var L = Math.min(1820, sp.s1 - sp.s0), u = Math.max(sp.s0, Math.min(sp.s1 - L, sp.c - L / 2)); f2.u = Math.round(u); f2.len = Math.round(L); f2.z = 900; f2.hgt = 1200; }
    }
    if (c.cat) f2.cat = cat841(c.cat);
    return true;
  }
  function label841(c){ var kd = kindOf841(c.kind); return (c.cat ? (c.cat.maker ? c.cat.maker + " " : "") + c.cat.name + (c.cat.colName ? "・" + c.cat.colName : "") : (ROUGH841.filter(function(x){ return x[0] === c.pat; })[0] || [0, kd.t])[1] + "（クロス）") + (c.rng !== "face" ? "　" + RNG841[c.rng][0] : ""); }
  function try841(c){
    if (!W841) return;
    restore841(); var ok = quiet841(function(){ return apply841(c, W841.p); });
    redraw744(); W841.cand = ok ? c : null;
    if (ok){ W841.diff = total841() - W841.base; var key = JSON.stringify(c); W841.recent = [{ c: c, key: key }].concat(W841.recent.filter(function(x){ return x.key !== key; })).slice(0, 4); }
    else say("ここには貼れません：" + (window.WHY724 ? WHY724(W841.why) : "壁の近くを触ってください"));
    draw841();
  }
  function close841(keep){ if (!W841) return; if (!keep){ restore841(); redraw744(); } try { if (W841.from3d && W841.pitch0 != null) RITTAI.cam({ pitch: W841.pitch0 }); } catch(e){} W841 = null; if (EL841){ EL841.remove(); EL841 = null; } }
  function commit841(){
    if (!W841) return; var c = W841.cand, p = W841.p, from3d = W841.from3d;
    if (!c){ close841(); return; }
    restore841(); try { pushUndo(); } catch(e){} quiet841(function(){ return apply841(c, p); }); redraw744();
    close841(true); say("「" + label841(c) + "」にしました（戻すで戻せます）");
    if (from3d && window.REN839) REN839.start({ mode: "wp841", c: c, label: label841(c) });
  }
  /* 続けて貼る（立体）：次に触った壁へ、同じ物・同じ範囲で */
  function again841(p, c){
    if (c.rng === "rect" && window.RITTAI && RITTAI.rect){ var kd = kindOf841(c.kind);
      RITTAI.rect({ kind: "wall", x: p[0], y: p[1], name: c.cat ? c.cat.name : kd.t, fk: kd.fx }, function(r){ if (!r) return; var c2 = Object.assign({}, c, { rect: { u0: r.u0, w: r.w, z0: r.z0, h: r.h } }); try { pushUndo(); } catch(e){} quiet841(function(){ return apply841(c2, p); }); redraw744(); say("ここにも「" + label841(c) + "」を貼りました"); });
      return { ok: true };
    }
    try { pushUndo(); } catch(e){} var ok = quiet841(function(){ return apply841(c, p); }); redraw744();
    return { ok: ok, why: W841 ? W841.why : null };
  }
  function open841(p, opt){
    close841(); closeAllBars(); $("modal").hidden = true;
    W841 = { p: p, from3d: !!(opt && opt.from3d), step: "kind", kind: null, rng: null, rect: null, cand: null, diff: 0, recent: [], mk: "", items: null, hid: false, snap: snap841(), base: total841() };
    EL841 = document.createElement("div"); EL841.id = "wp841"; document.body.appendChild(EL841);
    if (W841.from3d){ try { var c0 = RITTAI.cam({}); if (c0){ W841.pitch0 = c0.pitch; if (c0.pitch > -12) RITTAI.cam({ pitch: -12 }); } } catch(e){} }   /* 下半分は選ぶ画面なので、少し見下ろして壁を上の方に見せる */
    EL841.addEventListener("click", click841);
    draw841();
  }
  function head841(t, back){ return '<div class="hd841">' + (back ? '<button type="button" class="bk841" data-a="back" aria-label="戻る">◀</button>' : "") + '<b>' + e841(t) + '</b><button type="button" class="hi841" data-a="hide">隠す ▼</button></div>'; }
  function foot841(){
    var c = W841.cand, h = '<div class="ft841">';
    if (W841.recent.length > 1) h += '<div class="rc841"><span>さっき</span>' + W841.recent.filter(function(x){ return !c || x.key !== JSON.stringify(c); }).slice(0, 3).map(function(x, i){ return '<button type="button" data-a="re" data-i="' + W841.recent.indexOf(x) + '">' + e841(label841(x.c).split("　")[0]) + "</button>"; }).join("") + "</div>";
    h += '<div class="cu841">' + (c ? "いま：<b>" + e841(label841(c)) + "</b><span class=\"pr841\">　見積 " + (W841.diff >= 0 ? "＋" : "−") + (Math.abs(W841.diff) >= 10000 ? (Math.round(Math.abs(W841.diff) / 1000) / 10).toLocaleString("ja-JP") + "万円" : Math.round(Math.abs(W841.diff)).toLocaleString("ja-JP") + "円") + "</span>" : "押すと、その場で壁が変わります") + "</div>";
    return h + '<div class="bt841"><button type="button" class="ok841" data-a="ok"' + (c ? "" : " disabled") + '>これにする</button><button type="button" class="x841" data-a="x">やめる</button></div></div>';
  }
  function tile841(attr, img, t, sub, on){ return '<button type="button" class="tl841' + (on ? " on" : "") + '" ' + attr + ">" + (img ? '<img src="' + img + '" alt="">' : '<span class="ni841"></span>') + "<b>" + e841(t) + "</b>" + (sub ? "<small>" + e841(sub) + "</small>" : "") + "</button>"; }
  function draw841(){
    if (!W841 || !EL841) return; var h = "", st = W841.step, kd = W841.kind ? kindOf841(W841.kind) : null;
    EL841.classList.toggle("min", !!W841.hid);
    if (W841.hid){ EL841.innerHTML = '<div class="mn841"><span>' + (W841.cand ? e841(label841(W841.cand)) : "壁の仕上げ") + '</span><button type="button" data-a="show">出す ▲</button></div>'; return; }
    if (st === "kind"){
      h += head841("この壁を何にする？", false) + '<div class="bd841"><div class="g841">' + WK841.map(function(x){ return tile841('data-a="kind" data-k="' + x.k + '"', sw841(x.sw), x.t, x.k === "cloth" ? "面ぜんぶ" : x.k === "plaster" ? "珪藻土・聚楽・漆喰" : x.k === "kpanel" ? "色を選ぶ（商品はあとで）" : "カタログから", false); }).join("") + '</div><button type="button" class="ln841" data-a="off">この面の貼った物を外す（元の壁に戻す）</button></div>';
    } else if (st === "rng"){
      h += head841(kd.t + "：どこまで貼る？", true) + '<div class="bd841">' + kd.rng.filter(function(r){ return r !== "rect" || W841.from3d; }).map(function(r, i){ return '<button type="button" class="rg841' + (i === 0 ? " def" : "") + '" data-a="rng" data-r="' + r + '"><b>' + RNG841[r][0] + "</b><small>" + RNG841[r][1] + "</small></button>"; }).join("") + "</div>";
    } else {
      h += head841(kd.t + (W841.rng !== "face" ? "（" + RNG841[W841.rng][0] + "）" : "") + "：商品と色", true) + '<div class="bd841">';
      var cur = W841.cand, isOn = function(c){ return !!cur && JSON.stringify(cur) === JSON.stringify(c); };
      if (kd.k === "cloth"){ h += '<div class="sb841">色・柄だけ決める（商品はあとで）</div><div class="g841 s5">' + ROUGH841.map(function(r){ var c = { kind: "cloth", rng: "face", pat: r[0] }; return tile841('data-a="pat" data-p="' + r[0] + '"', sw841({ dark: "accD", gray: "accent", tile: "accT", pattern: "accP", wood: "accW" }[r[0]]), r[1], "", isOn(c)); }).join("") + "</div>"; }
      if (kd.k === "kpanel"){ h += '<div class="sb841">色・柄だけ決める（商品はカタログが届いたら選べます）</div><div class="g841 s5">' + KP1131.map(function(r, i){ var on = !!(W841.cand && W841.cand.cat && W841.cand.cat.colName === r[0]); return tile841('data-a="kp" data-i="' + i + '"', swTx841(r[2], r[1]), r[0], "", on); }).join("") + "</div>"; }
      if (kd.k === "plaster"){
        h += '<div class="g841">' + PL841.map(function(pl, i){ var c0 = W841.cand && W841.cand.cat && W841.cand.cat.k841 === pl.k841;
          var hx0 = c0 ? W841.cand.cat.hex : pl.cols[0][1];
          return '<div class="tl841' + (c0 ? " on" : "") + '"><button type="button" class="im841" data-a="pl" data-i="' + i + '" data-j="' + (c0 ? Math.max(0, pl.cols.map(function(q){ return q[1]; }).indexOf(hx0)) : 0) + '"><img src="' + (swTx841("wtPlaster", hx0) || "") + '" alt=""><b>' + pl.name + "</b><small>" + fmt(workP(pl.wk).p) + "円/㎡（材工）</small></button><div class=\"dt841\">" + pl.cols.map(function(cc, j){ return '<button type="button" data-a="pl" data-i="' + i + '" data-j="' + j + '" style="background:' + cc[1] + '" title="' + cc[0] + '"></button>'; }).join("") + "</div></div>"; }).join("") + "</div>";
        if (W841.rng === "face") h += '<div class="tk841"><span>聚楽・珪藻土の面には付け柱を立てます（' + (S.tsukeP841 === 1820 ? "1,820" : "910") + 'ごと）</span><button type="button" data-a="tsuke">' + (S.tsuke841 === false ? "立てない" : "立てる") + "</button></div>";
      }
      if (kd.g){
        if (!W841.items){ h += '<p class="hint">カタログを読んでいます…</p>'; if (!W841.loading){ W841.loading = true; WCAT828.rows(kd.g).then(function(R){ if (!W841) return; W841.items = R.filter(function(t){ return t.price || t.hex; }); W841.loading = false; draw841(); }).catch(function(){ if (W841){ W841.items = []; W841.loading = false; draw841(); } }); } }
        else if (!W841.items.length) h += '<p class="hint">カタログが読めませんでした（電波を確かめてください）</p>';
        else {
          var M = []; W841.items.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
          if (M.length > 1) h += '<div class="mk841"><button type="button" data-a="mk" data-m=""' + (W841.mk ? "" : ' class="on"') + ">すべて</button>" + M.map(function(m){ return '<button type="button" data-a="mk" data-m="' + e841(m) + '"' + (W841.mk === m ? ' class="on"' : "") + ">" + e841(m) + "</button>"; }).join("") + "</div>";
          if (kd.k === "cloth") h += '<div class="sb841">カタログの商品</div>';
          h += '<div class="g841">' + W841.items.filter(function(t){ return !W841.mk || t.maker === W841.mk; }).slice(0, 60).map(function(t){ var i = W841.items.indexOf(t), vs = kd.k === "cloth" ? WCAT828.PAL.map(function(p){ return { name: p[0], hex: p[1] }; }) : (WCAT828.vars ? WCAT828.vars(t) : []), on = !!(W841.cand && W841.cand.cat && W841.cand.cat.name === t.name && W841.cand.cat.maker === t.maker);
            var hx = on ? W841.cand.cat.hex : (vs[0] ? vs[0].hex : t.hex) || "#dddddd";
            return '<div class="tl841' + (on ? " on" : "") + '"><button type="button" class="im841" data-a="it" data-i="' + i + '"><img src="' + (swTx841(t.tx || "cloth", hx) || "") + '" alt=""><b>' + e841(t.name) + "</b><small>" + (t.price ? "定価 " + fmt(t.price) + "円/㎡" : "") + "</small></button>" + (vs.length > 1 ? '<div class="dt841">' + vs.slice(0, 11).map(function(v, j){ return '<button type="button" data-a="v" data-i="' + i + '" data-j="' + j + '" style="background:' + v.hex + '" title="' + e841(v.name) + '"' + (on && W841.cand.cat.hex === v.hex ? ' class="on"' : "") + "></button>"; }).join("") + "</div>" : "") + "</div>"; }).join("") + "</div>";
        }
      }
      h += "</div>";
    }
    EL841.innerHTML = h + (st === "item" ? foot841() : '<div class="ft841"><div class="bt841"><button type="button" class="x841" data-a="x">やめる</button></div></div>');
  }
  function click841(e){
    var b = e.target.closest("button"); if (!b || !W841) return; var a = b.dataset.a, kd = W841.kind ? kindOf841(W841.kind) : null;
    if (a === "hide"){ W841.hid = true; try { if (W841.from3d && W841.pitch0 != null) RITTAI.cam({ pitch: W841.pitch0 }); } catch(x){} draw841(); return; }
    if (a === "show"){ W841.hid = false; try { if (W841.from3d && W841.pitch0 != null && W841.pitch0 > -12) RITTAI.cam({ pitch: -12 }); } catch(x){} draw841(); return; }
    if (a === "x"){ close841(); return; }
    if (a === "ok"){ commit841(); return; }
    if (a === "off"){ restore841(); var r = window.KAKU2 && KAKU2.acc829 ? KAKU2.acc829(W841.p, null) : { ok: false }; redraw744(); W841.snap = snap841(); W841.base = total841(); say(r.how === "off" ? "この面を元の壁に戻しました（戻すで戻せます）" : "この面には、面ぜんぶの仕上げは貼っていません（一部分の物は、その物を触って消せます）"); if (r.how === "off") close841(true); return; }
    if (a === "back"){ if (W841.step === "item"){ restore841(); redraw744(); W841.cand = null; W841.step = (kd.rng.length > 1) ? "rng" : "kind"; } else W841.step = "kind"; W841.items = null; W841.mk = ""; draw841(); return; }
    if (a === "kind"){ var k = kindOf841(b.dataset.k); W841.kind = k.k; W841.items = null; W841.mk = ""; if (k.rng.length > 1){ W841.step = "rng"; } else { W841.rng = k.rng[0]; W841.step = "item"; } draw841(); return; }
    if (a === "rng"){ var r2 = b.dataset.r; W841.rng = r2;
      if (r2 === "rect" && window.RITTAI && RITTAI.rect){ EL841.style.display = "none";
        RITTAI.rect({ kind: "wall", x: W841.p[0], y: W841.p[1], name: kd.t, fk: kd.fx }, function(rr){ if (!W841 || !EL841) return; EL841.style.display = ""; if (!rr){ draw841(); return; } W841.rect = { u0: rr.u0, w: rr.w, z0: rr.z0, h: rr.h }; W841.step = "item"; draw841(); });
        return; }
      W841.step = "item"; draw841(); return; }
    if (a === "mk"){ W841.mk = b.dataset.m || ""; draw841(); return; }
    var base = { kind: W841.kind, rng: W841.rng }; if (W841.rng === "rect" && W841.rect) base.rect = W841.rect;
    if (a === "pat"){ try841(Object.assign(base, { pat: b.dataset.p })); return; }
    if (a === "kp"){ var kp = KP1131[+b.dataset.i]; try841(Object.assign(base, { cat: { g: "キッチンパネル", maker: "", name: "キッチンパネル", colName: kp[0], hex: kp[1], tx: kp[2], price: 0 } })); return; }   /* CAD-1132 */
    if (a === "pl"){ var pl = PL841[+b.dataset.i], cc = pl.cols[+b.dataset.j]; try841(Object.assign(base, { cat: { g: "塗り壁", maker: "", name: pl.name, colName: cc[0], hex: cc[1], tx: "wtPlaster", price: 0, wk: pl.wk, k841: pl.k841 } })); return; }
    if (a === "tsuke"){ try { pushUndo(); } catch(x){} if (S.tsuke841 === false) delete S.tsuke841; else S.tsuke841 = false; try { save(); } catch(x){} if (W841.cand) try841(W841.cand); else draw841(); return; }
    if (a === "it" || a === "v"){ var t = W841.items[+b.dataset.i], vs = kd.k === "cloth" ? WCAT828.PAL.map(function(p){ return { name: p[0], hex: p[1] }; }) : (WCAT828.vars ? WCAT828.vars(t) : []), v = a === "v" ? vs[+b.dataset.j] : vs[0];
      var it = Object.assign({}, t, v ? { hex: v.hex, colName: v.name } : {}); if (!/^#[0-9a-f]{6}$/i.test(it.hex || "")) it.hex = "#dddddd";
      try841(Object.assign(base, { cat: it })); return; }
    if (a === "re"){ var x = W841.recent[+b.dataset.i]; if (!x) return; W841.kind = x.c.kind; W841.rng = x.c.rng; if (x.c.rect) W841.rect = x.c.rect; try841(x.c); return; }
  }
  window.WP841 = { open: open841, close: function(){ close841(); }, again: again841, isOpen: function(){ return !!W841; }, state: function(){ return W841 ? { step: W841.step, kind: W841.kind, rng: W841.rng, cand: W841.cand, diff: Math.round(W841.diff), n: W841.items ? W841.items.length : null } : null } };
  try { if (window.RITTAI && RITTAI.watch) RITTAI.watch(function(ev){ if (ev === "close" && W841 && W841.from3d) close841(); }); } catch(e){}
  function partSize744(it, p, back, cur){
    var k = it[1], pr = PRE744[k] || { w: [910, 1820], h: [900, 1200] }, d = DEF744[k] || [1820, 900, 0];
    cur = cur || { w: d[0], h: d[1], z: d[2] };
    var Z = [0, 300, 600, 900, 1200];
    var pad = function(key, title){ if (typeof openPad !== "function") return; $("modal").hidden = true; openPad({ title: title + "（mm）", unit: "mm", value: cur[key], done: function(v){ if (v != null && v >= 0){ cur[key] = Math.round(v); } partSize744(it, p, back, cur); } }); };
    sheet744(it[2] + "の大きさ", "触った所を真ん中に貼ります。あとで動かしたり、大きさを直したりできます", [
      { id: 0, title: "幅", btns: pr.w.map(function(v){ return { t: v.toLocaleString("ja-JP"), on: v === cur.w, fn: function(){ cur.w = v; partSize744(it, p, back, cur); } }; }).concat([{ t: pr.w.indexOf(cur.w) < 0 ? cur.w.toLocaleString("ja-JP") + "（数字）" : "数字で", on: pr.w.indexOf(cur.w) < 0, fn: function(){ pad("w", "幅"); } }]) },
      { id: 1, title: "高さ", btns: pr.h.map(function(v){ return { t: v.toLocaleString("ja-JP"), on: v === cur.h, fn: function(){ cur.h = v; partSize744(it, p, back, cur); } }; }).concat([{ t: pr.h.indexOf(cur.h) < 0 ? cur.h.toLocaleString("ja-JP") + "（数字）" : "数字で", on: pr.h.indexOf(cur.h) < 0, fn: function(){ pad("h", "高さ"); } }]) },
      { id: 2, title: "床から下の端まで", btns: Z.map(function(v){ return { t: v ? v.toLocaleString("ja-JP") : "床から", on: v === cur.z, fn: function(){ cur.z = v; partSize744(it, p, back, cur); } }; }).concat([{ t: Z.indexOf(cur.z) < 0 ? cur.z.toLocaleString("ja-JP") + "（数字）" : "数字で", on: Z.indexOf(cur.z) < 0, fn: function(){ pad("z", "床から下の端まで"); } }]) }
    ], { t: "ここに貼る", fn: function(){
      $("modal").hidden = true; var n0 = (S.fx || []).length, r = putItem(it, p);
      if (r && r.ok && (S.fx || []).length > n0){
        var f = S.fx[S.fx.length - 1], c = (+f.u || 0) + (+f.len || 0) / 2, wl = 0;
        try { var md = MADO.read(), th = (md.things || []).filter(function(t){ return t.list === "fx" && t.id === f.nid; })[0], ww = th && (md.walls || []).filter(function(w){ return w.id === th.wall; })[0]; if (ww){ c = (p[0] - ww.a[0]) * ww.ux + (p[1] - ww.a[1]) * ww.uy; wl = ww.len; } } catch(e){}   /* 触った所を真ん中に */
        f.len = cur.w; f.u = Math.max(0, Math.round(c - cur.w / 2)); if (wl > 0 && f.u + cur.w > wl) f.u = Math.max(0, Math.round(wl - cur.w)); f.hgt = cur.h; f.z = cur.z; if (cur839 && CATG839[f.k]) f.cat = catOf839(cur839);   /* CAD-839 */
        redraw744(); say(it[2] + "を貼りました　幅" + cur.w.toLocaleString("ja-JP") + "×高さ" + cur.h.toLocaleString("ja-JP") + "（戻すで戻せます）");
      }
      if (back) back(r);
    } });
  }
  /* 床：部屋ぜんぶ（今の［床］）／一部分（平面図＝指で囲む、立体＝触った所を真ん中に大きさを選ぶ） */
  function finRoom(only){   /* CAD-847：部屋の［仕上げ］は、新築でもリフォームでも床・壁・天井が1画面に（翔伍「仕上げって床だけ？」）。CAD-1104：only＝"w"（壁だけ）／"c"（天井だけ） */
    var r = roomObj(roomCid); if (!r) return;
    if ((only === "w" || only === "c") && window.KC1106){ KC1106.open(r, only); return; }   /* CAD-1106（翔伍 12/14）：［壁］［天井］は「1画面で決める」 */
    var back = function(){ setTimeout(function(){ finRoom(only); }, 0); }, wc = !!(window.WCAT828 && WCAT828.pick);
    var rows = [{ id: 0, title: "床", btns: [] }, { id: 1, title: "壁", btns: [] }, { id: 2, title: "天井", btns: [] }];
    if (window.FP1162 && FP1162.open && r.p) rows[0].btns.push({ t: "床ぜんぶ", sub: isRf() ? "色・種類・張り替え／重ね張り" : "色・種類を押すとすぐ変わる", fn: function(){ FP1162.open(r.p.slice(), roomNm(r), { ctx: "room" }); } });   /* CAD-1162：床の1画面 */
    else if (isRf() && typeof roomFinSheet === "function") rows[0].btns.push({ t: "床ぜんぶ", sub: "張り替え・重ね張りなど", fn: function(){ $("modal").hidden = true; roomFinSheet(r); } });
    else if (HB && typeof HB.__ltSeg50 === "function") rows[0].btns.push({ t: "床ぜんぶ", sub: "平面図の床は、下の［床］ボタンから変えます", fn: function(){ $("modal").hidden = true; if (window.FL888) FL888.flash(); } });   /* CAD-888：平面図の床の入口は［床］ボタンに一本化（翔伍 12/03） */
    rows[0].btns.push({ t: "床の一部分だけ", sub: "キッチンの足元だけCF など。指でなぞって囲む", fn: function(){ kindSheet744(function(fk, nm){ $("modal").hidden = true; startRect744(fk, nm); }); } });
    if (window.FLON1100 && !FLON1100()) rows[0].btns = [];   /* CAD-1100：床の表示がオフの時は、床の項目を出さない（翔伍「オフにしてる時はゆかはいじれない、ゆかに関する設定もでてこない」） */
    if (wc) rows[1].btns.push({ t: "壁ぜんぶ", sub: "この部屋の壁（クロス・塗り壁など）", fn: function(){ WCAT828.pick(r, "w", null, back); } });
    rows[1].btns.push({ t: "一面だけ", sub: "テレビの裏だけタイル など", fn: function(){ $("modal").hidden = true; say("変えたい壁を押して、［この壁だけ］を押してください"); } });
    if (wc) rows[2].btns.push({ t: "天井ぜんぶ", sub: "この部屋の天井", fn: function(){ WCAT828.pick(r, "c", null, back); } });
    if (isRf() && typeof roomFinSheet === "function") rows.push({ id: 3, title: "工事の中身", btns: [{ t: "張り替え・下地など", sub: "リフォームの工事の中身", fn: function(){ $("modal").hidden = true; roomFinSheet(r); } }] });
    if (only === "w" || only === "c") rows = rows.filter(function(x){ return x.id === (only === "w" ? 1 : 2) || x.id === 3; });   /* CAD-1104：床は出さない */
    sheet744(roomNm(r) + (only === "w" ? "の壁" : only === "c" ? "の天井" : "の仕上げ"), "", rows.filter(function(x){ return x.btns.length; }), null);
  }
  function KS744(fn){ return kindSheet744(fn); }
  function kindSheet744(fn){ sheet744("床の一部分：何にする", "", [{ id: 0, title: "床の種類", btns: FLK744.map(function(f){ return { t: f[1], fn: function(){ fn(f[0], f[1]); } }; }) }], null); }
  function putRect744(rc, fk, nm){
    if (rc.x1 - rc.x0 < 200 || rc.y1 - rc.y0 < 200){ say("範囲が小さすぎます（200mm以上）"); return false; }
    if (!HB || typeof HB.__pushFloor !== "function"){ say("この画面では床の範囲を置けません"); return false; }
    try { pushUndo(); HB.__pushFloor(rc, fk); var last = (S.tatami || [])[S.tatami.length - 1]; if (last && last.x0 === rc.x0 && last.y1 === rc.y1){ last.part = 1; if (pendCut795){ last.cut781 = pendCut795; } } pendCut795 = null; try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} } catch(e){ warn("床の一部分", e); return false; }   /* part＝一部分（平面図に点線と名前を描く） */
    redraw744(); say(nm + "にしました　" + Math.round(rc.x1 - rc.x0).toLocaleString("ja-JP") + "×" + Math.round(rc.y1 - rc.y0).toLocaleString("ja-JP") + "（戻すで戻せます）");
    rearm810();
    return true;
  }
  /* 囲んだ所の部屋の内側（壁の面）。壁の面から150mm以内は壁ぎわに寄せる */
  function inner744(rc){
    var md = null; try { md = MADO.read(); } catch(e){} if (!md) return null;
    var cx = (rc.x0 + rc.x1) / 2, cy = (rc.y0 + rc.y1) / 2;
    var inPoly = function(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; };
    var rm = (md.rooms || []).filter(function(r){ return r.poly && inPoly(r.poly, cx, cy); }).sort(function(a, b){ return a.area - b.area; })[0];
    if (!rm) return null;
    /* 囲んだ所の高さ（縦の真ん中）で、部屋が続いている左右の範囲。横の真ん中で上下の範囲（L字の部屋でも隣へはみ出さない） */
    var span = function(P, v, c, horiz){ var xs = []; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var a = P[j], b = P[i]; if (horiz){ if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); } else { if ((a[0] > v) !== (b[0] > v)) xs.push(a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0])); } } xs.sort(function(p, q){ return p - q; }); for (var k = 0; k + 1 < xs.length; k += 2) if (c >= xs[k] && c <= xs[k + 1]) return [xs[k], xs[k + 1]]; return null; };
    var sx = span(rm.poly, cy, cx, true) || [rm.box.x0, rm.box.x1], sy = span(rm.poly, cx, cy, false) || [rm.box.y0, rm.box.y1];
    var half = function(x, vert){ var t = 0; (md.walls || []).forEach(function(w){ var ax = w.a, bx = w.b || [w.a[0] + w.ux * w.len, w.a[1] + w.uy * w.len]; if (vert ? (Math.abs(ax[0] - x) < 5 && Math.abs(bx[0] - x) < 5) : (Math.abs(ax[1] - x) < 5 && Math.abs(bx[1] - x) < 5)) t = Math.max(t, (+w.th || 0) / 2); }); return t || 60; };
    return { name: rm.disp || rm.name || "", x0: sx[0] + half(sx[0], true), x1: sx[1] - half(sx[1], true), y0: sy[0] + half(sy[0], false), y1: sy[1] - half(sy[1], false) };
  }
  function snap744(rc, ib){ if (!ib) return rc; var S2 = 150; ["x0", "x1", "y0", "y1"].forEach(function(k){ if (Math.abs(rc[k] - ib[k]) < S2) rc[k] = ib[k]; }); return rc; }
  /* 囲んだ後：数字で範囲を決めてから［OK］ */
  function adjRect744(rc, fk, nm, edit){
    if (!A) return; var ib = inner744(rc); snap744(rc, ib);
    var bar = document.createElement("div"); bar.id = "k3RectBar"; bar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)";
    A.mid.appendChild(bar);
    var el = document.createElementNS(NS, "rect"); el.setAttribute("fill", "rgba(31,157,99,.15)"); el.setAttribute("stroke", "#1F9D63"); el.setAttribute("stroke-width", "2");   /* CAD-894：描く＝緑（翔伍の色の決まり） */ el.setAttribute("stroke-dasharray", "6 4"); el.setAttribute("vector-effect", "non-scaling-stroke"); A.ov.appendChild(el);
    var B = "flex:1 1 0;min-width:0;min-height:44px;padding:0 2px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:12.5px;font-weight:800;color:var(--ink,#18202A);line-height:1.15";
    var F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
    var grip = null;   /* CAD-962：丸を引っぱって大きさ・場所を直す */
    var close = function(){ if (grip) grip.detach(); grip = null; try { bar.remove(); } catch(e){} try { el.remove(); } catch(e){} rearm810(); };
    var pad = function(title, val, extra, done){ if (typeof openPad !== "function") return; openPad({ title: title + "（mm）", unit: "mm", value: Math.round(val), extra: extra, done: function(v){ if (v != null && v >= 0) done(Math.round(v)); draw(); } }); };
    function draw(){
      el.setAttribute("x", rc.x0); el.setAttribute("y", rc.y0); el.setAttribute("width", rc.x1 - rc.x0); el.setAttribute("height", rc.y1 - rc.y0);
      if (grip) grip.layout();
      var w = rc.x1 - rc.x0, d = rc.y1 - rc.y0, lx = ib ? rc.x0 - ib.x0 : null, ty = ib ? rc.y0 - ib.y0 : null;
      bar.innerHTML = "<div style='width:100%;font-size:13px;font-weight:800;color:var(--ink,#18202A)'>" + esc744(nm) + "の範囲：丸を引っぱる／数字で直して［OK］</div>";
      var mkb = function(lab, val, fn, css){ var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<span style='display:block;font-size:11px;font-weight:700;color:var(--sub,#5B6673)'>" + lab + "</span>" + val; b.style.cssText = B + (css || ""); b.onclick = fn; bar.appendChild(b); return b; };
      mkb("幅（横）", F(w), function(){ pad("幅（横）", w, ib ? [{ label: "部屋の幅いっぱい", fn: function(){ closePad(); rc.x0 = ib.x0; rc.x1 = ib.x1; draw(); } }] : null, function(v){ if (v >= 100) rc.x1 = rc.x0 + v; }); });
      mkb("奥行（縦）", F(d), function(){ pad("奥行（縦）", d, ib ? [{ label: "部屋の奥行いっぱい", fn: function(){ closePad(); rc.y0 = ib.y0; rc.y1 = ib.y1; draw(); } }] : null, function(v){ if (v >= 100) rc.y1 = rc.y0 + v; }); });
      if (ib){
        mkb("左の壁から", F(lx), function(){ pad("左の壁から", lx, [{ label: "0（壁ぎわ）", fn: function(){ closePad(); var w0 = rc.x1 - rc.x0; rc.x0 = ib.x0; rc.x1 = ib.x0 + w0; draw(); } }], function(v){ var w0 = rc.x1 - rc.x0; rc.x0 = ib.x0 + v; rc.x1 = rc.x0 + w0; }); });
        mkb("上の壁から", F(ty), function(){ pad("上の壁から", ty, [{ label: "0（壁ぎわ）", fn: function(){ closePad(); var d0 = rc.y1 - rc.y0; rc.y0 = ib.y0; rc.y1 = ib.y0 + d0; draw(); } }], function(v){ var d0 = rc.y1 - rc.y0; rc.y0 = ib.y0 + v; rc.y1 = rc.y0 + d0; }); });
      }
      var ok = mkb("", "OK", function(){ close(); if (edit && (S.tatami || []).indexOf(edit) >= 0){ if (rc.x1 - rc.x0 < 200 || rc.y1 - rc.y0 < 200){ say("範囲が小さすぎます（200mm以上）"); return; } try { pushUndo(); } catch(e){} edit.x0 = rc.x0; edit.y0 = rc.y0; edit.x1 = rc.x1; edit.y1 = rc.y1; try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} redraw744(); say(nm + "の大きさを直しました（戻すで戻せます）"); return; } putRect744({ x0: rc.x0, y0: rc.y0, x1: rc.x1, y1: rc.y1 }, fk, nm); },   /* CAD-818：edit＝今ある床の大きさを直す */ ";flex:0 0 64px;background:#2563B0;color:#fff;border-color:#2563B0;font-size:15px");
      mkb("", "やめる", close, ";flex:0 0 64px;font-size:13px");
    }
    draw();
    if (window.GRIP962) grip = GRIP962({ el: el, rc: rc, ib: ib, min: 200, onMove: function(){ draw(); } });
  }
  /* ---------- CAD-810（翔伍 11/30「図面の下の床の説明を活かして床を選びたい。タップでその部屋全部、なぞるで部分」）----------
     凡例の床を押す → その床を持つ（金の枠）。部屋をトン＝部屋ぜんぶ（部屋の床を選ぶのと同じ setFloor）、なぞる＝その所だけ（床の一部分と同じ）。
     続けて何部屋でも。もう一度同じ凡例を押すか［やめる］で終わる。［ほかの床］で凡例に無い床も持てる */
  var arm810 = null, tapRoom810 = false;
  function nm810(fk){ var X893 = { flOki: "置き床", flAge: "座上げ（小上がり）", flSheet: "フローリング" }; try { return (window.FLPAT789 && FLPAT789.names && FLPAT789.names[fk]) || X893[fk] || fk; } catch(e){ return X893[fk] || fk; } }   /* CAD-893：置き床・座上げの名前 */
  function arm810Set(fk){
    if (arm810 && arm810.fk === fk) fk = null;
    arm810 = fk ? { fk: fk, nm: nm810(fk) } : null; window.FLARM810 = fk || null;
    stopRect744(); try { closeRoom(); } catch(e){}
    try { var z = zumen(); if (z) z.redraw(); } catch(e){}
    if (arm810) startRect744(arm810.fk, arm810.nm, true);
    return arm810 ? arm810.fk : null;
  }
  function rearm810(){ if (!arm810) return; setTimeout(function(){ if (arm810 && !rect744 && !document.getElementById("k3RectBar")) startRect744(arm810.fk, arm810.nm, true); }, 60); }
  function tap810(c, fk, nm){
    var el = null; try { el = document.elementFromPoint(c[0], c[1]); } catch(e){}
    var lg = el && el.closest ? el.closest("[data-legfk]") : null;
    if (lg){ arm810Set(lg.getAttribute("data-legfk")); return; }   /* 凡例を押した＝持ち替え（同じ床ならやめる） */
    var p = toPlan(c[0], c[1]), r = p ? roomAtPt(p) : null;
    if (r && r.cid != null){
      var ok812 = false; try { ok812 = wholeRoom812(r, fk); } catch(e){ warn("部屋ぜんぶ", e); }
      if (ok812) say(roomNm(r) + "を" + nm + "にしました（戻すで戻せます）"); else say("この部屋には置けませんでした");
    } else say("部屋の中をトンと押してください（なぞると、その所だけになります）");
    startRect744(fk, nm, true);
  }
  /* CAD-812（翔伍 11/30「タップしても床が変わらない」）：部屋より広い1枚の床（囲みで置いた物など）は、古い部屋タップの「勝手に変えない」決まりに守られて変わらなかった。
     凡例で持った床のトンは「その部屋ぜんぶ」とはっきり選んでいるので、部屋の範囲（部屋のマス目を四角にまとめ、壁に寄せた物）を直接その床で置き直す。
     部屋の外にはみ出していた床は外の分だけ残る（置く仕組み pushFloor が重なりを引く）。土間・浴室など別に払う所は引く。戻すは1回 */
  function wholeRoom812(r, fk){
    var R = roomsCalc(); if (!R || !r.cells || !r.cells.length || !HB || typeof HB.__pushFloor !== "function") return false;
    var rowMap = {}, cellRects = [], openR = {};
    r.cells.forEach(function(k){ var a = k % R.NX, b = (k - a) / R.NX; (rowMap[b] = rowMap[b] || []).push(a); });
    Object.keys(rowMap).sort(function(x, y){ return x - y; }).forEach(function(bj){
      var j = +bj, arr = rowMap[bj].sort(function(x, y){ return x - y; }), runs = [], s0 = arr[0], p0 = arr[0], ii, seen = {};
      for (ii = 1; ii < arr.length; ii++){ if (arr[ii] === p0 + 1) p0 = arr[ii]; else { runs.push([s0, p0]); s0 = arr[ii]; p0 = arr[ii]; } } runs.push([s0, p0]);
      runs.forEach(function(rn){ var key = rn[0] + "|" + rn[1]; seen[key] = 1; if (openR[key] && openR[key].j1 === j - 1) openR[key].j1 = j; else { if (openR[key]) cellRects.push(openR[key]); openR[key] = { i0: rn[0], i1: rn[1], j0: j, j1: j }; } });
      Object.keys(openR).forEach(function(key){ if (!seen[key]){ cellRects.push(openR[key]); delete openR[key]; } });
    });
    Object.keys(openR).forEach(function(key){ cellRects.push(openR[key]); });
    var xs = [], ys = []; (S.parts2D || []).forEach(function(q){ if (q && q.state !== "remove" && q.st !== "remove"){ xs.push(q.x1, q.x2); ys.push(q.y1, q.y2); } }); try { pts().forEach(function(q){ xs.push(q[0]); ys.push(q[1]); }); } catch(e){}
    var sn = function(v, arr){ var best = v, bd = 250; arr.forEach(function(a){ var d = Math.abs(a - v); if (d < bd){ bd = d; best = a; } }); return best; };
    var sub = function(a, b){ var ix0 = Math.max(a.x0, b.x0), ix1 = Math.min(a.x1, b.x1), iy0 = Math.max(a.y0, b.y0), iy1 = Math.min(a.y1, b.y1); if (ix0 >= ix1 || iy0 >= iy1) return [a]; var o = []; if (iy0 > a.y0) o.push({ x0: a.x0, y0: a.y0, x1: a.x1, y1: iy0 }); if (iy1 < a.y1) o.push({ x0: a.x0, y0: iy1, x1: a.x1, y1: a.y1 }); if (ix0 > a.x0) o.push({ x0: a.x0, y0: iy0, x1: ix0, y1: iy1 }); if (ix1 < a.x1) o.push({ x0: ix1, y0: iy0, x1: a.x1, y1: iy1 }); return o.filter(function(q){ return q.x1 - q.x0 > 1 && q.y1 - q.y0 > 1; }); };
    var rects = cellRects.map(function(c){ return { x0: sn(R.b.x0 + c.i0 * R.st, xs), y0: sn(R.b.y0 + c.j0 * R.st, ys), x1: sn(R.b.x0 + (c.i1 + 1) * R.st, xs), y1: sn(R.b.y0 + (c.j1 + 1) * R.st, ys) }; });
    (S.zones || []).forEach(function(z){ try { if (typeof zoneCutQ198 === "function" && zoneCutQ198(z)) rects = rects.flatMap(function(q){ return sub(q, z); }); } catch(e){} });
    rects = rects.filter(function(q){ return q.x1 - q.x0 >= 100 && q.y1 - q.y0 >= 100; }); if (!rects.length) return false;
    pushUndo(); var n0 = (S.tatami || []).length;
    rects.forEach(function(q){ HB.__pushFloor(q, fk); var last = (S.tatami || [])[S.tatami.length - 1]; if (last){ last.rm = 1; delete last.part; } });
    try { if (typeof fixAssign === "function") fixAssign(); } catch(e){}
    redraw744(); return true;
  }
  function other810(){
    var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb) return;
    var K = ["flComp", "floorFin", "flCF", "flMuku", "tatami", "flDoma"].filter(function(k){ return !window.FLPAT789 || !FLPAT789.has || FLPAT789.has(k); });
    mb.innerHTML = "<h3>どの床を持ちますか</h3><div style='display:grid;grid-template-columns:1fr 1fr;gap:8px'>" + K.map(function(k){ var sw = ""; try { sw = FLPAT789.svg(k, 44, 30); } catch(e){} return "<button type='button' data-arm810='" + k + "' style='display:flex;align-items:center;gap:8px;min-height:52px;padding:6px 8px;text-align:left'" + (arm810 && arm810.fk === k ? " aria-pressed='true'" : "") + "><span style='flex:0 0 auto;width:44px;height:30px;border:1px solid #8a6a3a;border-radius:3px;overflow:hidden'>" + sw + "</span><b>" + nm810(k) + "</b></button>"; }).join("") + "</div><div class='row' style='margin-top:12px'><button type='button' class='btn' id='arm810x' style='width:100%;min-height:46px'>閉じる</button></div>";
    md.hidden = false;
    document.getElementById("arm810x").onclick = function(){ md.hidden = true; };
    mb.querySelectorAll("[data-arm810]").forEach(function(b){ b.onclick = function(){ md.hidden = true; var k = b.getAttribute("data-arm810"); if (!(arm810 && arm810.fk === k)) arm810Set(k); }; });
  }
  (function(){   /* 床を持っていない時に、凡例を押したら持つ（トンの判定：動き10px・0.4秒以内） */
    var d0 = null;
    document.addEventListener("pointerdown", function(e){ d0 = (e.isPrimary && !rect744) ? { x: e.clientX, y: e.clientY, t: Date.now(), tg: e.target } : null; }, true);
    document.addEventListener("pointerup", function(e){ if (!d0 || rect744 || !A) return; var dd = d0; d0 = null; if (Date.now() - dd.t > 400 || Math.hypot(e.clientX - dd.x, e.clientY - dd.y) > 10) return;
      var lg = dd.tg && dd.tg.closest ? dd.tg.closest("[data-legfk]") : null; if (!lg) return; var k = lg.getAttribute("data-legfk"); setTimeout(function(){ arm810Set(k); }, 0); }, true);   /* 指を離した事は図面にも届ける（止めると、図面が指がまだ触れていると思い込む） */
    setInterval(function(){ if (arm810 && (!A || !zopen() || (!rect744 && !document.getElementById("k3RectBar") && document.getElementById("modal").hidden))) { arm810 = null; window.FLARM810 = null; try { var z = zumen(); if (z) z.redraw(); } catch(e){} } }, 900);   /* ほかの道具に切り替えた時などは、持つのをやめる */
  })();
  /* 平面図：指で四角に囲む。囲む間は図面が動かない */
  var rect744 = null;
  function startRect744(fk, nm, armed, org){
    if (!A) return; closeAllBars(); stopRect744();
    armed = armed || !!(arm810 && arm810.fk === fk);   /* CAD-810：凡例で床を持っている時は、トン＝部屋ぜんぶ／なぞる＝その所だけ */
    var bar = document.createElement("div"); bar.id = "k3RectBar"; bar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)";
    var BX = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13.5px;font-weight:800";
    if (armed){
      var sw = ""; try { sw = window.FLPAT789 && FLPAT789.svg ? FLPAT789.svg(fk, 34, 24) : ""; } catch(e){}
      bar.style.borderColor = "#B8923F"; bar.style.background = "#FFFAF0";
      bar.innerHTML = "<div style='flex:0 0 auto;width:34px;height:24px;border:1px solid #8a6a3a;border-radius:3px;overflow:hidden'>" + sw + "</div><div style='flex:1 1 auto;min-width:0;line-height:1.3'><div style='font-size:13.5px;font-weight:800;color:#382E24'>" + esc744(nm) + "を持っています</div><div data-h813='1' style='font-size:11.5px;font-weight:700;color:#6B5B45'></div></div>";
      var oth = document.createElement("button"); oth.type = "button"; oth.textContent = "ほかの床"; oth.style.cssText = BX; oth.onclick = function(){ other810(); }; bar.appendChild(oth);
      var xx = document.createElement("button"); xx.type = "button"; xx.textContent = "やめる"; xx.style.cssText = BX; xx.onclick = function(){ arm810Set(null); }; bar.appendChild(xx);
    } else {
      bar.innerHTML = "<div style='flex:1 1 auto;min-width:0;line-height:1.3'><div style='font-size:13px;font-weight:800;color:var(--ink,#18202A)'>" + esc744(nm) + "にする所を囲みます</div><div data-h813='1' style='font-size:11.5px;font-weight:700;color:var(--sub,#5B6673)'></div></div>";
      var x = document.createElement("button"); x.type = "button"; x.textContent = "やめる"; x.style.cssText = BX; x.onclick = stopRect744; bar.appendChild(x);
    }
    A.mid.appendChild(bar);
    rect744 = { fk: fk, nm: nm, bar: bar, id: null, a: null, el: null, armed: armed, stage: "idle", org: null, mk: null };
    if (org){ rect744.org = org.q; rect744.poly = org.poly; rect744.stage = "set"; mark813(org.q, ""); }
    hint813();
    document.addEventListener("pointerdown", rDown744, true); document.addEventListener("pointermove", rMove744, true); document.addEventListener("pointerup", rUp744, true); document.addEventListener("pointercancel", rUp744, true);
  }
  function stopRect744(){
    document.removeEventListener("pointerdown", rDown744, true); document.removeEventListener("pointermove", rMove744, true); document.removeEventListener("pointerup", rUp744, true); document.removeEventListener("pointercancel", rUp744, true);
    if (rect744){ try { rect744.bar.remove(); } catch(e){} try { if (rect744.el) rect744.el.remove(); } catch(e){} try { if (rect744.mk) rect744.mk.remove(); } catch(e){} } rect744 = null;
  }
  function inPlan744(e){ var s = plan(); return !!(s && e.target && (s === e.target || s.contains(e.target))); }
  /* CAD-795（斜めの4回目・翔伍「床の仕上げもなぞるに」）：指で四角に囲む → なぞって囲む。外形と同じく、描きながら直線になり、戻ると消える（NAZORU794）。
     四角は今まで通り［数字で直して OK］へ。角の斜め・R は読み取って「R400 にしますか？」と聞く（記録は今の角の形 cut781）。L字などは四角に分けて置く */
  /* CAD-812（翔伍「壁寄りには当たり判定をつけて、壁を越さない様にしたら楽に描ける」）：なぞり始めた部屋の壁の面（内側）を越えない。越えようとすると壁の面で止まる＝壁に沿わせると定規を当てたように描ける。吸い付きはしない（わざと壁から離して描ける） */
  function roomPoly812(cx, cy){ try { var q = toPlan(cx, cy), md = MADO.read(); if (!q || !md) return null; var best = null; (md.rooms || []).forEach(function(r){ if (r.poly && r.poly.length > 2 && inPoly812(r.poly, q[0], q[1]) && (!best || r.area < best.area)) best = r; }); return best ? best.poly : null; } catch(e){ return null; } }
  function inPoly812(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function clamp812(cx, cy){
    var P = rect744 && rect744.poly; if (!P) return [cx, cy]; var q = toPlan(cx, cy); if (!q) return [cx, cy];
    var inside = inPoly812(P, q[0], q[1]);
    var best = null, bd = 1e18, i, n = P.length;
    for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) continue; var t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), x = a[0] + dx * t, y = a[1] + dy * t, d = (x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]); if (d < bd){ bd = d; best = [x, y]; } }
    var s = plan(), m = s && s.getScreenCTM(); if (!m) return [cx, cy];
    if (inside){
      /* CAD-1098（翔伍 12/14「なぞるときは壁に吸われるようにしてね」）：部屋の中でも、壁の面の近く（指で16px）なら壁の面に吸い付く。角の近くなら角に */
      var sn = 16 / (Math.abs(m.a) || 1), vb = null, vd = 1e18;
      P.forEach(function(v){ var d2 = (v[0] - q[0]) * (v[0] - q[0]) + (v[1] - q[1]) * (v[1] - q[1]); if (d2 < vd){ vd = d2; vb = v; } });
      if (vb && Math.sqrt(vd) < sn * 1.3) best = [vb[0], vb[1]];
      else if (!best || Math.sqrt(bd) >= sn) return [cx, cy];
    }
    if (!best) return [cx, cy]; var pt = s.createSVGPoint(); pt.x = best[0]; pt.y = best[1]; pt = pt.matrixTransform(m); return [pt.x, pt.y];
  }

  /* ---------- CAD-813（翔伍 11/30「まず起点を決めるのが難しい」「操作が複雑になってきたから都度説明つけて」）----------
     iPhone の文字カーソルと同じ考え：① 押したまま指をずらすと金の点（起点）がついてくる。部屋の角・壁の面・置いた床の角に吸い付く。虫めがねにも金の点。
     指を離すと起点が決まる（凡例で床を持っている時の素早いトンは今まで通り「部屋ぜんぶ」）。
     ② 次に触ってなぞると、線は必ず起点から始まる（指を置く所がずれても形がくずれない）。起点まで戻って離すと決まる。
     角は直角で置く（毎回の「R にしますか？」はやめた。R・斜めは部屋の［角の形］で後から）。小さい所でも交差で止めない。帯の下の段に、その時やる事を1行で出す */
  function hint813(t2){
    var r = rect744; if (!r) return; var el = r.bar.querySelector("[data-h813]"); if (!el) return;
    var t = r.stage === "aim" ? "指をずらして起点を合わせ、離すと決まります" + (t2 ? "（" + t2 + "）" : "")
      : r.stage === "set" ? "起点が決まりました。どこを触っても線は起点から始まります。囲むようになぞってください"
      : r.stage === "draw" ? (t2 || "起点まで戻って、指を離すと決まります")
      : (r.armed ? "トン＝部屋ぜんぶ ／ 押したままずらす＝起点を置く" : "まず起点：押したまま指をずらして、角や壁に合わせます");
    el.textContent = t;
    var rb = r.bar.querySelector("[data-re813]");
    if ((r.stage === "set" || r.stage === "draw") && !rb){ rb = document.createElement("button"); rb.type = "button"; rb.setAttribute("data-re813", "1"); rb.textContent = "起点を置き直す";
      rb.style.cssText = "display:inline-block;margin-top:3px;min-height:30px;padding:0 10px;border-radius:999px;border:1px solid #B8923F;background:#fff;color:#6B5B45;font:inherit;font-size:12px;font-weight:800";
      rb.onclick = function(ev){ ev.stopPropagation(); if (!rect744) return; rect744.org = null; rect744.stage = "idle"; try { if (rect744.mk) rect744.mk.remove(); } catch(x){} rect744.mk = null; hint813(); };
      el.parentNode.appendChild(rb); }
    else if (rb && r.stage !== "set" && r.stage !== "draw") rb.remove();
  }
  /* 部屋の形（壁の芯）を、壁の厚みの半分だけ内へ＝壁の内側の面。厚みは今の平面図の壁から測る */
  var half813 = 0;
  function face813(P){
    if (!P || P.length < 3) return P;
    if (!half813){ try { var L = window.ZUMEN && ZUMEN.layout && ZUMEN.layout(), ts = []; ((L && L.walls) || []).forEach(function(w){ if (!w || w.st === "hang" || !w.p || w.p.length !== 4) return; var a = Math.hypot(w.p[1][0] - w.p[0][0], w.p[1][1] - w.p[0][1]), b = Math.hypot(w.p[2][0] - w.p[1][0], w.p[2][1] - w.p[1][1]), t = Math.min(a, b); if (t > 40 && t < 400) ts.push(t); }); ts.sort(function(x, y){ return x - y; }); half813 = ts.length ? ts[ts.length >> 1] / 2 : 60; } catch(e){ half813 = 60; } setTimeout(function(){ half813 = 0; }, 3000); }
    var n = P.length, A2 = 0, i; for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n]; A2 += a[0] * b[1] - b[0] * a[1]; }
    var sg = A2 > 0 ? 1 : -1, L2 = [];
    for (i = 0; i < n; i++){ var p0 = P[i], p1 = P[(i + 1) % n], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * sg, ny = dx / l * sg; L2.push({ P: [p0[0] + nx * half813, p0[1] + ny * half813], u: [dx / l, dy / l] }); }
    var out = []; for (i = 0; i < n; i++){ var A = L2[(i + n - 1) % n], B = L2[i], den = A.u[0] * B.u[1] - A.u[1] * B.u[0];
      if (Math.abs(den) < 1e-6){ out.push(B.P); continue; } var t = ((B.P[0] - A.P[0]) * B.u[1] - (B.P[1] - A.P[1]) * B.u[0]) / den; out.push([A.P[0] + A.u[0] * t, A.P[1] + A.u[1] * t]); }
    return out;
  }
  function scale813(){ var s = plan(), m = s && s.getScreenCTM(); return m ? Math.hypot(m.a, m.b) || 1 : 1; }   /* 画面の1px が図面の何mm か の逆 */
  function fromPlan813(q){ var s = plan(), m = s && s.getScreenCTM(); if (!m || !q) return null; var pt = s.createSVGPoint(); pt.x = q[0]; pt.y = q[1]; pt = pt.matrixTransform(m); return [pt.x, pt.y]; }
  /* 起点の吸い付き：部屋の角（22px）→ 置いた床の角（22px）→ 壁の面（14px）。部屋の外なら壁の面に戻す */
  function snap813(cx, cy){
    var q = toPlan(cx, cy); if (!q) return null; var P = rect744 && rect744.poly, k = scale813(), best = null, bd, i, n;
    if (P && !inPoly812(P, q[0], q[1])){ var c = clamp812(cx, cy), q2 = toPlan(c[0], c[1]); if (q2) q = q2; }
    var cand = []; if (P) P.forEach(function(v){ cand.push(v); });
    (S.tatami || []).forEach(function(o){ if (!o) return; var x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1); if (P && !inPoly812(P, (x0 + x1) / 2, (y0 + y1) / 2)) return; cand.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]); });
    bd = 22 / k; cand.forEach(function(v){ var d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd){ bd = d; best = v; } });
    if (best) return { q: [best[0], best[1]], k: "角に吸い付き" };
    if (P){ bd = 14 / k; n = P.length; for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) continue; var t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(x - q[0], y - q[1]); if (d < bd){ bd = d; best = [x, y]; } }
      if (best) return { q: best, k: "壁に吸い付き" }; }
    return { q: q, k: "" };
  }
  function mark813(q, kind){
    var r = rect744; if (!r || !A || !A.ov || !q) return; var k = scale813();
    if (!r.mk){ var g = document.createElementNS(NS, "g"), ring = document.createElementNS(NS, "circle"), dot = document.createElementNS(NS, "circle");
      ring.setAttribute("fill", "none"); ring.setAttribute("stroke", "#B8923F"); dot.setAttribute("fill", "#B8923F"); dot.setAttribute("stroke", "#fff");
      g.appendChild(ring); g.appendChild(dot); g.style.pointerEvents = "none"; A.ov.appendChild(g); r.mk = g; r.mk._k = null; }
    var ring2 = r.mk.firstChild, dot2 = r.mk.lastChild, big = !!kind;
    [ring2, dot2].forEach(function(c){ c.setAttribute("cx", q[0]); c.setAttribute("cy", q[1]); });
    dot2.setAttribute("r", 6 / k); dot2.setAttribute("stroke-width", 2 / k);
    ring2.setAttribute("r", (big ? 15 : 11) / k); ring2.setAttribute("stroke-width", (big ? 2.5 : 1.5) / k); ring2.setAttribute("stroke-opacity", big ? "1" : ".6");
    r.mk._k = kind;
  }
  function rDown744(e){ if (rect744 && rect744.id != null && e.pointerId !== rect744.id){   /* CAD-810：2本目の指＝描きかけを消す（拡大・移動の時に変な線を残さない） */
      try { if (rect744.el) rect744.el.remove(); } catch(x){} rect744.id = null; rect744.sp = null; rect744.el = null;
      if (rect744.stage === "aim"){ rect744.stage = rect744.org ? "set" : "idle"; if (rect744.org) mark813(rect744.org, ""); else { try { rect744.mk.remove(); } catch(x){} rect744.mk = null; } }
      else if (rect744.stage === "draw") rect744.stage = "set";
      hint813(); return; }
    if (!rect744 || !inPlan744(e) || rect744.id != null) return; e.stopPropagation(); e.preventDefault(); rect744.id = e.pointerId;
    if (rect744.stage === "set" && rect744.org){   /* ② なぞる：線は起点から */
      var o = fromPlan813(rect744.org); if (!o){ rect744.stage = "idle"; hint813(); return; }
      rect744.stage = "draw"; rect744.sp = [o, clamp812(e.clientX, e.clientY)];
      var g = document.createElementNS(NS, "g"), mk = function(w, op){ var pl = document.createElementNS(NS, "polyline"); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", "#2563B0"); pl.setAttribute("stroke-width", w); pl.setAttribute("stroke-opacity", op); pl.setAttribute("stroke-linejoin", "round"); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("vector-effect", "non-scaling-stroke"); g.appendChild(pl); return pl; };
      g._raw = mk("2", ".3"); g._st = mk("2.6", "1"); A.ov.insertBefore(g, rect744.mk || null); rect744.el = g; hint813(); drawLine813(); return; }
    /* ① 起点：押したまま指をずらす */
    rect744.stage = "aim"; rect744.t0 = Date.now(); rect744.d0 = [e.clientX, e.clientY]; rect744.mv = 0; rect744.sp = null;
    var rp1101 = roomPoly812(e.clientX, e.clientY);
    if (!rp1101){ rect744.id = null; rect744.stage = "idle"; say("床は部屋の中にだけ置けます。部屋の中から、なぞり始めてください"); return; }   /* CAD-1101（翔伍 12/14 家の外に緑の枠ができて消えない）：部屋の外では始めない */
    rect744.poly = face813(rp1101);
    var sn = snap813(e.clientX, e.clientY); rect744.aim = sn ? sn.q : null; if (sn) mark813(sn.q, sn.k); hint813(sn && sn.k);
  }
  function drawLine813(){ var r = rect744; if (!r || !r.el || !r.sp) return; var NZ = window.NAZORU794, sp = r.sp;
    var mm = function(a){ return a.map(function(c){ var q = toPlan(c[0], c[1]); return q ? q[0].toFixed(0) + "," + q[1].toFixed(0) : ""; }).join(" "); };
    r.el._raw.setAttribute("points", mm(sp)); r.el._st.setAttribute("points", mm(NZ ? NZ.straight(sp) : sp)); }
  function rMove744(e){ if (!rect744 || rect744.id !== e.pointerId) return; e.stopPropagation(); e.preventDefault();
    if (rect744.stage === "aim"){ rect744.mv = Math.max(rect744.mv, Math.hypot(e.clientX - rect744.d0[0], e.clientY - rect744.d0[1])); var sn = snap813(e.clientX, e.clientY); if (!sn) return; rect744.aim = sn.q; if (rect744.mk && rect744.mk._k !== sn.k) hint813(sn.k); mark813(sn.q, sn.k); return; }
    if (rect744.stage !== "draw" || !rect744.sp) return;
    var sp = rect744.sp, p = clamp812(e.clientX, e.clientY), NZ = window.NAZORU794;
    var plen = 0; for (var q = 1; q < sp.length; q++) plen += Math.hypot(sp[q][0] - sp[q - 1][0], sp[q][1] - sp[q - 1][1]);
    var near = plen > 80 && Math.hypot(p[0] - sp[0][0], p[1] - sp[0][1]) < 24;
    if (near || !(NZ && NZ.backUp(sp, p, { noCross: true }))){ var l = sp[sp.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) sp.push(p); } if (near !== !!rect744.near){ rect744.near = near; hint813(near ? "ここで離すと決まります" : ""); mark813(rect744.org, near ? "閉じる" : ""); }
    drawLine813(); }
  function rUp744(e){
    if (!rect744 || rect744.id !== e.pointerId) return; e.stopPropagation(); e.preventDefault();
    var fk = rect744.fk, nm = rect744.nm, NZ = window.NAZORU794, armed = !!rect744.armed;
    if (rect744.stage === "aim"){ rect744.id = null;
      if (armed && Date.now() - rect744.t0 < 350 && rect744.mv < 14 && !rect744.org){ var d0 = rect744.d0; stopRect744(); tap810(d0, fk, nm); return; }   /* CAD-810：素早いトン＝部屋ぜんぶ */
      if (!rect744.aim){ rect744.stage = "idle"; hint813(); return; }
      rect744.org = rect744.aim; rect744.stage = "set"; mark813(rect744.org, ""); hint813(); return; }
    if (rect744.stage !== "draw"){ rect744.id = null; return; }
    var sp = rect744.sp || [], keep = { q: rect744.org, poly: rect744.poly };
    stopRect744();
    if (sp.length < 4 || !NZ){ say("起点から、ぐるっと囲むようになぞってください"); startRect744(fk, nm, null, keep); return; }
    var V = NZ.straight(sp.concat([sp[0]])).map(function(c){ return toPlan(c[0], c[1]); }).filter(Boolean), raw = sp.map(function(c){ return toPlan(c[0], c[1]); }).filter(Boolean);
    var sh = shape795(V, raw);
    if (!sh){ say("囲みが小さいか、閉じていません。起点からもう一度なぞってください"); startRect744(fk, nm, null, keep); return; }
    if (sh.rects.length > 1){ putMany795(sh.rects, fk, nm); return; }
    var rc = sh.rects[0];
    if (rc.x1 - rc.x0 < 100 || rc.y1 - rc.y0 < 100){ say("囲みが小さいか、閉じていません。起点からもう一度なぞってください"); startRect744(fk, nm, null, keep); return; }
    pendCut795 = null; adjRect744(rc, fk, nm);   /* CAD-813：角は直角で置く。R・斜めは部屋の［角の形］で後から */
  }
  var pendCut795 = null, CN795 = { tl: "左上", tr: "右上", br: "右下", bl: "左下" };
  /* なぞった形（直線に直した角の点 V・元の点 raw。mm）→ 四角（1つか、L字なら分けて）と角の形 */
  function shape795(V, raw){
    if (V.length < 4) return null;
    var ORI = function(dx, dy){ var a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI), t = Math.min(a, 180 - a); return t < 32 ? "H" : t > 58 ? "V" : "D";   /* CAD-865（翔伍 12/1「斜め対応で描きにくい」）：縦横に寄せる範囲を広げ、斜めは45°前後をはっきり引いた時だけ */ }, R10 = function(v){ return Math.round(v / 10) * 10; };
    var xs = V.map(function(p){ return p[0]; }), ys = V.map(function(p){ return p[1]; }), B = { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) }, W = B.x1 - B.x0, H = B.y1 - B.y0;
    if (W < 100 || H < 100) return null;
    var segs = [], i; for (i = 0; i < V.length - 1; i++){ var a = V[i], b = V[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 40) continue; segs.push({ a: a, b: b, o: ORI(b[0] - a[0], b[1] - a[1]), len: len }); }
    var nAx = 0, prev = ""; segs.forEach(function(sg){ if (sg.o !== "D" && sg.o !== prev) nAx++; prev = sg.o === "D" ? prev : sg.o; });
    /* 角の斜め・R：四角の角の近くの斜めの線（まとめて）。元の線が弦から大きくふくらんでいれば R */
    var cuts = {}, CK = { tl: [B.x0, B.y0], tr: [B.x1, B.y0], br: [B.x1, B.y1], bl: [B.x0, B.y1] }, near = {};
    segs.forEach(function(sg){ if (sg.o !== "D") return; var m = [(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2], best = null, bd = 1e9; Object.keys(CK).forEach(function(k){ var d = Math.hypot(m[0] - CK[k][0], m[1] - CK[k][1]); if (d < bd){ bd = d; best = k; } }); (near[best] = near[best] || []).push(sg); });
    Object.keys(near).forEach(function(k){
      var L = near[k], P = []; L.forEach(function(sg){ P.push(sg.a, sg.b); }); var c = CK[k], dx = 0, dy = 0; P.forEach(function(p){ dx = Math.max(dx, Math.abs(p[0] - c[0])); dy = Math.max(dy, Math.abs(p[1] - c[1])); });
      var leg = (dx + dy) / 2; if (leg < 120 || leg > Math.min(W, H) * .5) return;
      var p0 = [c[0] + (k[1] === "l" ? leg : -leg), c[1]], p1 = [c[0], c[1] + (k[0] === "t" ? leg : -leg)], cl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, dev = 0;
      raw.forEach(function(p){ if (Math.abs(p[0] - c[0]) > leg * 1.1 || Math.abs(p[1] - c[1]) > leg * 1.1) return; var d = Math.abs((p1[0] - p0[0]) * (p0[1] - p[1]) - (p0[0] - p[0]) * (p1[1] - p0[1])) / cl; var side = ((p[0] - c[0]) * (k[1] === "l" ? 1 : -1) + (p[1] - c[1]) * (k[0] === "t" ? 1 : -1)) > leg ? 1 : 0; if (side) dev = Math.max(dev, d); });
      var isR = L.length > 1 || dev > cl * .1;
      cuts[k] = isR ? { t: "r", v: Math.round(leg / 50) * 50 } : { t: "c", v: R10(leg) };
    });
    if (nAx <= 4) return { rects: [{ x0: R10(B.x0), y0: R10(B.y0), x1: R10(B.x1), y1: R10(B.y1) }], cuts: cuts };
    /* L字など：横の線の高さで帯に切り、帯ごとに中の区間を四角にする（縦にそろう四角はまとめる） */
    var hy = []; segs.forEach(function(sg){ if (sg.o === "H"){ var y = R10((sg.a[1] + sg.b[1]) / 2); if (!hy.some(function(v){ return Math.abs(v - y) < 60; })) hy.push(y); } }); hy.sort(function(p, q){ return p - q; });
    if (hy.length < 2) return { rects: [{ x0: R10(B.x0), y0: R10(B.y0), x1: R10(B.x1), y1: R10(B.y1) }], cuts: {} };
    var poly = V, rects = [];
    for (i = 0; i < hy.length - 1; i++){
      var ym = (hy[i] + hy[i + 1]) / 2, X = [], j;
      for (j = 0; j < poly.length - 1; j++){ var a2 = poly[j], b2 = poly[j + 1]; if ((a2[1] > ym) !== (b2[1] > ym)) X.push(a2[0] + (ym - a2[1]) * (b2[0] - a2[0]) / (b2[1] - a2[1])); }
      X.sort(function(p, q){ return p - q; });
      for (j = 0; j + 1 < X.length; j += 2){ var r = { x0: R10(X[j]), x1: R10(X[j + 1]), y0: hy[i], y1: hy[i + 1] }; if (r.x1 - r.x0 < 100) continue; var up = rects.filter(function(q){ return Math.abs(q.x0 - r.x0) < 30 && Math.abs(q.x1 - r.x1) < 30 && Math.abs(q.y1 - r.y0) < 30; })[0]; if (up) up.y1 = r.y1; else rects.push(r); }
    }
    return rects.length ? { rects: rects, cuts: {} } : null;
  }
  /* 角ごとに「R400 にしますか？」（R・斜め・角）。iPhone の確認と同じく、1つずつ聞く */
  function askCut795(all, keys, got, done){
    if (!keys.length){ done(got); return; }
    var k = keys[0], c = all[k], bar = document.createElement("div"); bar.id = "k3RectBar";
    bar.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 4px 14px rgba(0,0,0,.12)";
    bar.innerHTML = "<div style='width:100%;font-size:14px;font-weight:800'>" + CN795[k] + "の角を " + (c.t === "r" ? "R" + c.v : "斜め " + c.v) + " にしますか？</div>";
    var B2 = "flex:1 1 0;min-height:44px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:15px;font-weight:800";
    var mk = function(t, fn, main){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = B2 + (main ? ";background:#2563B0;color:#fff;border-color:#2563B0" : ""); b.onclick = function(){ bar.remove(); fn(); }; bar.appendChild(b); };
    var next = function(){ askCut795(all, keys.slice(1), got, done); };
    mk(c.t === "r" ? "R" + c.v : "斜め " + c.v, function(){ got[k] = c; next(); }, true);
    mk(c.t === "r" ? "斜めにする" : "Rにする", function(){ got[k] = { t: c.t === "r" ? "c" : "r", v: c.v }; next(); });
    mk("角（直角）", next);
    A.mid.appendChild(bar);
  }
  function putMany795(rects, fk, nm){
    if (!HB || typeof HB.__pushFloor !== "function"){ say("この画面では床の範囲を置けません"); return; }
    try { pushUndo(); rects.forEach(function(rc){ if (rc.x1 - rc.x0 < 200 || rc.y1 - rc.y0 < 200) return; HB.__pushFloor(rc, fk); var last = (S.tatami || [])[S.tatami.length - 1]; if (last) last.part = 1; }); try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} } catch(e){ warn("床の一部分（なぞる）", e); say("置けませんでした"); return; }
    redraw744(); say(nm + "にしました（なぞった形を四角" + rects.length + "つに分けて置きました。戻すで戻せます）"); rearm810();
  }
  /* CAD-755：同じ材が続くなら1つに（翔伍 23:47）。並んで四角になる時だけ記録をまとめる。ならない時は別々のまま（立体は同じ材・同じ部屋なら継ぎ目が見えない） */
  function merge755(rec, same){
    if (!rec || !Array.isArray(same) || !same.length) return;
    var md = null; try { md = MADO.read(); } catch(e){}
    same.forEach(function(id){
      var o = null; (S.tatami || []).forEach(function(q){ if (q && q !== rec && (q.nid === id)) o = q; }); if (!o || o.fk !== rec.fk) return;
      var a = rec, sameY = Math.abs(a.y0 - o.y0) < 6 && Math.abs(a.y1 - o.y1) < 6, sameX = Math.abs(a.x0 - o.x0) < 6 && Math.abs(a.x1 - o.x1) < 6;
      var touchX = Math.abs(a.x1 - o.x0) < 6 || Math.abs(o.x1 - a.x0) < 6 || (a.x0 < o.x1 && o.x0 < a.x1), touchY = Math.abs(a.y1 - o.y0) < 6 || Math.abs(o.y1 - a.y0) < 6 || (a.y0 < o.y1 && o.y0 < a.y1);
      if ((sameY && touchX) || (sameX && touchY)){ o.x0 = Math.min(o.x0, a.x0); o.y0 = Math.min(o.y0, a.y0); o.x1 = Math.max(o.x1, a.x1); o.y1 = Math.max(o.y1, a.y1); o.part = 1; var k = S.tatami.indexOf(rec); if (k >= 0) S.tatami.splice(k, 1); rec = o; }
    });
    redraw744();
  }
  /* CAD-755：仕切りの無い所で終わる時は、見切りを入れるか聞く（翔伍 23:47）。入れる時は記録に mk・mkLen、見積に見切り材の行 */
  function askMikiri755(rec, len){
    if (!rec) return;
    sheet744("見切りを入れますか？", "仕切りの無い所で終わっています（約" + Math.round(len).toLocaleString("ja-JP") + "mm）。床の材が変わる所に見切り材を入れると、見積に入ります", [{ id: 0, title: "", btns: [
      { t: "入れる", sub: "見切り材 約" + Math.max(1, Math.ceil(len / 1800 * 1.1)) + "本（1.8m・余裕込み）", fn: function(){ $("modal").hidden = true; try { pushUndo(); rec.mk = 1; rec.mkLen = Math.round(len); } catch(e){} redraw744(); say("見切りを入れました（見積に入ります）"); } },
      { t: "入れない", fn: function(){ $("modal").hidden = true; try { delete rec.mk; delete rec.mkLen; save(); } catch(e){} } }
    ] }], null);
  }
  /* 立体から：床の一部分（触った点 pt を真ん中に、大きさを選ぶ） */
  /* CAD-1162：床の一部分（立体で起点を決めて引っ張る）。床の1画面（FP1162）からも呼ぶ */
  function part3d744(pt, fk, nm, spec943){
      if (window.RITTAI && typeof RITTAI.rect === "function"){   /* CAD-755：Fable の「引っ張って決める」道具（翔伍 23:47） */
        $("modal").hidden = true;
        RITTAI.rect({ kind: "floor", x: pt[0], y: pt[1], name: nm, fk: fk }, function(r){ if (!r) return; var R = function(v){ return Math.round(v / 5) * 5; };
          var rc5 = { x0: R(r.x0), y0: R(r.y0), x1: R(r.x1), y1: R(r.y1) };
          if (!putRect744(rc5, fk, nm)) return;
          var rec = null; for (var q = (S.tatami || []).length - 1; q >= 0; q--){ var tq = S.tatami[q]; if (tq && tq.part && Math.abs(tq.x0 - rc5.x0) <= 230 && Math.abs(tq.y0 - rc5.y0) <= 230 && Math.abs(tq.x1 - rc5.x1) <= 230 && Math.abs(tq.y1 - rc5.y1) <= 230){ rec = tq; break; } }   /* CAD-758：分け直しで切れ端が後ろに足される事がある（Fable の指摘）。置いた四角と同じ座標の記録を探す。CAD-1077：壁の面で置いた辺は壁の芯まで広がるので、各辺 230 までのずれは同じ物とみる */
          if (!rec) return; if (spec943 && window.FL888 && FL888.specRec){ FL888.specRec(rec, spec943); try { save(); } catch(e){} redraw744(); }   /* CAD-943：選んだ色・商品・高さを、その範囲に */
          merge755(rec, r.same); if (r.openLen > 0 && !r.sameBase) askMikiri755(rec, r.openLen); });
        return;
      }
      size3d744(pt, fk, nm, { w: 1820, d: 910 });
  }
  function finFloor3d(pt, roomName){
    if (window.FP1162 && FP1162.open && FP1162.open(pt, roomName, { ctx: "3d" })) return;   /* CAD-1162：床の1画面（翔伍 12/16 OK） */
    /* CAD-1157（翔伍 12/16「なんでこの部屋全部がないの？施工側お客さん側ならどうしたいか意識してつくりかえて」）
       リフォームでは［この部屋の床をぜんぶ］が出ていなかった（触った所だけ）。床を変えたい時いちばん多いのは「この部屋ぜんぶ」、
       次が「同じ床の部屋をそろえて」（LDK・ホール・廊下を同じフローリングに）、部分は「キッチンの足元だけCF」など。
       並び：ぜんぶ → まとめて → 一部分。上に今の床を出す（職人は今の仕様を確かめ、お客さんは何が入っているか分かる） */
    var rows = [{ id: 0, title: "どこを変える", btns: [] }], rm0 = null; try { rm0 = roomAt(pt[0], pt[1]); } catch(e){}
    /* CAD-943（L6）：種類は平面図の［床］と同じ絵の選び方（FL888.pick）。無い時は今までの文字の一覧 */
    var kindSheet744 = function(fn, hint){ if (window.FL888 && typeof FL888.pick === "function"){ $("modal").hidden = true; FL888.pick(function(d, spec){ fn(d.fk, FL888.nm(d.fk), spec, d); }, hint); } else KS744(function(fk, nm){ fn(fk, nm, null, null); }); };
    var fkAt = function(p){ var L = S.tatami || [], i, o; for (i = L.length - 1; i >= 0; i--){ o = L[i]; if (o && !o.rm && o.fk && o.fk !== "flAge" && p[0] >= o.x0 && p[0] <= o.x1 && p[1] >= o.y0 && p[1] <= o.y1) return o.fk; } return null; };
    var fk0 = isRf() ? null : fkAt(pt), nm0 = fk0 && window.FL888 && FL888.nm ? FL888.nm(fk0) : "";
    var wholeZo = function(fk, nm, spec943, d943, p, rn){ if (d943 && window.FL888 && FL888.wholeAt && FL888.wholeAt([p[0], p[1]], d943, spec943)) return true; var arm0 = HB.__floorArm; try { pushUndo(); HB.__floorArm = fk; HB.__ltSeg50([p[0], p[1]]); } catch(e){ warn("床ぜんぶ", e); } HB.__floorArm = arm0; return true; };
    if (isRf() && rm0 && typeof roomFinSheet === "function") rows[0].btns.push({ t: "この部屋の床をぜんぶ", sub: "張り替え・重ね張り・床の材", fn: function(){ $("modal").hidden = true; roomFinSheet(rm0); } });
    else if (HB && typeof HB.__ltSeg50 === "function") rows[0].btns.push({ t: "この部屋の床をぜんぶ", sub: nm0 ? "今の" + nm0 + "から替える" : "", fn: function(){ kindSheet744(function(fk, nm, spec943, d943){ $("modal").hidden = true; wholeZo(fk, nm, spec943, d943, pt); redraw744(); say((roomName ? roomName + "の床を" : "床を") + nm + "にしました（戻すで戻せます）"); }); } });
    /* 同じ床の部屋をまとめて（新築・増築）：今この部屋と同じ床の部屋（畳・CF の部屋は、ちがう床なので入らない） */
    var sibs = [];
    if (!isRf() && fk0 && rm0 && window.FL888 && FL888.pick && FL888.wholeAt){ try { (roomsCalc().rooms || []).forEach(function(q){ if (q && q !== rm0 && q.p && fkAt(q.p) === fk0) sibs.push(q); }); } catch(e){ sibs = []; } }
    if (sibs.length) rows[0].btns.push({ t: "同じ床の部屋もまとめて（" + (sibs.length + 1) + "部屋）", sub: [rm0].concat(sibs).map(function(q){ try { return roomNm(q) || "部屋"; } catch(e){ return "部屋"; } }).join("・") + "（今：" + nm0 + "）", fn: function(){ kindSheet744(function(fk, nm, spec943, d943){ $("modal").hidden = true; var n = 0;
        if (wholeZo(fk, nm, spec943, d943, pt)) n++; sibs.forEach(function(q){ if (FL888.wholeAt([q.p[0], q.p[1]], d943, spec943)) n++; });
        redraw744(); say(n + "部屋の床を" + nm + "にしました（戻すは1部屋ずつ戻ります）"); }); } });
    rows[0].btns.push({ t: "触った所だけ（一部分）", sub: (window.RITTAI && RITTAI.rect) ? "起点を決めて、指で引っ張って広げる" : "大きさを選んで、触った所を真ん中に", fn: function(){ kindSheet744(function(fk, nm, spec943){ part3d744(pt, fk, nm, spec943); }, "選んだら、立体で起点を決めて、指で引っ張って四角に広げます。"); } });
    sheet744((roomName ? roomName + "の" : "") + "床の仕上げ", nm0 ? "今の床：" + nm0 : "", rows, null);
  }
  function size3d744(pt, fk, nm, cur){
    var W = [910, 1820, 2730, 3640], D = [600, 910, 1820, 2730];
    var pad = function(key, title){ if (typeof openPad !== "function") return; $("modal").hidden = true; openPad({ title: title + "（mm）", unit: "mm", value: cur[key], done: function(v){ if (v > 0) cur[key] = Math.round(v); size3d744(pt, fk, nm, cur); } }); };
    sheet744(nm + "の大きさ", "触った所を真ん中に置きます。平面図では、指で四角に囲んでも置けます", [
      { id: 0, title: "横（東西）", btns: W.map(function(v){ return { t: v.toLocaleString("ja-JP"), on: v === cur.w, fn: function(){ cur.w = v; size3d744(pt, fk, nm, cur); } }; }).concat([{ t: W.indexOf(cur.w) < 0 ? cur.w.toLocaleString("ja-JP") + "（数字）" : "数字で", on: W.indexOf(cur.w) < 0, fn: function(){ pad("w", "横"); } }]) },
      { id: 1, title: "縦（南北）", btns: D.map(function(v){ return { t: v.toLocaleString("ja-JP"), on: v === cur.d, fn: function(){ cur.d = v; size3d744(pt, fk, nm, cur); } }; }).concat([{ t: D.indexOf(cur.d) < 0 ? cur.d.toLocaleString("ja-JP") + "（数字）" : "数字で", on: D.indexOf(cur.d) < 0, fn: function(){ pad("d", "縦"); } }]) }
    ], { t: "ここに置く", fn: function(){ $("modal").hidden = true; var R = function(v){ return Math.round(v / 10) * 10; }; var rc = { x0: R(pt[0] - cur.w / 2), y0: R(pt[1] - cur.d / 2), x1: R(pt[0] + cur.w / 2), y1: R(pt[1] + cur.d / 2) }, ib = inner744(rc); if (ib){ var w0 = rc.x1 - rc.x0, d0 = rc.y1 - rc.y0; if (rc.x0 < ib.x0){ rc.x0 = ib.x0; rc.x1 = rc.x0 + w0; } if (rc.x1 > ib.x1){ rc.x1 = ib.x1; rc.x0 = Math.max(ib.x0, rc.x1 - w0); } if (rc.y0 < ib.y0){ rc.y0 = ib.y0; rc.y1 = rc.y0 + d0; } if (rc.y1 > ib.y1){ rc.y1 = ib.y1; rc.y0 = Math.max(ib.y0, rc.y1 - d0); } snap744(rc, ib); } putRect744(rc, fk, nm); } });   /* 部屋からはみ出さない・壁ぎわへ寄せる */
  }
  /* ===== CAD-855：ドア・窓の幅を端の丸で変える（間仕切りと同じ操作）=====
     ・ドア・窓を選ぶと両端に丸。丸を押す＝その端を選ぶ（十字で幅が変わる）／もう一度押す＝全体を動かすに戻る
     ・丸を引っぱる＝その端だけ伸び縮み（5mmきざみ。隣のドア・窓と壁の端で止まる） */
  var selSE855 = null, MINW855 = 200;
  function sEnds855(sa){
    if (!sa || !sa.host || typeof hostSeg !== "function") return null; var sg = hostSeg(sa.host); if (!sg) return null;
    var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L], p = +sa.pos || 0, w = +sa.w || 0;
    return { sg: sg, L: L, u: u, p1: [sg[0][0] + u[0] * p, sg[0][1] + u[1] * p], p2: [sg[0][0] + u[0] * (p + w), sg[0][1] + u[1] * (p + w)] };
  }
  function lim855(sa, E){   /* 動ける範囲（壁の端・隣のドア窓） */
    var M = 105, lo = Math.min(M, +sa.pos || 0), hi = Math.max(E.L - M, (+sa.pos || 0) + (+sa.w || 0)), same = function(a, b){   /* 壁の端は柱（105）があるので、そこまで */ return a && b && a.t === b.t && a.i === b.i; };
    (S.sashes || []).forEach(function(o){ if (o === sa || !o.drawn || !same(o.host, sa.host)) return; var a = +o.pos || 0, b = a + (+o.w || 0);
      if (b <= (+sa.pos || 0) + 1) lo = Math.max(lo, b); else if (a >= (+sa.pos || 0) + (+sa.w || 0) - 1) hi = Math.min(hi, a); });
    return [lo, hi];
  }
  function want855(sa, k, t){   /* 端 k を壁の上の t(mm) へ。返り値 {pos, w} */
    var E = sEnds855(sa); if (!E) return null; var R = lim855(sa, E), p = +sa.pos || 0, e2 = p + (+sa.w || 0);
    if (k === "1"){ var np = Math.max(R[0], Math.min(e2 - MINW855, t)); return { pos: Math.round(np), w: Math.round(e2 - np) }; }
    var ne = Math.min(R[1], Math.max(p + MINW855, t)); return { pos: Math.round(p), w: Math.round(ne - p) };
  }
  function apply855(sa, v){
    if (!sa || !v || (v.pos === Math.round(+sa.pos || 0) && v.w === Math.round(+sa.w || 0))) return "これ以上は広げられません（壁の端の柱か、隣のドア・窓に当たります）";
    var p0 = sa.pos, w0 = sa.w, c0 = sa.cat705, K = window.KAKU2;
    try { pushUndo(); sa.pos = v.pos; sa.w = v.w; if (sa.cat705) delete sa.cat705; save(); } catch(e){ return "変えられませんでした"; }
    try { if (K && K.clashOf && sa.nid){ var cl = K.clashOf(sa.nid); if (cl){ sa.pos = p0; sa.w = w0; if (c0) sa.cat705 = c0; save(); return K.clashMsg ? K.clashMsg(cl) : "ここには広げられません"; } } } catch(e){}
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    say("幅 " + v.w.toLocaleString("ja-JP") + "mm にしました" + (c0 ? "（カタログの品は選び直してください）" : "") + "（戻すで戻せます）"); return "";
  }
  function sh855(){   /* 両端の丸 */
    try { if (!A) return; A.ov.querySelectorAll(".k855h").forEach(function(e){ e.remove(); });
      var sa = sashObj; if (!sa || !sashBar || !sashBar.isConnected) return; var E = sEnds855(sa); if (!E) return;
      var s = plan(), m = s && s.getScreenCTM(), k = (m && m.a) ? 1 / Math.abs(m.a) : 1;
      [["1", E.p1], ["2", E.p2]].forEach(function(z){ var on = selSE855 === z[0], c = document.createElementNS(NS, "circle"); c.setAttribute("class", "k855h"); c.setAttribute("cx", z[1][0]); c.setAttribute("cy", z[1][1]); c.setAttribute("r", ((on ? 7.5 : 5) * k).toFixed(2)); c.setAttribute("fill", on ? "#2563B0" : "#fff"); c.setAttribute("stroke", "#2563B0"); c.setAttribute("stroke-width", "2"); c.setAttribute("vector-effect", "non-scaling-stroke"); c.style.pointerEvents = "none"; A.ov.appendChild(c); });
    } catch(e){}
  }
  var oS855 = openSash; openSash = function(i){ var s0 = sashObj, r = oS855.apply(this, arguments); if (sashObj !== s0) selSE855 = null; if (r && r.ok === false) return r; setTimeout(function(){ sh855(); try { var cp = sashBar && sashBar.querySelector(".p847cap"); if (cp && selSE855) cp.textContent = "幅を変える"; } catch(e){} }, 0); return r; };
  var cS855 = closeSash; closeSash = function(){ selSE855 = null; try { if (A) A.ov.querySelectorAll(".k855h,#k855pv").forEach(function(e){ e.remove(); }); } catch(e){} return cS855.apply(this, arguments); };
  function sEndHit855(e){
    var sa = sashObj; if (!sa || !sashBar || !sashBar.isConnected || !A || !A.ov.querySelector(".k855h")) return null; var E = sEnds855(sa); if (!E) return null;
    var a = scr780(E.p1), b = scr780(E.p2), da = a ? Math.hypot(e.clientX - a[0], e.clientY - a[1]) : 1e9, db = b ? Math.hypot(e.clientX - b[0], e.clientY - b[1]) : 1e9;
    return Math.min(da, db) < 20 ? { t: "send", k: da <= db ? "1" : "2" } : null;
  }
  var m855 = hMove780; hMove780 = function(e){
    if (!hdrag780 || hdrag780.t !== "send") return m855.apply(this, arguments);
    var P = toPlan(e.clientX, e.clientY), sa = sashObj, E = sEnds855(sa); if (!P || !E) return;
    var t = Math.round(((P[0] - E.sg[0][0]) * E.u[0] + (P[1] - E.sg[0][1]) * E.u[1]) / 5) * 5, v = want855(sa, hdrag780.k, t); if (!v) return; hdrag780.v = v;
    var l = A.ov.querySelector("#k855pv"); if (!l){ l = document.createElementNS(NS, "line"); l.id = "k855pv"; l.setAttribute("stroke", "#2563B0"); l.setAttribute("stroke-width", "6"); l.setAttribute("stroke-opacity", ".5"); l.setAttribute("vector-effect", "non-scaling-stroke"); l.style.pointerEvents = "none"; A.ov.appendChild(l); }
    l.setAttribute("x1", E.sg[0][0] + E.u[0] * v.pos); l.setAttribute("y1", E.sg[0][1] + E.u[1] * v.pos); l.setAttribute("x2", E.sg[0][0] + E.u[0] * (v.pos + v.w)); l.setAttribute("y2", E.sg[0][1] + E.u[1] * (v.pos + v.w));
    say("幅 " + v.w.toLocaleString("ja-JP") + "mm");
  };
  var u855 = hUp780; hUp780 = function(ok){
    var d = hdrag780; if (!d || d.t !== "send") return u855.apply(this, arguments);
    hdrag780 = null; try { var l = A.ov.querySelector("#k855pv"); if (l) l.remove(); } catch(e){}
    var sa = sashObj, si = (S.sashes || []).indexOf(sa); if (!ok || !sa) return;
    if (!d.v){ selSE855 = selSE855 === d.k ? null : d.k; say(selSE855 ? (selSE855 === "1" ? "片方" : "もう片方") + "の端を選びました。十字で幅が変わります（もう一度押すと全体を動かす）" : "全体を動かすに戻しました"); }
    else { var why = apply855(sa, d.v); if (why) say(why); }
    setTimeout(function(){ if (si >= 0 && S.sashes[si] === sa) openSash(si); }, 0);
  };
  var sg855 = step847go; step847go = function(dx, dy){
    if (!(sel847 && sel847.k === "sash" && selSE855)) return sg855.apply(this, arguments);
    var sa = sashObj, E = sEnds855(sa), d = dir847(dx, dy); if (!E) return;
    var dot = d[0] * E.u[0] + d[1] * E.u[1]; if (Math.abs(dot) < .5){ say("幅は壁に沿って変わります"); return; }
    var st = (dot > 0 ? 1 : -1) * step847, cur = selSE855 === "1" ? (+sa.pos || 0) : (+sa.pos || 0) + (+sa.w || 0), why = apply855(sa, want855(sa, selSE855, cur + st));
    if (why) say(why); var si = (S.sashes || []).indexOf(sa); setTimeout(function(){ if (sashObj === sa && si >= 0) openSash(si); }, 0);
  };
  /* ===== CAD-847：選んだ時のパネル（翔伍 12/1「このボタン使いやすい？初めての人が分かる？」）=====
     ・見出し2段：「この〇〇に付ける」［付ける］／「この〇〇を直す」。閉じると消すを分ける。［形］→［腰壁・垂れ壁］
     ・右に十字：選んだ物を画面で見た向きに動かす。真ん中で 10→91→455。押し続けると続けて動く
       壁の真ん中＝壁を動かす／端の丸を押す＝その端だけ伸び縮み。部屋・外壁＝緑の点（付ける所）
     ・寸法は図面の上に出す（数字を押すと数字で直せる）
     ・［付ける］＝並び。押す＝緑の点の所に付く／引っぱる＝離した所に付く（虫めがねで細かく） */
  var STEPS847 = [10, 91, 455], step847 = 10, sel847 = null, selEnd847 = null, DIM847 = [];
  try { var s0 = +localStorage.getItem("k847step"); if (STEPS847.indexOf(s0) >= 0) step847 = s0; } catch(e){}
  (function(){ if (document.getElementById("p847css")) return; var st = document.createElement("style"); st.id = "p847css";
    st.textContent = ".p847{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;width:100%}"
      + ".p847L{min-width:0;display:flex;flex-direction:column;gap:4px}.p847hd{display:flex;align-items:center;gap:6px}"
      + ".p847hd .t{flex:1 1 auto;min-width:0;font-size:14px;font-weight:800;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.p847hd .t small{font-weight:600;font-size:12px;color:var(--sub,#5B6673);margin-left:6px}"
      + ".p847lb{font-size:11px;font-weight:700;line-height:1.2;color:var(--sub,#5B6673);margin-top:1px}"
      + ".p847g{display:flex;flex-wrap:wrap;gap:5px}.p847g>button{flex:1 1 30%!important;min-width:0!important;min-height:38px!important;height:auto!important;padding:2px 6px!important;font-size:13px!important;line-height:1.15!important;white-space:normal!important;width:auto!important}"
      + ".p847g>button.p847del{color:#C62828!important;border-color:#F0B4B4!important}"
      + ".p847put{width:100%;min-height:38px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#F3F7FC;color:var(--ai,#2563B0);font:inherit;font-size:14.5px;font-weight:800}"
      + ".p847hint{font-size:12px;font-weight:700;color:#15803D;line-height:1.3}"
      + ".p847x{flex:0 0 auto;min-height:32px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)}"
      + ".p847pad{display:grid;grid-template-columns:repeat(3,36px);grid-template-rows:repeat(3,36px);gap:3px}"
      + ".p847pad button{width:36px;height:36px;padding:0;border-radius:10px;border:1px solid var(--line,#C9D3DE);background:#fff;font:inherit;font-size:17px;font-weight:900;color:var(--ink,#18202A);touch-action:none;-webkit-user-select:none;user-select:none}"
      + ".p847pad button.off{color:#C5CCD5!important;border-color:#E6EAF0!important}.p847pad .c{font-size:11px;line-height:1.05;background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)}"
      + ".p847cap{font-size:10.5px;font-weight:700;color:var(--sub,#5B6673);text-align:center;margin-top:2px;white-space:nowrap}"
      + ".p847tray{display:flex;flex-wrap:wrap;gap:5px}.p847tray button{flex:1 1 40%;min-width:0;min-height:40px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:10px;border:1px solid var(--ai,#2563B0)!important;background:#F3F7FC!important;color:var(--ai,#2563B0)!important;font:inherit;font-size:13.5px;font-weight:800;touch-action:none;-webkit-user-select:none;user-select:none}"
      + ".p847tray button.sub{border-color:var(--line,#DCE3EB)!important;background:#fff!important;color:var(--ink,#18202A)!important;touch-action:manipulation}"
      + "#p847ghost{position:fixed;left:0;top:0;z-index:2147483460;pointer-events:none;padding:6px 10px;border-radius:999px;background:var(--ai,#2563B0);color:#fff;font:800 13px/1 sans-serif;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.25)}"
      + "#p847lp{position:fixed;left:0;top:0;width:128px;height:128px;border-radius:50%;overflow:hidden;z-index:2147483450;pointer-events:none;background:#fff;border:3px solid #B8923F;box-shadow:0 4px 14px rgba(0,0,0,.3)}";
    document.head.appendChild(st); })();
  function txt847(b){ return String((b && b.textContent) || "").trim(); }
  /* 画面の向き（dx, dy＝-1/0/1）を図面の向き（mm）に。図面を回していても、押した矢印の向きに動く */
  function dir847(dx, dy){
    var s = plan(); if (!s) return [dx, dy]; var r = s.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var a = toPlan(cx, cy), b = toPlan(cx + dx * 50, cy + dy * 50); if (!a || !b) return [dx, dy];
    var vx = b[0] - a[0], vy = b[1] - a[1]; return Math.abs(vx) >= Math.abs(vy) ? [vx > 0 ? 1 : -1, 0] : [0, vy > 0 ? 1 : -1];
  }
  function endTouch847(q, k){
    var x = q["x" + k], y = q["y" + k], P = pts(), i;
    for (i = 0; i < P.length; i++){ if (segD(x, y, P[i], P[(i + 1) % P.length]) < 2) return true; }
    return (S.parts2D || []).some(function(r){ return r !== q && segD(x, y, [r.x1, r.y1], [r.x2, r.y2]) < 2; });
  }
  /* 十字を押した時：選んだ物を1歩 */
  function step847go(dx, dy){
    var d = dir847(dx, dy), st = step847, K = window.KAKU2, why = "";
    if (!sel847) return;
    if (sel847.k === "part"){
      var q = partObj; if (!q || !K){ return; } var h = Math.abs(q.y1 - q.y2) < 1, across = h ? d[1] : d[0], along = h ? d[0] : d[1];
      if (selEnd847){
        if (across){ why = "端は伸び縮みだけです（斜めの壁にはできません）"; }
        else { var ax = h ? "x" : "y", r = K.setPartEnd(q, selEnd847, q[ax + selEnd847] + along * st); if (!(r && r.ok) && !(r && r.why)) why = "そこまでは動かせません"; }
      } else if (across){ var r2 = K.movePartBy(q, across * st); if (!(r2 && r2.ok)) why = "そこへは動かせません（外壁を越える時は止まります）"; }
      else {
        if (endTouch847(q, "1") || endTouch847(q, "2")) why = "端がほかの壁に付いているので、この向きにはずらせません。端の丸を押すと、伸び縮みできます";
        else { var nq = { x1: q.x1 + (h ? along * st : 0), y1: q.y1 + (h ? 0 : along * st), x2: q.x2 + (h ? along * st : 0), y2: q.y2 + (h ? 0 : along * st) }, P = pts();
          if (!pip([nq.x1, nq.y1], P) || !pip([nq.x2, nq.y2], P)) why = "外壁の外へは動かせません";
          else { try { pushUndo(); q.x1 = nq.x1; q.y1 = nq.y1; q.x2 = nq.x2; q.y2 = nq.y2; save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ why = "動かせませんでした"; } } }
      }
      var j = partIdx(); setTimeout(function(){ if (partObj === q && j >= 0) openPart(j); }, 0);
    } else if (sel847.k === "thing"){
      var A2 = adjInfo();
      if (A2 && A2.fx && ((A2.hz && d[1]) || (!A2.hz && d[0]))) why = "壁に付いている物は、壁に沿ってだけ動きます（高さは［高さ］で）";
      else { var rr = nudge(d[0] * st, d[1] * st); if (!(rr && rr.ok)) why = "そこへは動かせません"; }
    } else if (sel847.k === "sash"){
      var sa = sashObj, sg = (sa && sa.host && typeof hostSeg === "function") ? hostSeg(sa.host) : null;
      if (!sg){ why = "動かせません"; }
      else { var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, ux = (sg[1][0] - sg[0][0]) / L, uy = (sg[1][1] - sg[0][1]) / L, dot = d[0] * ux + d[1] * uy;
        if (Math.abs(dot) < .5) why = "ドア・窓は壁に沿ってだけ動きます";
        else { var np = Math.max(0, Math.min(L - sa.w, Math.round((+sa.pos || 0) + (dot > 0 ? st : -st))));
          var same = function(a, b){ return a && b && a.t === b.t && a.i === b.i; }, hit = (S.sashes || []).some(function(o2){ return o2 !== sa && o2.drawn && same(o2.host, sa.host) && np < o2.pos + o2.w && np + sa.w > o2.pos; });
          if (np === Math.round(+sa.pos || 0)) why = "壁の端です"; else if (hit) why = "隣のドア・窓に重なります";
          else { var p0 = sa.pos; try { pushUndo(); sa.pos = np; save(); } catch(e){}
            try { if (K && K.clashOf && sa.nid){ var cl = K.clashOf(sa.nid); if (cl){ sa.pos = p0; save(); why = K.clashMsg ? K.clashMsg(cl) : "ここには動かせません"; } } } catch(e){}
            try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} } }
        var si = (S.sashes || []).indexOf(sa); setTimeout(function(){ if (sashObj === sa && si >= 0) openSash(si); }, 0); }
    } else if (sel847.k === "dot"){
      var D = window.__dot780; if (!D || !D.d) return;
      if (D.geo){ var g = D.geo, wx = g.b[0] - g.a[0], wy = g.b[1] - g.a[1], wl = Math.hypot(wx, wy) || 1; if (Math.abs(d[0] * wx / wl + d[1] * wy / wl) < .5){ say("緑の点は壁に沿って動きます"); return; } }
      dotSet780([D.d[0] + d[0] * st, D.d[1] + d[1] * st]); dotDraw780(); dotInfo780(); setTimeout(dim847, 0);
    }
    if (why) say(why);
  }
  var REP847 = 0;
  function rep847stop(){ clearTimeout(REP847); REP847 = 0; }
  ["pointerup", "pointercancel", "blur"].forEach(function(t){ window.addEventListener(t, rep847stop, true); });
  function pad847(bar, kind){
    var w = document.createElement("div"), pad = document.createElement("div"); pad.className = "p847pad";
    var off = function(dx, dy){   /* 動かない向きは薄く（押すと理由を出す） */
      if (kind === "part"){ var q = partObj; if (!q) return false; var h = Math.abs(q.y1 - q.y2) < 1, d = dir847(dx, dy), across = h ? d[1] : d[0]; return selEnd847 ? !!across : (!across && (endTouch847(q, "1") || endTouch847(q, "2"))); }
      if (kind === "thing"){ var A2 = adjInfo(); if (A2 && A2.fx){ var d2 = dir847(dx, dy); return A2.hz ? !!d2[1] : !!d2[0]; } return false; }
      if (kind === "sash"){ var sa = sashObj, sg = (sa && sa.host && typeof hostSeg === "function") ? hostSeg(sa.host) : null; if (!sg) return true; var d3 = dir847(dx, dy), L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1; return Math.abs(d3[0] * (sg[1][0] - sg[0][0]) / L + d3[1] * (sg[1][1] - sg[0][1]) / L) < .5; }
      if (kind === "dot"){ var D = window.__dot780; if (D && D.geo){ var g = D.geo, d4 = dir847(dx, dy), wl = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1; return Math.abs(d4[0] * (g.b[0] - g.a[0]) / wl + d4[1] * (g.b[1] - g.a[1]) / wl) < .5; } }
      return false;
    };
    [[0, 0, ""], [0, -1, "▲"], [0, 0, ""], [-1, 0, "◀"], [0, 0, "c"], [1, 0, "▶"], [0, 0, ""], [0, 1, "▼"], [0, 0, ""]].forEach(function(a){
      if (!a[2]){ pad.appendChild(document.createElement("span")); return; }
      var b = document.createElement("button"); b.type = "button";
      if (a[2] === "c"){ b.className = "c"; b.innerHTML = step847 + "<br>mm"; b.setAttribute("aria-label", "1回に動く長さ");
        b.onclick = function(){ step847 = STEPS847[(STEPS847.indexOf(step847) + 1) % STEPS847.length]; try { localStorage.setItem("k847step", step847); } catch(e){} b.innerHTML = step847 + "<br>mm"; say("1回に " + step847 + "mm ずつ動きます"); };
        pad.appendChild(b); return; }
      b.textContent = a[2]; if (off(a[0], a[1])) b.className = "off";
      b.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); rep847stop(); var n = 0; step847go(a[0], a[1]);   /* 押し続け：パネルは1歩ごとに描き直すので、繰り返しは外で持つ（指を離したらどこでも止まる） */
        var rep = function(){ n++; step847go(a[0], a[1]); REP847 = setTimeout(rep, n > 8 ? 60 : 130); }; REP847 = setTimeout(rep, 420); });
      b.addEventListener("click", function(e){ e.preventDefault(); });
      pad.appendChild(b);
    });
    w.appendChild(pad);
    var cap = document.createElement("div"); cap.className = "p847cap"; cap.textContent = kind === "part" ? (selEnd847 ? "端を伸び縮み" : "壁を動かす") : kind === "dot" ? "緑の点を動かす" : "動かす"; w.appendChild(cap);
    return w;
  }
  /* ［付ける］の並び：押す＝緑の点の所／引っぱる＝離した所 */
  function tray847(bar, kd, back){
    var L = bar.querySelector(".p847L"); if (!L || !kd) return;
    var keepHd = L.querySelector(".p847hd"); while (L.lastChild && L.lastChild !== keepHd) L.removeChild(L.lastChild);
    var lb = document.createElement("div"); lb.className = "p847lb"; lb.textContent = "押すと緑の点の所に付きます。引っぱると、離した所に付きます"; L.appendChild(lb);
    var t = document.createElement("div"); t.className = "p847tray"; L.appendChild(t);
    var mkI = function(it, label){ var b = document.createElement("button"); b.type = "button"; b.textContent = label; if (window.KOHO && KOHO.deco) KOHO.deco(b, it, label); drag847(b, it, kd); t.appendChild(b); };   /* CAD-1173：絵付き */
    (kd.top || []).forEach(function(it){ mkI(it, it[2].replace(/（.*?）/g, "")); });
    var sub = function(label, fn){ var b = document.createElement("button"); b.type = "button"; b.className = "sub"; b.textContent = label; b.onclick = fn; t.appendChild(b); };
    if (kd.wk && window.KAKU2 && KAKU2.choose) sub("ドア・窓", function(){ var D = window.__dot780, pp = (D && D.p) ? D.p.slice() : kd.p; window.__dot780 = null; closeAllBars(); KAKU2.choose({ where: kd.wk, room: kd.nm, p: pp }); });
    sub("ほか", function(){ var D = window.__dot780; moreSheet(kd.where, (D && D.p) ? D.p : kd.p, (kd.nm ? kd.nm + "の" : "") + (kd.where === "wall" ? "壁に付ける物" : "床・天井に付ける物")); });
    sub("戻る", back);
  }
  function drag847(b, it, kd){
    var st = null;
    b.addEventListener("pointerdown", function(e){ if (!e.isPrimary) return; st = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId }; try { b.setPointerCapture(e.pointerId); } catch(x){} });
    b.addEventListener("pointermove", function(e){ if (!st || e.pointerId !== st.id) return;
      if (!st.on){ if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 12) return; st.on = true; lpStart847(it); }
      e.preventDefault(); lpMove847(e.clientX, e.clientY); });
    var end = function(e){ if (!st || e.pointerId !== st.id) return; var s2 = st; st = null; try { b.releasePointerCapture(e.pointerId); } catch(x){}
      if (!s2.on){ if (e.type === "pointerup"){ var D = window.__dot780; putItem(it, (D && D.p) ? D.p : kd.p); closeAllBars(); } return; }
      var P = lpEnd847(); if (e.type !== "pointerup" || !P){ say("図面の上で離すと、そこに付きます"); return; }
      var wall = it[0] === "fx" || (it[0] === "tk" && (it[1] === "makura" || it[1] === "chudan"));
      window.__dot780 = { where: wall ? "wall" : "room", p: P.slice(), d: P.slice(), t: Date.now() }; closeAllBars(); putItem(it, P); };
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("click", function(e){ e.preventDefault(); });
  }
  var LP847 = null;
  function lpStart847(it){
    lpEnd847(); var s = plan(); if (!s) return;
    var g = document.createElement("div"); g.id = "p847ghost"; g.textContent = it[2].replace(/（.*?）/g, ""); document.body.appendChild(g);
    var lp = document.createElement("div"); lp.id = "p847lp"; var r = s.getBoundingClientRect(), cl = s.cloneNode(true); cl.removeAttribute("id");
    cl.setAttribute("width", r.width); cl.setAttribute("height", r.height); cl.style.cssText = "position:absolute;left:0;top:0;width:" + r.width + "px;height:" + r.height + "px;transform-origin:0 0";
    lp.appendChild(cl); var cr = document.createElement("div"); cr.style.cssText = "position:absolute;left:58px;top:58px;width:12px;height:12px;border-radius:50%;border:2px solid #B8923F;background:rgba(37,99,176,.35)"; lp.appendChild(cr);
    lp.style.display = "none"; document.body.appendChild(lp);
    LP847 = { g: g, lp: lp, cl: cl, r: { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, last: null };
  }
  function lpMove847(x, y){
    var L = LP847; if (!L) return; L.last = [x, y];
    L.g.style.transform = "translate(" + Math.round(x + 14) + "px," + Math.round(y - 40) + "px)";
    var inP = x >= L.r.left && x <= L.r.right && y >= L.r.top && y <= L.r.bottom;
    L.lp.style.display = "none"; return;   /* CAD-1022：平面図でも、物を引っぱって置く時は虫眼鏡を出さない（名前の札だけ付いてくる） */
    var cx = Math.max(68, Math.min(innerWidth - 68, x)), cy = y - 120; if (cy < 70){ cy = y; cx = x + (x < innerWidth / 2 ? 130 : -130); }
    L.lp.style.transform = "translate(" + Math.round(cx - 64) + "px," + Math.round(cy - 64) + "px)";
    L.cl.style.transform = "translate(" + (64 - (x - L.r.left) * 2) + "px," + (64 - (y - L.r.top) * 2) + "px) scale(2)";
  }
  function lpEnd847(){
    var L = LP847; LP847 = null; if (!L) return null; try { L.g.remove(); L.lp.remove(); } catch(e){}
    if (!L.last) return null; var x = L.last[0], y = L.last[1]; if (!(x >= L.r.left && x <= L.r.right && y >= L.r.top && y <= L.r.bottom)) return null;
    return toPlan(x, y);
  }
  /* 寸法：図面の上に、選んだ物から壁までの長さ。数字を押すと数字で直せる */
  function dimOff847(){ DIM847 = []; try { if (A) A.ov.querySelectorAll(".k847dim").forEach(function(e){ e.remove(); }); } catch(e){} }
  function dimLine847(a, b, v, fn, C, at){
    C = C || ["#2563B0", "#E6F1FB", "#185FA5", "#0C447C"];   /* CAD-1090：色（線・札の地・札の枠・字）。言わなければ今までの青。at＝札の真ん中（言わなければ線の真ん中） */
    if (!A || !(v > 0)) return; var s = plan(), m = s && s.getScreenCTM(), k = (m && m.a) ? 1 / Math.abs(m.a) : 1;
    var g = document.createElementNS(NS, "g"); g.setAttribute("class", "k847dim");
    var l = document.createElementNS(NS, "line"); l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]); l.setAttribute("stroke", C[0]); l.setAttribute("stroke-width", (1.2 * k).toFixed(2)); l.setAttribute("stroke-dasharray", (4 * k).toFixed(1) + " " + (3 * k).toFixed(1)); g.appendChild(l);
    [a, b].forEach(function(p){ var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", (2.2 * k).toFixed(2)); c.setAttribute("fill", C[0]); g.appendChild(c); });
    var t = (Math.round(v * 10) / 10).toLocaleString("ja-JP"), w = (t.length * 7 + 12) * k, h = 18 * k, mx = at ? at[0] : (a[0] + b[0]) / 2, my = at ? at[1] : (a[1] + b[1]) / 2;   /* CAD-1090：丸めない（707.5＋430＝1,137.5） */
    var r = document.createElementNS(NS, "rect"); r.setAttribute("x", mx - w / 2); r.setAttribute("y", my - h / 2); r.setAttribute("width", w); r.setAttribute("height", h); r.setAttribute("rx", 4 * k); r.setAttribute("fill", C[1]); r.setAttribute("stroke", C[2]); r.setAttribute("stroke-width", (1 * k).toFixed(2)); g.appendChild(r);
    var tx = document.createElementNS(NS, "text"); tx.setAttribute("x", mx); tx.setAttribute("y", my + 4.3 * k); tx.setAttribute("text-anchor", "middle"); tx.setAttribute("style", "font-size:" + (12 * k).toFixed(2) + "px;font-weight:700;fill:" + C[3]); tx.textContent = t; g.appendChild(tx);
    A.ov.appendChild(g); DIM847.push({ c: [mx, my], w: w / k, h: h / k, fn: fn });
  }
  /* 壁 q から、向き n（±1）にある一番近い平行な壁（外壁・間仕切り）の芯まで */
  function near847(q, sgn){
    var h = Math.abs(q.y1 - q.y2) < 1, c = h ? q.y1 : q.x1, a0 = h ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), a1 = h ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2), best = null;
    var cand = function(v, s0, s1){ if ((v - c) * sgn > 1 && Math.min(s1, a1) - Math.max(s0, a0) > 1 && (best === null || Math.abs(v - c) < Math.abs(best - c))) best = v; };
    var P = pts(); for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; if (h ? Math.abs(a[1] - b[1]) < 1 : Math.abs(a[0] - b[0]) < 1) cand(h ? a[1] : a[0], Math.min(h ? a[0] : a[1], h ? b[0] : b[1]), Math.max(h ? a[0] : a[1], h ? b[0] : b[1])); }
    (S.parts2D || []).forEach(function(r){ if (r === q || (Math.abs(r.y1 - r.y2) < 1) !== h) return; cand(h ? r.y1 : r.x1, Math.min(h ? r.x1 : r.y1, h ? r.x2 : r.y2), Math.max(h ? r.x1 : r.y1, h ? r.x2 : r.y2)); });
    return best;
  }
  function dim847(){
    dimOff847(); if (!A || !sel847) return;
    try {
      if (sel847.k === "part"){
        var q = partObj, K = window.KAKU2; if (!q || !K) return; var h = Math.abs(q.y1 - q.y2) < 1, mid = [q.x1 + (q.x2 - q.x1) * .3, q.y1 + (q.y2 - q.y1) * .3], c = h ? q.y1 : q.x1;
        [-1, 1].forEach(function(sg){ var v = near847(q, sg); if (v === null) return; var a = h ? [mid[0], c] : [c, mid[1]], b = h ? [mid[0], v] : [v, mid[1]];
          dimLine847(a, b, Math.abs(v - c), function(){ if (typeof openPad !== "function") return; openPad({ title: "壁までの長さ", sub: "壁の芯から芯まで", unit: "mm", value: Math.round(Math.abs(v - c)), done: function(x){ if (!(x > 0)) return; var r = K.movePartBy(q, (v - c) - sg * x); if (!(r && r.ok)) say("そこへは動かせません"); setTimeout(function(){ var j = partIdx(); if (j >= 0) openPart(j); }, 60); } }); }); });
        /* CAD-891（翔伍の指示 2026-12-03）：壁自体の長さは図面に出さない。長さは帯の青チップから変える。壁までの長さ（上の2本）はそのまま */
      } else if (sel847.k === "thing"){
        var A2 = adjInfo(); if (!A2) return;
        if (A2.fx){ var w = A2.w, u0 = A2.u, u1 = A2.u + (A2.len || 0), p0 = [w.a[0] + w.ux * u0, w.a[1] + w.uy * u0], p1 = [w.a[0] + w.ux * u1, w.a[1] + w.uy * u1], e0 = w.a, e1 = [w.a[0] + w.ux * w.len, w.a[1] + w.uy * w.len];
          dimLine847(e0, p0, u0, function(){ padFor("pos", A2.posLab, adjInfo().pos); }); dimLine847(p1, e1, w.len - u1, function(){ padFor("pos", A2.posLab, adjInfo().pos); }); }
        else { var o = thObj, ex = A2.ex || [0, 0];
          if (A2.L != null) dimLine847([A2.L, o.y], [o.x - ex[0], o.y], A2.left, function(){ padFor("left", "左の壁から", adjInfo().left); });
          if (A2.T != null) dimLine847([o.x, A2.T], [o.x, o.y - ex[1]], A2.top, function(){ padFor("top", "上の壁から", adjInfo().top); }); }
      } else if (sel847.k === "dot"){
        var D = window.__dot780, g = D && D.geo; if (!g || !D.d) return; var t = g.t == null ? .5 : g.t, wx = g.b[0] - g.a[0], wy = g.b[1] - g.a[1], L = Math.hypot(wx, wy), cpt = [g.a[0] + wx * t, g.a[1] + wy * t];
        var G1090 = ["#16A34A", "#EAF7EE", "#15803D", "#166534"];   /* 緑の点までの長さ＝緑の札 */
        var rf1090 = dotRef780(), dR1090 = rf1090 ? rf1090.d : Math.round(L * t), dO1090 = Math.round(((rf1090 ? rf1090.L : L) - dR1090) * 10) / 10;   /* 物差しの端（左・上）からは切りのいい数、反対側は残り（足すと壁の長さちょうど） */
        var vA1090 = (!rf1090 || rf1090.aFirst) ? dR1090 : dO1090, vB1090 = (!rf1090 || rf1090.aFirst) ? dO1090 : dR1090;
        /* 短い壁で2つの札が重ならないように：重なる分だけ、それぞれ自分の端の方へずらす（札の幅は dimLine847 と同じ決め方） */
        var sp1090 = plan(), m1090 = sp1090 && sp1090.getScreenCTM(), k1090 = (m1090 && m1090.a) ? 1 / Math.abs(m1090.a) : 1, wd1090 = function(v){ return ((Math.round(v * 10) / 10).toLocaleString("ja-JP").length * 7 + 12) * k1090; };
        var ux1090 = wx / (L || 1), uy1090 = wy / (L || 1), cA = [(g.a[0] + cpt[0]) / 2, (g.a[1] + cpt[1]) / 2], cB = [(cpt[0] + g.b[0]) / 2, (cpt[1] + g.b[1]) / 2];
        var need1090 = (wd1090(vA1090) + wd1090(vB1090)) / 2 + 4 * k1090, have1090 = Math.hypot(cB[0] - cA[0], cB[1] - cA[1]), sh1090 = Math.max(0, (need1090 - have1090) / 2);
        cA = [cA[0] - ux1090 * sh1090, cA[1] - uy1090 * sh1090]; cB = [cB[0] + ux1090 * sh1090, cB[1] + uy1090 * sh1090];
        dimLine847(g.a, cpt, vA1090, dotPad780, G1090, cA); dimLine847(cpt, g.b, vB1090, dotPad780, G1090, cB);
      }
    } catch(e){ warn("寸法", e); }
  }
  function dimHit847(e){
    var s = plan(), m = s && s.getScreenCTM(); if (!m || !DIM847.length) return null;
    for (var i = 0; i < DIM847.length; i++){ var d = DIM847[i], sp = scr780(d.c); if (sp && Math.abs(e.clientX - sp[0]) < d.w / 2 + 6 && Math.abs(e.clientY - sp[1]) < d.h / 2 + 6) return d; }
    return null;
  }
  /* 選んだ物がパネルの下に隠れる時は、図面をずらして見える所へ（翔伍の決まり：パネルは図面に被らない） */
  function box847(){
    try {
      if (!sel847) return null;
      if (sel847.k === "part"){ var q = partObj; return q ? [Math.min(q.x1, q.x2), Math.min(q.y1, q.y2), Math.max(q.x1, q.x2), Math.max(q.y1, q.y2)] : null; }
      if (sel847.k === "thing"){ var o = thObj; if (!o) return null; if (typeof o.x === "number") return [o.x - 300, o.y - 300, o.x + 300, o.y + 300]; var A2 = adjInfo(); if (A2 && A2.fx){ var w = A2.w, a = [w.a[0] + w.ux * A2.u, w.a[1] + w.uy * A2.u]; return [a[0] - 400, a[1] - 400, a[0] + 400, a[1] + 400]; } return null; }
      if (sel847.k === "sash"){ var sa = sashObj, sg = (sa && sa.host && typeof hostSeg === "function") ? hostSeg(sa.host) : null; if (!sg) return null; var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, ux = (sg[1][0] - sg[0][0]) / L, uy = (sg[1][1] - sg[0][1]) / L, p0 = [sg[0][0] + ux * sa.pos, sg[0][1] + uy * sa.pos], p1 = [p0[0] + ux * sa.w, p0[1] + uy * sa.w]; return [Math.min(p0[0], p1[0]) - 300, Math.min(p0[1], p1[1]) - 300, Math.max(p0[0], p1[0]) + 300, Math.max(p0[1], p1[1]) + 300]; }
      var D = window.__dot780; if (D && D.d) return [D.d[0] - 500, D.d[1] - 500, D.d[0] + 500, D.d[1] + 500];
    } catch(e){}
    return null;
  }
  function vis847(bar){
    try {
      var Z = window.ZUMEN, s = plan(), bx = box847(); if (!Z || !Z.view || !s || !bx || !bar || !bar.isConnected) return;
      var vb = Z.view(); if (!vb) return; var sr = s.getBoundingClientRect(), br = bar.getBoundingClientRect(), top = sr.top + 8, bot = Math.min(sr.bottom, br.top) - 10; if (bot - top < 80) return;
      var a = scr780([bx[0], bx[1]]), b = scr780([bx[2], bx[3]]); if (!a || !b) return; var y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
      if (y0 >= top && y1 <= bot && x0 >= sr.left && x1 <= sr.right) return;
      var mmpx = pxmm(), fit = Math.max(1, (y1 - y0) / (bot - top), (x1 - x0) / (sr.width - 16)), nw = vb[2] * fit, nh = vb[3] * fit;
      var c = toPlan((x0 + x1) / 2, (y0 + y1) / 2), want = toPlan(sr.left + sr.width / 2, (top + bot) / 2), mid = toPlan(sr.left + sr.width / 2, sr.top + sr.height / 2); if (!c || !want || !mid) return;
      var sx = mid[0] - (mid[0] - vb[0]) * fit, sy = mid[1] - (mid[1] - vb[1]) * fit, w2 = [mid[0] + (want[0] - mid[0]) * fit, mid[1] + (want[1] - mid[1]) * fit];   /* 真ん中を中心に縮めてから、選んだ物を見える所の真ん中へ */
      var nx = sx + (c[0] - w2[0]), ny = sy + (c[1] - w2[1]);
      Z.view([nx, ny, nw, nh]); setTimeout(dim847, 60); setTimeout(function(){ try { handles780(); } catch(e){} }, 60);
    } catch(e){}
  }
  /* 帯をパネルの形に並べ直す（ボタンの働きは元のまま） */
  function lay847(bar, kind, ttl){
    if (!bar || !bar.isConnected) return;
    var koho = bar.querySelector(".k847koho"), kd = koho ? koho._k847 : null, adj = bar.querySelector(".k847adj"), info = bar.querySelector("#k780DotInfo");
    var title = ttl || "", btns = [], close = null, del = null, z = null, extras = [];
    if (!title && kind === "thing") title = String(bar.dataset.lab || "").replace(/[<&]/g, "");
    if (!title && kind === "sash") title = String(bar.dataset.lab || "").split("|")[0].replace(/[<&]/g, "");
    [].slice.call(bar.children).forEach(function(el){
      if (el === koho || el === adj || el === info) return;
      if (el.tagName === "BUTTON"){ var t = txt847(el); if (t === "×" || el.getAttribute("aria-label") === "閉じる") close = el; else btns.push(el); return; }
      if (!title && el.tagName === "DIV"){ title = el.innerHTML; return; }
      if ((kind === "thing" || kind === "sash") && el.tagName === "DIV" && txt847(el) === title) return;
      extras.push(el);
    });
    if (adj) [].slice.call(adj.children).forEach(function(b){ var k = b.dataset.k847; if (k === "del") del = b; else if (k === "z") z = b; });
    if (koho) [].slice.call(koho.children).forEach(function(b){ if (b.dataset.k847 === "fin") btns.push(b); });
    var nm = kind === "room" ? "部屋" : (kind === "part" || kind === "wall" || kind === "tare") ? "壁" : kind === "sash" ? "建具" : "物";
    btns.forEach(function(b){ var t = txt847(b);
      if (t === "形" && kind === "part") b.textContent = "腰壁・垂れ壁";
      if (t === "仕上げ" && (kind === "part" || kind === "wall")) b.textContent = "この面の仕上げ";
      if (t === "寸法" && kind === "wall") b.textContent = "外壁の寸法"; });
    if (kind === "part") btns = btns.filter(function(b){ var h = b.innerHTML; return !/>位置</.test(h) && !/>長さ</.test(h); });   /* 位置・長さは図面の寸法で */
    if (kind === "sash" && sashObj && sashObj.cat705 && sashObj.cat705.file && window.CATV849 && CATV849.openFile){   /* CAD-850：カタログで選んだ建具は、そのカタログ（値段・本物のカタログ・図面）を開ける */
      var cb850 = document.createElement("button"); cb850.type = "button"; cb850.textContent = "カタログ・図面"; cb850.style.cssText = btns[0] ? btns[0].style.cssText : "";
      var c705 = sashObj.cat705; cb850.onclick = function(){ CATV849.openFile(c705.file, c705.sel, c705.adds); }; btns.push(cb850); }
    var root = document.createElement("div"); root.className = "p847";
    var L = document.createElement("div"); L.className = "p847L"; root.appendChild(L);
    var hd = document.createElement("div"); hd.className = "p847hd"; var tt = document.createElement("div"); tt.className = "t"; tt.innerHTML = String(title).replace(/<br>/g, "<small>") ; hd.appendChild(tt);
    var cx = document.createElement("button"); cx.type = "button"; cx.className = "p847x"; cx.textContent = "閉じる"; cx.onclick = function(){ if (close) close.click(); }; hd.appendChild(cx); L.appendChild(hd);
    var rest = function(){
      extras.forEach(function(el){ L.appendChild(el); });
      if (kd){ var lb = document.createElement("div"); lb.className = "p847lb"; lb.textContent = "この" + nm + "に付ける"; L.appendChild(lb);
        var pb = document.createElement("button"); pb.type = "button"; pb.className = "p847put"; pb.innerHTML = '＋ 付ける<span style="font-size:11.5px;font-weight:700;color:#15803D;margin-left:6px">● 緑の点の所</span>'; pb.onclick = function(){ tray847(bar, kd, function(){ while (L.lastChild && L.lastChild !== hd) L.removeChild(L.lastChild); rest(); }); }; L.appendChild(pb); }
      var all = btns.slice(); if (z) all.push(z);
      if (all.length || del){ var lb2 = document.createElement("div"); lb2.className = "p847lb"; lb2.textContent = "この" + nm + "を直す"; L.appendChild(lb2);
        var g = document.createElement("div"); g.className = "p847g"; all.forEach(function(b){ g.appendChild(b); }); if (del){ del.className = "p847del"; g.appendChild(del); } L.appendChild(g); }
    };
    rest();
    var pk = kind === "part" ? "part" : kind === "thing" ? "thing" : kind === "sash" ? "sash" : (kind === "room" || kind === "wall") ? "dot" : "";
    sel847 = pk ? { k: pk } : null;
    if (pk && !(pk === "dot" && !(window.__dot780 && window.__dot780.d))) root.appendChild(pad847(bar, pk));
    bar.innerHTML = ""; bar.style.flexWrap = "nowrap"; bar.style.alignItems = "stretch"; bar.appendChild(root);
    setTimeout(function(){ dim847(); vis847(bar); }, 0);
  }
  var oPart847 = openPart; openPart = function(i){ var q0 = partObj, r = oPart847.apply(this, arguments); if (partObj !== q0) selEnd847 = null; if (r && r.ok) lay847(partBar, "part"); return r; };
  var oWall847 = openWall; openWall = function(i, p){ var r = oWall847.apply(this, arguments); if (r && r.ok) lay847(partBar, "wall"); return r; };
  var oRoom847 = openRoom; openRoom = function(cid){ var r = oRoom847.apply(this, arguments); if (r && r.ok && !r.part){ lay847(roomBar, "room"); room1104(); } return r; };
  function room1104(){   /* CAD-1104：帯の上の部屋名を押すと名前を変える（押せると分かるように ✎ を添える） */
    try { var t = roomBar && roomBar.querySelector(".p847hd .t"); if (!t || t.dataset.r1104) return; t.dataset.r1104 = "1";
      t.style.cursor = "pointer"; t.setAttribute("role", "button"); t.setAttribute("aria-label", "部屋の名前を変える");
      var pen = document.createElement("span"); pen.textContent = " ✎"; pen.style.cssText = "font-size:13px;font-weight:700;color:#6B7280"; t.appendChild(pen);
      t.addEventListener("click", function(e){ e.stopPropagation(); var rr = roomObj(roomCid); if (rr && typeof roomNameSheet === "function") roomNameSheet(rr); });
    } catch(e){}
  }
  var oThing847 = openThing; openThing = function(kind, i){ var r = oThing847.apply(this, arguments); if (r && r.ok) lay847(thBar, "thing"); return r; };
  var oSash847 = openSash; openSash = function(i){ var r = oSash847.apply(this, arguments); if (r && r.ok) lay847(sashBar, "sash"); return r; };
  var oTare847 = openTare; openTare = function(i){ var r = oTare847.apply(this, arguments); if (r && r.ok) lay847(partBar, "tare"); return r; };
  var cP847 = closePart; closePart = function(){ sel847 = null; selEnd847 = null; dimOff847(); return cP847.apply(this, arguments); };
  var cR847 = closeRoom; closeRoom = function(){ if (sel847 && sel847.k === "dot") sel847 = null; dimOff847(); return cR847.apply(this, arguments); };
  var cT847 = closeThing; closeThing = function(){ if (sel847 && sel847.k === "thing") sel847 = null; dimOff847(); return cT847.apply(this, arguments); };
  var cS847 = closeSash; closeSash = function(){ if (sel847 && sel847.k === "sash") sel847 = null; dimOff847(); return cS847.apply(this, arguments); };
  /* 端の丸：押す（動かさない）＝その端を選ぶ。もう一度押すと壁ぜんぶに戻る。寸法の数字：押すと数字で直す */
  var G847 = null;
  var g780 = grab780; grab780 = function(e){ var d = dimHit847(e), r = d ? { t: "dim847" } : g780.apply(this, arguments); G847 = r ? { x: e.clientX, y: e.clientY, moved: false, d: d } : null; return r; };
  var m780 = hMove780; hMove780 = function(e){
    if (!hdrag780) return; if (G847 && !G847.moved){ if (Math.hypot(e.clientX - G847.x, e.clientY - G847.y) < 8) return; G847.moved = true; }
    if (hdrag780.t === "dim847") return; return m780.apply(this, arguments); };
  var u780 = hUp780; hUp780 = function(ok){
    var d = hdrag780, g = G847; G847 = null;
    if (d && d.t === "dim847"){ hdrag780 = null; if (ok && g && !g.moved && g.d && g.d.fn) g.d.fn(); return; }
    if (d && d.t === "end" && ok && g && !g.moved){ hdrag780 = null; selEnd847 = selEnd847 === d.k ? null : d.k; var E = window.KAKU2 && partObj ? KAKU2.partEnds(partObj) : null;
      say(selEnd847 ? (E ? E.names[selEnd847] : "端") + "を選びました。十字で伸び縮みします（もう一度押すと壁ぜんぶ）" : "壁ぜんぶを選びました"); var j = partIdx(); if (j >= 0) openPart(j); return; }
    var r = u780.apply(this, arguments); if (d && d.t === "dot") setTimeout(dim847, 0); return r;
  };
  var h780 = handles780; handles780 = function(){ var r = h780.apply(this, arguments); try { if (selEnd847 && A) A.ov.querySelectorAll(".k780h").forEach(function(c, n){ if (String(n + 1) === selEnd847){ c.setAttribute("fill", "#2563B0"); c.setAttribute("r", (+c.getAttribute("r") * 1.5).toFixed(2)); } }); } catch(e){} return r; };
  var g855 = grab780; grab780 = function(e){ var r = sEndHit855(e); if (r){ G847 = { x: e.clientX, y: e.clientY, moved: false, d: null }; return r; } return g855.apply(this, arguments); };   /* CAD-855：ドア・窓の端の丸は寸法の数字より先 */
  /* ===== CAD-969：ドア・窓を指ですべらせる（翔伍 12/07 の順番⑤・GRIP962 の考え）=====
     ・選んであるドア・窓を押して引っぱる＝壁に沿ってすべる（長押しは要らない。選んでいない物は、押しても選ぶだけ＝間違えて動かさない）
     ・動かしている間は「部屋の壁の面から」の寸法を指の上に大きく出す（左右・上下は画面で見た向き。翔伍 12/07「部屋の中の壁からの方が大工はいい」）
       面＝角の壁（外壁75・間仕切り60＝芯から）か、途中で当たる間仕切りの面。距離計で角から測った数字と同じになる
     ・部屋の壁の真ん中（両側の面の真ん中）・柱の割り付け（ドア・窓の真ん中が芯から455の倍数）に吸い付く（緑の線）。吸い付かない時は5mmきざみ
     ・壁の端の柱・間仕切りが当たる所の柱（どちらも芯から105）・隣のドア窓は越えない。止まったら理由を出す。離した時にスイッチ・コンセントとの重なりを確かめる
     ・端の丸（幅を変える CAD-855）・十字（細かく動かす CAD-847）はそのまま。押しただけの時は今まで通り */
  var SL969 = null, LAB969 = null, MOD969 = 455;
  (function(){ var c = document.createElement("style"); c.textContent = "#k969Lab{position:fixed;z-index:2147483000;pointer-events:none;padding:6px 14px;border-radius:12px;background:rgba(255,255,255,.96);border:2px solid #1F9D63;box-shadow:0 4px 14px rgba(0,0,0,.18);color:#18202A;font-weight:800;text-align:center;white-space:nowrap;line-height:1.25}#k969Lab b{display:block;font-size:24px}#k969Lab small{display:block;font-size:12px;color:#5B6673}#k969Lab small.ng{color:#C8102E}"; document.head.appendChild(c); })();
  function F969(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function body969(e){   /* 選んであるドア・窓の上を押したか（照明・コンセントなどが上にある時は、そちらのタップを優先。壁一面の仕上げ（アクセントクロスなど）は除く） */
    var sa = sashObj; if (!sa || !sa.host || !sashBar || !sashBar.isConnected || !A) return null;
    var p = toPlan(e.clientX, e.clientY); if (!p) return null;
    var si = sashAt(p); if (si < 0 || (S.sashes || [])[si] !== sa) return null;
    try { if (ltAt(p) >= 0 || tkAt(p) >= 0) return null;
      var fi = (window.KAKU2 && KAKU2.fxAt) ? KAKU2.fxAt(p[0], p[1]) : -1, fo = fi >= 0 ? (S.fx || [])[fi] : null;
      if (fo && !/^(accent|board|tile|eco|shikkui|waist|demo|under)$/.test(String(fo.k || ""))) return null; } catch(x){}
    return { t: "slide969" };
  }
  function rng969(sa, E){   /* すべれる範囲（今の場所から左右に、最初に当たる物まで）。前から越えて置いてある物は、そこから飛ばさない */
    var w = +sa.w || 0, p0 = +sa.pos || 0, M = 105, lo = Math.min(M, p0), hi = Math.max(E.L - M - w, p0), loW = "壁の端の柱", hiW = "壁の端の柱", h = sa.host;
    var add = function(a, b, why){ if (b <= p0 + 1){ if (b > lo){ lo = b; loW = why; } } else if (a >= p0 + w - 1){ if (a - w < hi){ hi = a - w; hiW = why; } } };
    (S.sashes || []).forEach(function(o){ if (o === sa || !o.drawn || !o.host || o.host.t !== h.t || o.host.i !== h.i) return; add(+o.pos || 0, (+o.pos || 0) + (+o.w || 0), "隣のドア・窓"); });
    (S.parts2D || []).forEach(function(q, i){
      if (!q || (h.t === "p" && h.i === i)) return; try { if (typeof pState === "function" && pState(q) === "remove") return; } catch(x){}
      [[q.x1, q.y1], [q.x2, q.y2]].forEach(function(c){ var vx = c[0] - E.sg[0][0], vy = c[1] - E.sg[0][1], t = vx * E.u[0] + vy * E.u[1], d = Math.abs(vx * E.u[1] - vy * E.u[0]);
        if (d < 80 && t > M && t < E.L - M) add(t - M, t + M, "間仕切りが当たる所の柱"); });   /* 間仕切りが当たる所にも柱（105）があるので、角と同じく芯から105まで */
    });
    return { lo: lo, hi: hi, loW: loW, hiW: hiW };
  }
  function faces969(sa, E){   /* 両側の部屋の壁の面（壁の芯の線の上の位置）。角の壁は外壁75・間仕切り60、途中で当たる間仕切りは芯から60 */
    var w = +sa.w || 0, p0 = +sa.pos || 0, P = (typeof pts === "function") ? pts() : [], h = sa.host;
    var half = function(c){ if (h.t === "e") return 75; for (var i = 0; i < P.length; i++) if (segD(c[0], c[1], P[i], P[(i + 1) % P.length]) < 5) return 75; return 60; };   /* 間仕切りの端が外壁に付いていれば75 */
    var lo = half(E.sg[0]), hi = E.L - half(E.sg[1]);
    (S.parts2D || []).forEach(function(q, i){
      if (!q || (h.t === "p" && h.i === i)) return; try { if (typeof pState === "function" && pState(q) === "remove") return; } catch(x){}
      [[q.x1, q.y1], [q.x2, q.y2]].forEach(function(c){ var vx = c[0] - E.sg[0][0], vy = c[1] - E.sg[0][1], t = vx * E.u[0] + vy * E.u[1], d = Math.abs(vx * E.u[1] - vy * E.u[0]);
        if (d < 80 && t > 105 && t < E.L - 105){ if (t + 60 <= p0 + 1 && t + 60 > lo) lo = t + 60; else if (t - 60 >= p0 + w - 1 && t - 60 < hi) hi = t - 60; } });
    });
    return { lo: lo, hi: hi };
  }
  function txt969(S9){   /* 「← 左の面から ｜ 右の面まで →」（画面で見た向き） */
    var sa = S9.sa, E = S9.E, Fc = S9.F, w = +sa.w || 0, p = +sa.pos || 0, x = [F969(p - Fc.lo), F969(Fc.hi - p - w)], a = scr780(E.sg[0]), b = scr780(E.sg[1]), sx = a && b ? b[0] - a[0] : 1, sy = a && b ? b[1] - a[1] : 0;
    if (Math.abs(sx) >= Math.abs(sy)){ if (sx < 0) x.reverse(); return "← " + x[0] + "　｜　" + x[1] + " →"; }
    if (sy < 0) x.reverse(); return "↑ " + x[0] + "　｜　" + x[1] + " ↓";
  }
  function snap969(sa, E, p, Fc){   /* 画面で10px以内なら吸い付く */
    var w = +sa.w || 0, thr = Math.min(10 * pxmm(), 150), best = null, k, k0 = Math.round((p + w / 2) / MOD969), e0 = Math.round((E.L - p - w / 2) / MOD969);
    var tryV = function(v, why, line){ var d = Math.abs(p - v); if (d < thr && (!best || d < best.d)) best = { v: v, d: d, why: why, line: line }; };
    var mid = Fc ? (Fc.lo + Fc.hi) / 2 : E.L / 2; tryV(mid - w / 2, "部屋の壁の真ん中", mid);
    for (k = k0 - 1; k <= k0 + 1; k++) if (k > 0) tryV(k * MOD969 - w / 2, "柱の割り付け（455）", k * MOD969);
    for (k = e0 - 1; k <= e0 + 1; k++) if (k > 0) tryV(E.L - k * MOD969 - w / 2, "柱の割り付け（455）", E.L - k * MOD969);
    return best || { v: Math.round(p / 5) * 5, d: null };
  }
  function put969(S9, p){
    var R = S9.R, s = snap969(S9.sa, S9.E, p, S9.F), v = s.v, stop = "", hit = s.d != null ? s : null;
    if (R.hi < R.lo){ v = S9.p0; stop = "動かせる すき間がありません"; hit = null; }
    else if (v < R.lo){ v = R.lo; stop = R.loW + "で止まります"; hit = null; }
    else if (v > R.hi){ v = R.hi; stop = R.hiW + "で止まります"; hit = null; }
    S9.sa.pos = Math.round(v); return { snap: hit, stop: stop };
  }
  function lab969(S9){
    if (!S9){ if (LAB969){ try { LAB969.remove(); } catch(x){} LAB969 = null; } return; }
    if (!LAB969){ LAB969 = document.createElement("div"); LAB969.id = "k969Lab"; document.body.appendChild(LAB969); }
    var rs = S9.res || {};
    LAB969.innerHTML = "<b>" + txt969(S9) + "</b>" + (rs.stop ? '<small class="ng">' + rs.stop + "</small>" : "<small>部屋の壁の面から" + (rs.snap ? "・" + rs.snap.why : "") + "</small>");
    var bw = LAB969.offsetWidth || 180, bh = LAB969.offsetHeight || 54, lx = S9.cx - bw / 2, ly = S9.cy - bh - 70;   /* 指で隠れない上の方 */
    if (ly < 8) ly = S9.cy + 60;
    LAB969.style.left = Math.round(Math.max(8, Math.min(innerWidth - bw - 8, lx))) + "px"; LAB969.style.top = Math.round(ly) + "px";
  }
  function draw969(S9){   /* 選んだ印・端の丸を今の場所で描き直し、吸い付いた所に緑の線 */
    try { markSash(); sh855(); } catch(x){}
    var rs = S9.res; if (!A || !rs || !rs.snap) return;
    var E = S9.E, t = rs.snap.line, n = [-E.u[1], E.u[0]], l = document.createElementNS(NS, "line");
    l.setAttribute("x1", E.sg[0][0] + E.u[0] * t - n[0] * 700); l.setAttribute("y1", E.sg[0][1] + E.u[1] * t - n[1] * 700);
    l.setAttribute("x2", E.sg[0][0] + E.u[0] * t + n[0] * 700); l.setAttribute("y2", E.sg[0][1] + E.u[1] * t + n[1] * 700);
    l.setAttribute("stroke", "#1F9D63"); l.setAttribute("stroke-width", "1.5"); l.setAttribute("stroke-dasharray", "8 5"); l.setAttribute("vector-effect", "non-scaling-stroke");
    A.ov.appendChild(l);
  }
  var g969 = grab780; grab780 = function(e){
    var r = g969.apply(this, arguments); if (r) return r;   /* 端の丸・寸法の数字・緑の点が先 */
    r = body969(e); if (r) SL969 = { x: e.clientX, y: e.clientY, on: false, sa: sashObj, p0: +sashObj.pos || 0 };
    return r;
  };
  var m969 = hMove780; hMove780 = function(e){
    if (!hdrag780 || hdrag780.t !== "slide969") return m969.apply(this, arguments);
    var S9 = SL969; if (!S9 || S9.sa !== sashObj) return;
    if (nDown > 1){ S9.cancel = true; return; }   /* 2本目の指：すべらせるのはやめる（離した時に元へ） */
    if (!S9.on){
      if (Math.hypot(e.clientX - S9.x, e.clientY - S9.y) < 6) return;
      S9.E = sEnds855(S9.sa); S9.q0 = toPlan(S9.x, S9.y); if (!S9.E || !S9.q0) return;
      S9.R = rng969(S9.sa, S9.E); S9.F = faces969(S9.sa, S9.E); S9.on = true; say("");
      try { pushUndo(); S9.undo = true; } catch(x){}
    }
    var P = toPlan(e.clientX, e.clientY); if (!P) return;
    var dv = (P[0] - S9.q0[0]) * S9.E.u[0] + (P[1] - S9.q0[1]) * S9.E.u[1], was = S9.res && S9.res.snap ? S9.res.snap.line : null;
    S9.res = put969(S9, S9.p0 + dv); S9.cx = e.clientX; S9.cy = e.clientY;
    var now = S9.res.snap ? S9.res.snap.line : null; if (now != null && now !== was){ try { navigator.vibrate && navigator.vibrate(8); } catch(x){} }
    if (!S9.raf) S9.raf = requestAnimationFrame(function(){ S9.raf = 0; if (SL969 !== S9) return; try { if (window.ZUMEN && ZUMEN.redraw) ZUMEN.redraw(); } catch(x){} draw969(S9); lab969(S9); });   /* 動かしている間は図面だけ描き直す（重い drawPlan は離した時に1回） */
  };
  var u969 = hUp780; hUp780 = function(ok){
    var d = hdrag780; if (!d || d.t !== "slide969") return u969.apply(this, arguments);
    hdrag780 = null; var S9 = SL969; SL969 = null; lab969(null); if (!S9) return;
    if (S9.raf) cancelAnimationFrame(S9.raf);
    var sa = S9.sa, si = (S.sashes || []).indexOf(sa), why = "", np = Math.round(+sa.pos || 0);
    var back = function(){ sa.pos = S9.p0; if (S9.undo){ try { undoStack.pop(); } catch(x){} } };
    if (!S9.on){ if (si >= 0) setTimeout(function(){ if (S.sashes[si] === sa) openSash(si); }, 0); return; }   /* 押しただけ：今まで通り */
    if (!ok || S9.cancel) back();
    else if (np === Math.round(S9.p0)){ back(); why = S9.res && S9.res.stop ? S9.res.stop.replace("止まります", "止まりました") : ""; }
    else {
      sa.pos = np;
      try { var K = window.KAKU2; if (K && K.clashOf && sa.nid){ var cl = K.clashOf(sa.nid); if (cl){ back(); var nm9 = ""; try { nm9 = fxName(String((cl && cl.kind) || "")); } catch(x){} why = "そこには " + (nm9 || "スイッチ・コンセントなど") + " があるので、動かせません（ドア・窓の枠にかかります）。先にそちらを動かしてください"; } } } catch(x){}
      if (!why) why = "moved";
    }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(x){}   /* drawPlan の中で 2.5mm にそろうので、そろった数字を出す */
    try { save(); } catch(x){}
    if (why === "moved") why = "部屋の壁の面から " + txt969(S9).replace(/[←→↑↓]/g, "").trim() + " に動かしました（戻すで戻せます）";
    try { window.dispatchEvent(new CustomEvent("mado-change", { detail: { src: "app", ops: null } })); } catch(x){}
    try { if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()) RITTAI.sync(); } catch(x){}
    if (why) say(why);
    setTimeout(function(){ if (si >= 0 && S.sashes[si] === sa) openSash(si); }, 0);
  };
  window.KAKU3 = {
    adj: ADJ753,   /* CAD-753 */
    fin: { wall: function(p, opt){ return finWall(p, null, opt); },
      /* CAD-839：続けて貼る（立体で、次に触った壁へ同じ物）。part＝一部分（引っ張って大きさ）、face＝その面ぜんぶ */
      part839: function(p, it, cat){ wall3d755 = true; cur839 = cat || null; placePart839(it, p, null); },
      face839: function(p, it){ var K2 = window.KAKU2, r = (K2 && K2.acc829) ? K2.acc829(p, "cat") : { ok: false };
        if (r.ok && r.fi >= 0 && S.fx[r.fi]){ S.fx[r.fi].pat = "cat"; S.fx[r.fi].cat = catOf839(it); try { save(); } catch(e){} redraw744(); return { ok: true }; }
        return { ok: false, why: r.why }; }, floor3d: function(p, nm){ return finFloor3d(p, nm); }, part3d: function(p, fk, nm, spec){ return part3d744(p, fk, nm, spec); }, stopRect: function(){ stopRect744(); }, startRect: function(fk, nm){ startRect744(fk || "flCF", nm || "CF"); }, arm: function(fk){ return arm810Set(fk || null); }, armed: function(){ return arm810 ? arm810.fk : null; }, tracing: function(){ return !!rect744; }, stroke: function(){ return rect744 ? (rect744.sp || []) : null; }, aim: function(){ return rect744 ? fromPlan813(rect744.stage === "aim" ? rect744.aim : rect744.org) : null; } },   /* CAD-744。CAD-795：なぞって囲む（startRect） */
    v: VER, stage: "描く3",
    state: function(){ return { attached: !!A, usable: usable(), editing: editing, pad: padOpen(), edge: (typeof HB !== "undefined" && HB) ? HB.__edgeSel : null, unknown: unk() }; },
    open: open, edgeAt: function(x, y){ return A ? edgeAt([x, y]) : -1; }, dimEdgeAt: function(x, y){ return A ? dimEdgeAt([x, y]) : -1; },
    sashSize: function(i){ var sa = (S.sashes || [])[i]; if (!sa) return false; sashObj = sa; sizeSheet(); return true; },   /* CAD-723：立体から大きさ */
    room: function(cid){ return openRoom(cid); }, roomNow: function(){ return roomCid; } /* CAD-893 */, roomClose: closeRoom, thing: function(kind, i){ return openThing(kind, i); }, thingClose: closeThing, sash: function(i){ return openSash(i); }, sashClose: closeSash, sashAt: function(x, y){ return A ? sashAt([x, y]) : -1; },
    part: function(i){ return openPart(i); }, partState: function(st){ return setSt(st); }, partClose: closePart, partSel: function(){ return partSel; },
    floor: function(fk){ return setFloor(fk); }, domaDz: function(v){ return setDz(v); }, roomDims: function(){ return roomDims(roomObj(roomCid)).map(function(en){ return { dim: en.dim, cur: en.cur, side: en.side }; }); }, roomDim: function(dim, v){ var en = roomDims(roomObj(roomCid)).filter(function(x){ return x.dim === dim; })[0]; return en ? applyDim(en, v) : null; }, acc: function(k, v){ return setAcc(k, v); }, tare: function(i){ return openTare(i); }   /* CAD-687・688 */
  };
})();
