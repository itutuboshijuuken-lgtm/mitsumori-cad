
/* ---------- 👆 新築をさわって覚える：小さな家を、自分で作る案内 ---------- */
(function(){
  const KEY = "gosei-nbtut-v1";
  const $ = id => document.getElementById(id);
  const Q = s => { try { return document.querySelector(s); } catch(e){ return null; } };
  function fire(el){ if (!el) return; if (typeof el.onclick === "function"){ try { el.onclick(); return; } catch(e){} } try { el.click(); } catch(e){} }
  const QA = s => { try { return Array.prototype.slice.call(document.querySelectorAll(s)); } catch(e){ return []; } };
  const tutDone = () => { try { return !!localStorage.getItem(KEY); } catch(e){ return false; } };
  HB.__nbTutDone = tutDone;

  /* CAD-91：入口ボタン（👆 新築をさわって覚える）は廃止。練習の開始は
     CAD-33 の自動開始と、新規ダイアログ・「練習をもう一度」からの
     startNbTut() 呼び出しが担う（ボタンに依存する開始経路は無い）。 */

  let on = false, T = 0, CI = -1, PH = 0, phaseAt = 0;
  let ring = null, bub = null, ghost = null, card = null, spot = null, skipBtn = null;
  let _save = null, bakPJ = null, bakStep = 1, bakS = null;
  let B = {}, lastR = null, tutRoomPt = null, entObj = null;

  const sashN = () => (S.sashes || []).length;
  const ceilN = () => (S.lights || []).filter(l => l.k === "ceil").length;
  const fxN = k => (S.fx || []).filter(f => f.k === k).length;
  const hasToilet = () => (S.zones || []).some(z => z.k === "toilet");
  const hasWc = () => (S.tenken || []).some(o => o.k === "wc");
  const wcIdx = () => (S.tenken || []).findIndex(o => o.k === "wc");
  const wcObj = () => { const i = wcIdx(); return i >= 0 ? S.tenken[i] : null; };
  const pickOpen = () => { const m = $("modal"); return !!(m && !m.hidden && Q("#mbox [data-po]")); };
  const estIsOpen = () => { const d = $("estMore"); return !!(d && d.open); };
  const enclOn = () => { try { return typeof enclMode !== "undefined" && !!enclMode; } catch(e){ return false; } };
  const enclHas = () => { try { return typeof encl !== "undefined" && !!(encl && encl.r); } catch(e){ return false; } };
  const enclPick = () => { try { return (typeof encl !== "undefined" && encl) ? encl.pick : null; } catch(e){ return null; } };
  const enclIsNew = () => { try { return typeof enclNew !== "undefined" && enclNew === true; } catch(e){ return false; } };
  const fxPend = () => { try { return typeof fxPending !== "undefined" ? fxPending : null; } catch(e){ return null; } };
  const ltIs = k => { try { return typeof ltTool !== "undefined" && ltTool === k; } catch(e){ return false; } };
  const toolIs = k => { try { return typeof toolOpen !== "undefined" && toolOpen === k; } catch(e){ return false; } };
  function nav(n){ try { if (step !== n) go(n); } catch(e){} }

  function openRoomView(){
    try { go(6); } catch(e){}
    try { if (tutRoomPt) S.roomPt = tutRoomPt; } catch(e){}
    try { if (typeof drawRoom === "function") drawRoom(); } catch(e){}
  }
  function closeRoomView(){
    try { S.roomPt = null; } catch(e){}
    const eb = $("elevBox"); if (eb){ eb.style.display = "none"; eb.innerHTML = ""; }
    const iso = $("iso"); if (iso && iso.parentNode) iso.parentNode.hidden = false;
    const rl = $("rotL"); if (rl && rl.parentNode) rl.parentNode.hidden = false;
    const fb = $("fxBar"); if (fb) fb.hidden = true;
  }
  function findRoomPt(){
    try {
      if (lastR) tutRoomPt = [(lastR.x0 + lastR.x1) / 2, (lastR.y0 + lastR.y1) / 2];
      if (tutRoomPt && roomAt(tutRoomPt[0], tutRoomPt[1])) return;
      const R = roomsCalc(); let best = null;
      (R.rooms || []).forEach(r => { if (!best || r.area > best.area) best = r; });
      if (best && best.p) tutRoomPt = best.p.slice();
    } catch(e){}
  }
  function findEntrance(){
    const i = (S.sashes || []).findIndex(s => /玄関/.test(s.cat || ""));
    entObj = i >= 0 ? S.sashes[i] : null;
    return i;
  }
  function selEntrance(){
    const i = (S.sashes || []).indexOf(entObj);
    if (i < 0) return false;
    if (!sel || sel.t !== "o" || sel.i !== i){ sel = {t: "o", i: i}; try { drawPlan(); } catch(e){} }
    return true;
  }
  function tsuboCand(){
    const bs = QA("#tsuboOpts [data-ts]");
    return bs.find(b => /2\.5間|4,550/.test(b.textContent || "")) || bs[2] || bs[0] || null;
  }
  /* 押す場所を、その時の状態に合わせて返す（押す→タップの2段構え） */
  function winSel(){
    if (!toolIs("win")) return '[data-tt="win"]';
    if (!HB.__put || !/腰窓/.test(HB.__put.label || "")) return '#toolCh [data-tool="winK"]';
    return "#plan";
  }
  function genSel(){
    if (!toolIs("win")) return '[data-tt="win"]';
    if (!HB.__put || !/玄関/.test(HB.__put.label || "")) return '#toolCh [data-tool="genO"]';
    return "#plan";
  }
  function armWinK(e){ HB.__pickSash = e; HB.__sashAct = null; sel = null; HB.__put = {g: "win", label: "腰窓 " + e.name, fn: () => addStdOpening("winK")}; try { drawToolsUI(); } catch(err){} }
  function doorSel(){
    if (!toolIs("door")) return '[data-tt="door"]';
    if (!HB.__put || HB.__put.g !== "door") return '#toolCh [data-tool="door"]';
    return "#plan";
  }
  function depI(){
    if (!S.edges) return -1;
    let bi = -1, bv = Infinity;
    S.edges.forEach((e, i) => { if (i !== B.edgeI && !e.auto && (+e.v || 0) < bv){ bv = +e.v || 0; bi = i; } });
    return bi;
  }
  function wcSel(){
    if (!toolIs("etc")) return '[data-tt="etc"]';
    if (!HB.__put || HB.__put.g !== "etc") return '#toolCh2 [data-tk="wc"]';
    return "#plan";
  }
  function clSel(){
    if (!toolIs("light")) return '[data-tt="light"]';
    if (!ltIs("ceil")) return '#toolCh3 [data-lt="ceil"]';
    if (pickOpen()) return '#mbox [data-po="new"]';
    return "#plan";
  }
  function clSub(){
    if (!toolIs("light")) return "「照明」を押してください";
    if (!ltIs("ceil")) return "「CL」を押してください（CL＝シーリングライト、天井の照明です）";
    if (pickOpen()) return "「新設」を押してください";
    return "平面の、付けたい所をタップしてください（タップすると、新設か既存かを聞かれます）";
  }
  function nmSel(){ const m = $("modal"); return (m && !m.hidden && Q("#mbox [data-rn]")) ? '#mbox [data-rn="リビング"]' : "#roomBar [data-nm]"; }
  function nmSub(){ const m = $("modal"); return (m && !m.hidden && Q("#mbox [data-rn]")) ? "たとえば「リビング」を選んでください（あとから変えられます）" : "上の「名前」を押してください"; }
  function swSel(){ return fxPend() !== "switch" ? '#fxMenu [data-fk="switch"]' : "#elevBox"; }
  function swSub(){ return fxPend() !== "switch" ? "下の「スイッチ」を押してください" : "壁の面を、タップしてください"; }
  function shSel(){ return fxPend() !== "shikkui" ? '#fxMenu [data-fk="shikkui"]' : "#elevBox"; }
  function shSub(){ return (fxPend() !== "shikkui" ? "下の「漆喰」を押してください。" : "塗りたい壁の面を、タップしてください。") + "漆喰の分は、見積で別に拾われます"; }

  const STEPS = [
    /* 1 なぞる */
    { say: "指で家の形を、なぞるだけ",
      enter(){ nav(1); },
      fix(){ if (S.edges && S.edges.length >= 3){ const cc = S.edges.length === 4 && Math.round(+S.edges[0].v || 0) === 4550 && Math.round(+S.edges[1].v || 0) === 3640 && Math.round(+S.edges[2].v || 0) === 4550 && Math.round(+S.edges[3].v || 0) === 3640; if (!cc){ S.edges = [{d: "R", v: 4550, set: true}, {d: "D", v: 3640, set: true}, {d: "L", v: 4550, set: false}, {d: "U", v: 3640, set: false}]; S.house = -1; try { solve(); } catch(e){} } } },
      phases: [{ sub: "点線の家を、指でぐるっと一周なぞってください。線は、自動でまっすぐにそろいます（練習では、なぞると決まった家の形になります。むずかしければ、下のボタンで四角の家になります）", sel: "#draw", ringBig: true, noRing: true,
                 done(){ return !!(S.edges && S.edges.length >= 3); },
                 next: "四角で進む",
                 nextFn(){ if (!S.edges || S.edges.length < 3){ S.edges = [{d: "R", v: 4550, set: true}, {d: "D", v: 3640, set: true}, {d: "L", v: 4550, set: false}, {d: "U", v: 3640, set: false}]; S.house = -1; try { solve(); } catch(e){} try { go(2); } catch(e){} } } }] },
    /* 2 寸法を指定して直す */
    { say: "寸法は、点滅した所を指定して直します",
      enter(){ if (S.edges) nav(2); B.edgeI = -1; B.seqClr = 0; },
      fix(){ if (B.edgeI < 0 && S.edges && S.edges.length){ let bi = 0; S.edges.forEach((e, i) => { if ((+e.v || 0) > (+S.edges[bi].v || 0)) bi = i; }); B.edgeI = bi; }
        if ((PH === 1 || PH === 5) && !B.seqClr){ const pd = $("pad"); if (pd && !pd.hidden){ B.seqClr = 1; try { padStr = ""; padQLast = ""; padShow(); } catch(e){} } }
        if (PH !== B.lastPH){ B.lastPH = PH; if (PH === 5) B.seqClr = 0; } },
      phases: [
        { sub: "図の上で、いちばん長い辺の数字が、点滅しています。タップすると、数字のパッドが出ます", sel(){ return B.edgeI >= 0 ? '#plan g[data-edge="' + B.edgeI + '"]' : "#plan g[data-edge]"; },
          done(){ const pd = $("pad"); return !!(pd && !pd.hidden); }, next: "次へ",
          nextFn(){ const r = B.edgeI >= 0 ? Q('#plan g[data-edge="' + B.edgeI + '"]') : Q("#plan g[data-edge]"); if (r) r.click(); } },
        { say: "ボタンを組み合わせて、5,460にします", sub: "上の段の「3,640」を押してください。数字は、空っぽにしてあります", sel(){ const pd = $("pad"); return (pd && !pd.hidden) ? "#padStd button:nth-child(6)" : (B.edgeI >= 0 ? '#plan g[data-edge="' + B.edgeI + '"]' : "#plan g[data-edge]"); },
          done(){ const r = $("padRes"); if (!r) return false; const v = parseFloat(String(r.textContent || "").replace(/,/g, "")); return v >= 3640; }, next: "次へ",
          nextFn(){ const b = Q("#padStd button:nth-child(6)"); if (b) b.click(); } },
        { say: "足されて、増えていきます", sub: "次に「1,820」を押してください。3,640＋1,820で、5,460になります", sel: "#padStd button:nth-child(4)",
          done(){ const r = $("padRes"); if (!r) return false; const v = parseFloat(String(r.textContent || "").replace(/,/g, "")); return v >= 5460; }, next: "次へ",
          nextFn(){ const b = Q("#padStd button:nth-child(4)"); if (b) b.click(); } },
        { say: "「決定」を押してください", sub: "この辺の長さは、5,460mmで決まります", sel(){ const pd = $("pad"); return (pd && !pd.hidden) ? '#pad [data-k="ok"]' : (B.edgeI >= 0 ? '#plan g[data-edge="' + B.edgeI + '"]' : "#plan g[data-edge]"); },
          done(){ const pd = $("pad"); return B.edgeI >= 0 && !!(S.edges && S.edges[B.edgeI] && S.edges[B.edgeI].set && +S.edges[B.edgeI].v >= 5460) && !(pd && !pd.hidden); }, next: "次へ",
          nextFn(){ const ok = Q('#pad [data-k="ok"]'); if (ok) ok.click(); } },
        { sub: "次に、図の上で、短い方の辺の数字をタップしてください。その辺を、3,640にします", sel(){ const i = depI(); return i >= 0 ? '#plan g[data-edge="' + i + '"]' : "#plan g[data-edge]"; },
          done(){ const pd = $("pad"); return !!(pd && !pd.hidden); }, next: "次へ",
          nextFn(){ const i = depI(); const r = i >= 0 ? Q('#plan g[data-edge="' + i + '"]') : Q("#plan g[data-edge]"); if (r) r.click(); } },
        { say: "短い方の辺も、指定して直します", sub: "「3,640」を押してください。数字は、空っぽにしてあります", sel(){ const pd = $("pad"); return (pd && !pd.hidden) ? "#padStd button:nth-child(6)" : (depI() >= 0 ? '#plan g[data-edge="' + depI() + '"]' : "#plan g[data-edge]"); },
          done(){ const r = $("padRes"); if (r){ const v = parseFloat(String(r.textContent || "").replace(/,/g, "")); if (v >= 3640) return true; } return false; }, next: "次へ",
          nextFn(){ const b = Q("#padStd button:nth-child(6)"); if (b) b.click(); } },
        { say: "「決定」を押してください", sub: "この辺の長さは、3,640mmで決まります。これで、家の形は5,460×3,640（6坪）になります", sel(){ const pd = $("pad"); return (pd && !pd.hidden) ? '#pad [data-k="ok"]' : (depI() >= 0 ? '#plan g[data-edge="' + depI() + '"]' : "#plan g[data-edge]"); },
          done(){ const pd = $("pad"); return !(pd && !pd.hidden) && (S.edges || []).some((e, ix) => ix !== B.edgeI && e.set && +e.v === 3640); }, next: "次へ",
          nextFn(){ const ok = Q('#pad [data-k="ok"]'); if (ok) ok.click(); } }] },
    /* 3 部屋 */
    { say: "部屋を作ります",
      enter(){ nav("M"); B.rec6 = (S.roomRecs || []).length; },
      fix(){ if (PH === 1 && typeof encl !== "undefined" && encl && encl.r && !encl.edit){ encl.r.x0 = 4095; encl.r.y0 = 0; encl.r.x1 = 5460; encl.r.y1 = 1820; encl.r.ax0 = false; encl.r.ay0 = true; encl.r.ax1 = true; encl.r.ay1 = false; } },
      phases: [
{ sub: "「👆なぞる」を押してください", sel: '[data-tt="encl"]', done(){ return enclOn(); }, next: "次へ" },
{ sub: "右上の、点線の四角を、指でぐるっと囲ってください。そこに、トイレの部屋を作ります（練習では、囲むと決まった大きさになります）", sel: "#plan", ringBig: true, ghost: true, noRing: true, ghostRect: [4095, 0, 5460, 1820], done(){ return enclHas(); }, next: "次へ" },
{ sub: "「部屋」と「壁：新設」は、最初から選ばれています。そのまま「決定」を押すと、部屋ができます", sel: "#ecOkN", done(){ return (S.roomRecs || []).length > (B.rec6 || 0); }, next: "次へ" }
] },
    /* 4 ドア */
    { say: "ドアも、壁をタップして置けます",
      enter(){ B.sash0 = sashN(); B.dFlip0 = undefined; },
      fix(){ if (Array.isArray(S.sashes)){ const bad = S.sashes.filter(x => /ドア/.test(x.cat || "") && !(x.host && x.host.t === "p")); if (bad.length){ S.sashes = S.sashes.filter(x => bad.indexOf(x) < 0); try { drawPlan(); } catch(e){} } }
        if (PH === 1){ const di = (S.sashes || []).findIndex(x => /ドア/.test(x.cat || "") && x.host && x.host.t === "p"); if (di >= 0){ const d = S.sashes[di]; if (B.dFlip0 === undefined){ try { const seg = hostSeg(d.host); if (seg){ const A = seg[0], Bp = seg[1]; const ux = (Bp[0] - A[0]) / (Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1); const northBit = ux > 0 ? 1 : 0; const eastBit2 = A[0] > Bp[0] ? 0 : 1; d.flip = northBit | (eastBit2 << 1); } } catch(e){} B.dFlip0 = d.flip || 0; } if (!(sel && sel.t === "o" && sel.i === di)){ sel = {t: "o", i: di}; try { drawPlan(); } catch(e){} } } } },
      phases: [
{ spot(){ return (HB.__put && HB.__put.g === "door") ? {x: 4777, y: 1820} : null; }, sub(){ if (!toolIs("door")) return "まず、下の「建具」を押してください"; if (!HB.__put || HB.__put.g !== "door") return "「ドア」を押してください。選ぶと、置けるようになります"; return "ドアを置く場所が、仕切りの上で丸く光っています。そこをタップしてください。これは室内のドアで、玄関とは別物です。見積でも、別々に数えます"; }, sel: doorSel, done(){ return sashN() > B.sash0; }, next: "置かずに次へ" },
{ say: "置いたドアは、反転できます", sub: "下の「⟳ 向き」を押してください。ドアの開く向きが、反対になります。開けたい向きを変えたい時に使います", sel: "#sbFlip",
          done(){ const d = (S.sashes || []).find(x => /ドア/.test(x.cat || "") && x.host && x.host.t === "p"); return !!(d && B.dFlip0 !== undefined && ((d.flip || 0) & 1) !== (B.dFlip0 & 1)); } }
] },
    /* 5 便器 */
    { say: "便器を置くと、見積に入ります",
      enter(){ nav("M"); B.wcNorm = 0; },
      fix(){ if (PH === 4 && !B.wcNorm){ const o = wcObj(); if (o){ B.wcNorm = 1; o.dir = "n"; o.y = 550; try { drawPlan(); } catch(e){} } }
        if (Array.isArray(S.tenken)){ const ws = []; S.tenken.forEach((o, i) => { if (o.k === "wc") ws.push(i); }); const keep = ws.find(i => { const o = S.tenken[i]; return o.x > 4045 && o.x < 5510 && o.y > -50 && o.y < 1870; }); const drop = ws.filter(i => i !== keep); if (drop.length){ S.tenken = S.tenken.filter((o, i) => drop.indexOf(i) < 0); if (sel && sel.t === "k" && drop.indexOf(sel.i) >= 0) sel = null; try { drawPlan(); } catch(e){} } } },
      phases: [
{ say: "便器を置くと、見積に入ります", sub(){ if (!toolIs("etc")) return "まず、下の「その他」を押してください"; return "「その他」の「便器」を押してください。選ぶと、置けるようになります"; }, sel: wcSel,
          done(){ return !!(HB.__put && HB.__put.g === "etc"); }, next: "次へ" },
{ spot(){ return (HB.__put && HB.__put.g === "etc") ? {x: 4500, y: 300} : null; }, sub: "便器を置く場所が、丸く光っています。そこをタップしてください。いちばん近い壁に、背中をつけて置かれます", sel: wcSel, done(){ return hasWc(); }, next: "置かずに次へ" },
{ say: "置くのは、ここまで", sub: "光っている「便器」を、もう一度押してください。押すまでは、同じ物が続けて置ける状態です。置き終わったら、これで終えます", sel(){ return '#toolCh2 [data-tk="wc"]'; },
          done(){ return !HB.__put; }, next: "次へ",
          nextFn(){ const b = Q('#toolCh2 [data-tk="wc"]'); if (b) b.click(); } },
{ say: "置いた物は、あとから直せます", sub: "置いた便器をタップしてください。選ぶと、下にボタンが出ます", sel(){ const i = wcIdx(); return i >= 0 ? '[data-tk2="' + i + '"]' : "#plan"; },
          done(){ const o = wcObj(); return !!(o && sel && sel.t === "k" && S.tenken[sel.i] === o); }, next: "次へ",
          nextFn(){ const i = wcIdx(); if (i >= 0){ sel = {t: "k", i: i}; try { drawPlan(); } catch(e){} } } },
{ say: "芯に合わせたい時は", sub: "光っている矢印で、便器を部屋の芯（真ん中の線）に合わせてください。行きすぎる前に、自動で芯に留まります。合うと、緑で「ぴったり」と出ます。矢印は長押しすると、連続で動きます。「10mm」の所を押すと、動く単位を100mmなどに変えられます", sel(){ const o = wcObj(); return (o && o.x < 4777.5) ? '#selBar [data-ar="1,0"]' : '#selBar [data-ar="-1,0"]'; },
          done(){ const o = wcObj(); return !!(o && Math.abs(o.x - 4777.5) <= 5); } },
{ sub: "下の「✓ 決定」を押してください。トイレ本体の値段と工事費も加算されるので、見積の金額が大きく変わる、大事なアイコンです", sel: "#sbOk", done(){ return !sel; }, next: "次へ",
          nextFn(){ const b = Q("#sbOk"); if (b) b.click(); } },
] },
    /* 4 床仕様 */
    { say: "トイレの床は、クッションフロアにします",
      enter(){ nav("M"); },
      fix(){ if (Array.isArray(S.tatami)){ const keep = S.tatami.filter(r => !r.fk || ((r.x0 + r.x1) / 2 > 4095 && (r.y0 + r.y1) / 2 < 1820)); if (keep.length !== S.tatami.length){ S.tatami = keep; try { drawPlan(); } catch(e){} } }
        if (PH === 3){ try { const p = $("floorPanel"); if (p && (p.hidden || p.style.display === "none")){ HB.__floorTab = true; p.hidden = false; p.style.display = "flex"; } } catch(e){} } },
      phases: [
{ sub: "下の「床仕様」を押してください", sel: "#floorBtn", done(){ const p = $("floorPanel"); return !!(p && !p.hidden); }, next: "次へ",
          nextFn(){ const b = Q("#floorBtn"); if (b) b.click(); } },
{ say: "床の種類を選びます", sub: "「クッションフロア」を押してください", sel: '#floorPanel [data-flk="flCF"]', done(){ return HB.__floorArm === "flCF"; }, next: "次へ",
          nextFn(){ const b = Q('#floorPanel [data-flk="flCF"]'); if (b) b.click(); } },
{ spot(){ return HB.__floorArm ? {x: 4777, y: 1300} : null; }, say: "部屋をタップすると、全部その床になります", sub: "トイレの部屋の中が、丸く光っています。そこをタップしてください", sel: "#plan",
          done(){ return (S.tatami || []).some(r => r.fk === "flCF"); }, next: "次へ" },
{ sub: "できました。床は、部屋ごとにこうして決めます。最後に「やめる」を押して、床の指定を終えてください", sel: '#floorPanel [data-flk=""]', done(){ return !HB.__floorArm; }, next: "次へ",
          nextFn(){ const b = Q('#floorPanel [data-flk=""]'); if (b) b.click(); } }
] },
    /* 6 玄関 */
    { say: "玄関も、同じく壁をタップ",
      enter(){ B.sash0 = sashN(); },
      fix(){ if (PH <= 1 && HB.__put && !/玄関/.test(HB.__put.label || "")){ try { if (HB.__putOff) HB.__putOff(); } catch(e){} }
        if (Array.isArray(S.sashes)){ const bad = S.sashes.filter(x => /玄関/.test(x.cat || "") && !(x.host && x.host.t === "e" && x.host.i === 2)); if (bad.length){ S.sashes = S.sashes.filter(x => bad.indexOf(x) < 0); try { drawPlan(); } catch(e){} } } },
      phases: [
{ spot(){ return (HB.__put && /玄関/.test(HB.__put.label || "")) ? {x: 4750, y: 3640} : null; }, sub(){ if (!toolIs("win")) return "まず、下の「窓・玄関」を押してください"; if (!HB.__put || !/玄関/.test(HB.__put.label || "")) return "「玄関親子」を押してください。選ぶと、置けるようになります"; return "玄関を置く場所が、下の壁で丸く光っています。そこをタップしてください。玄関ドアは、室内のドアとは別物で、値段も高く、見積でも別の行になります"; }, sel: genSel, done(){ return sashN() > B.sash0; }, next: "置かずに次へ" }
],
      leave(){ findEntrance(); } },
    /* 7 玄関を動かす */
    { say: "選んだ物は、動かせます",
      enter(){ findEntrance(); B.hinge0 = undefined; B.sheetSeen = false; if (entObj){ selEntrance(); B.pos0 = JSON.stringify([entObj.pos, entObj.host]); if (B.entHN === undefined){ B.entHN = 1; try { const seg = hostSeg(entObj.host); if (seg){ const A = seg[0], Bp = seg[1]; const westBit = A[0] > Bp[0] ? 1 : 0; entObj.flip = ((entObj.flip || 0) & 1) | (westBit << 1); } } catch(e){} } } },
      fix(){ if (entObj) selEntrance(); if (PH === 2 && $("modal") && !$("modal").hidden) B.sheetSeen = true;
        if (PH === 2 && entObj && B.hinge0 === undefined) B.hinge0 = (entObj.flip || 0) & 2;
        try { const sv = $("plan"); if (entObj && sv && HB.__planT && sv.createSVGPoint){ const seg = hostSeg(entObj.host); if (seg){ const T = HB.__planT, q = sv.createSVGPoint(); q.x = ((seg[0][0] + seg[1][0]) / 2) * T.s + T.ox; q.y = ((seg[0][1] + seg[1][1]) / 2) * T.s + T.oy; const p = q.matrixTransform(sv.getScreenCTM()); const card = (typeof mCard === "function" ? mCard() : null) || sv.closest(".card") || sv.parentElement; const cr = card.getBoundingClientRect(), br = bub.getBoundingClientRect(); const hidden = (p.y > br.top - 8 && p.y < br.bottom + 8 && p.x > br.left - 8 && p.x < br.right + 8) || p.y > cr.bottom - 8 || p.y < cr.top + 8; if (hidden && card.scrollHeight > card.clientHeight + 4){ card.scrollTop += Math.round(p.y - (cr.top + cr.height * 0.45)); } } } } catch(e){} },
      phases: [
{ bubTop: true, sub: "下の矢印で、玄関を動かしてみてください（壁に沿って動きます）。押しっぱなしで、続けて動きます", sel(){ return entObj && entObj.host && entObj.host.t === "e" && /D|U/.test(((S.edges || [])[entObj.host.i] || {}).d || "") ? '#selBar [data-ar="0,1"]' : '#selBar [data-ar="1,0"]'; },
                 done(){ return !entObj || JSON.stringify([entObj.pos, entObj.host]) !== B.pos0; }, next: "次へ" },
{ bubTop: true, say: "動く寸法も、変えられます", sub: "下の「○○mm」のボタンをタップすると、矢印1回で動く寸法を変えられます（5・10・100・455mm）。細かく直す時は、小さい数字にします", sel: "#sbStep", done(){ return Date.now() - phaseAt > 2500; }, next: "次へ" },
{ bubTop: true, sub(){ const m = $("modal"); if (m && !m.hidden) return "細かい設定が出ます。いまは「戻る」で閉じてください"; if (!B.sheetSeen) return "名前の所を押すと、細かい設定が出ます。名前を押してください"; return "吊り元は、下の「吊元」でも変えられます。押すと、吊り元が左右反対になります"; },
          sel(){ const m = $("modal"); if (m && !m.hidden) return "#csNo"; if (!B.sheetSeen) return "#selBar .r1 > span"; return "#sbHinge"; },
          done(){ return !entObj || (((entObj.flip || 0) & 2) !== (B.hinge0 & 2)); }, next: "次へ" }
] },
    /* 10 窓 */
    { say: "窓は、置く前に大きさを選びます",
      enter(){ nav("M"); B.sash0 = sashN(); B.wszOpen = 0; B.wszIdx = -1; try { $("modal").hidden = true; } catch(e){} },
      fix(){
        if (Array.isArray(S.sashes)){ const bad = S.sashes.filter(x => x.host && x.host.t === "e" && /窓|掃き出し/.test(x.cat || "") && x.host.i !== 0 && x.host.i !== 2); if (bad.length){ S.sashes = S.sashes.filter(x => bad.indexOf(x) < 0); try { drawPlan(); } catch(e){} } }
        if (PH === 1 && !B.wszOpen && HB.__put){ B.wszOpen = 1; HB.__put = null;
          try { const es = SASH.filter(q => TYPE_CATS.winK(q)); B.wszIdx = es.findIndex(q => q.name === "16509");
            $("mbox").innerHTML = "<h3>腰窓：大きさを選んでください</h3><p class=\"hint\" style=\"margin-top:0\">選んだ大きさで、続けて置けます</p>" + es.map((e, i) => '<button type="button" data-wsz="' + i + '" style="display:block;width:100%;text-align:left;margin:6px 0;min-height:44px">' + e.name + "（幅" + e.w + "・高さ" + e.h + "）</button>").join("") + '<button type="button" id="wszNo" style="display:block;width:100%;margin:6px 0;min-height:44px">×</button>';
            $("modal").hidden = false;
            $("mbox").querySelectorAll("[data-wsz]").forEach(x => x.onclick = () => { const e = es[+x.dataset.wsz]; $("modal").hidden = true; armWinK(e); });
            $("wszNo").onclick = () => { $("modal").hidden = true; };
          } catch(e){}
        }
        if (PH === 1 && B.wszOpen && !HB.__pickSash && !HB.__put){ try { const m = $("modal"); if (m && m.hidden) m.hidden = false; } catch(e){} }
        if (PH === 3 && !HB.__put && sashN() === (B.sash0 || 0) + 1 && HB.__pickSash){ try { armWinK(HB.__pickSash); } catch(e){} }
      },
      phases: [
{ sub(){ if (!toolIs("win")) return "まず、下の「窓・玄関」を押してください"; return "「腰窓」を押してください。窓は、置く前に大きさを選びます"; }, sel: winSel,
          done(){ return !!(HB.__put && /腰窓/.test(HB.__put.label || "")); }, next: "次へ" },
{ sub: "大きさを選んでください。「16509（幅1,690・高さ900）」を押してください", sel(){ return B.wszIdx >= 0 ? '#mbox [data-wsz="' + B.wszIdx + '"]' : "#mbox"; },
          done(){ return !!(HB.__pickSash && HB.__pickSash.name === "16509"); }, next: "次へ" },
{ spot(){ return HB.__put ? {x: 2047.5, y: 0} : null; }, sub: "北の壁の、光っている所をタップしてください。窓が付きます", sel: winSel,
          done(){ return sashN() > (B.sash0 || 0); }, next: "次へ" },
{ spot(){ return HB.__put ? {x: 2047.5, y: 3640} : null; }, sub: "同じ窓は、そのまま続けて置けます。南の壁の、光っている所をタップしてください", sel: winSel,
          done(){ return sashN() > (B.sash0 || 0) + 1; }, next: "次へ" }
] },
    /* 10 シーリング */
    { say: "天井に付く物は、平面図で確認できます",
      enter(){ nav("M"); B.ceil0 = ceilN(); },
      phases: [
{ spot(){ return clSel() === "#plan" ? {x: 2047, y: 2200} : null; }, sub: clSub, sel: clSel, done(){ return ceilN() > B.ceil0; }, next: "置かずに次へ" }
] },
    /* 12 スイッチ */
    { say: "スイッチは、室内図で確認できます",
      enter(){ findRoomPt(); closeRoomView(); openRoomView(); B.sw0 = fxN("switch"); },
      phases: [
{ spot(){ return (typeof fxPend === "function" && fxPend() === "switch") ? {el: "#elevBox .card svg", fx: 0.5, fy: 0.5} : null; }, sub: swSub, sel: swSel, done(){ return fxN("switch") > B.sw0; }, next: "置かずに次へ" }
] },
    /* 16 屋根 */
    { say: "屋根の形を変えると、母屋や束の拾いと、見積が変わります",
      enter(){ nav(3); },
      phases: [{ sub: "上の「寄棟」を押してください。母屋・棟木・小屋束・隅木の拾いが、形に合わせて変わります", sel: '[data-roof="yose"]', done(){ return S.roof === "yose"; }, next: "次へ" }] },
    /* 15 完成図 */
    { say: "窓のある壁は、窓の分が引かれて計算されます",
      enter(){ closeRoomView(); try { go(6); } catch(e){} },
      phases: [{ sub: "立体で、できあがりを見てください。窓のある壁は、窓の分だけ外壁が少なくなっています", sel: "#iso", ringBig: true, noRing: true,
                 done(){ return Date.now() - phaseAt > 3000; }, next: "見た" }] },
    /* 18 見積 */
    { say: "見積が、その場で出ます",
      enter(){ nav(5); },
      phases: [{ sub: "ドアと玄関は、別の行になっています（別物だからです）。行をタップすると、単価や数量を直せます", sel: "#estTop",
                 done(){ return Date.now() - phaseAt > 3500; }, next: "見た" }] },
    /* 19 工期 */
    { say: "全体の工期（日程）も、出ます",
      enter(){ nav(5); },
      phases: [
        { sub: "「くわしく」を開いてください", sel: "#estMore summary", done(){ return estIsOpen(); }, next: "次へ" },
        { sub: "工程表（目安）です。全体の工期と、工事ごとの日数が出ています。着工日を入れると、日付も出ます", sel: "#koutei", noRing: true,
          done(){ return Date.now() - phaseAt > 3000; }, next: "見た" }] },
    /* 20 書類 */
    { say: "書類まで、作れます",
      enter(){ nav(5); },
      phases: [{ sub: "「見積書を作る」を押してください。見積書・請求書・領収書・工事台帳、請負契約の書類まで作れます。別のアプリですが、ボタン1つで行き来できます。開いたら、見積書をタップして見てください", sel: "#toShorui",
                 done(){ const w = $("shoruiWrap"); return !!(w && !w.hidden) && Date.now() - phaseAt > 3500; }, next: "終わる" }] }
  ];

  function mk(){
    if (!ring){ ring = document.createElement("div"); ring.id = "nbRing"; ring.style.cssText = "position:fixed;z-index:99997;pointer-events:none;border:3px solid #FFC400;border-radius:12px;box-shadow:0 0 0 4px rgba(255,196,0,.35);animation:nbPulse 1s ease-in-out infinite"; document.body.appendChild(ring); }
    if (!bub){ bub = document.createElement("div"); bub.id = "nbBub"; bub.style.cssText = "position:fixed;left:12px;right:12px;z-index:99998;background:transparent;border:2px solid rgba(232,116,44,.9);color:#0B0E12;text-shadow:-1px 0 0 rgba(255,255,255,.95),1px 0 0 rgba(255,255,255,.95),0 -1px 0 rgba(255,255,255,.95),0 1px 0 rgba(255,255,255,.95),0 0 5px rgba(255,255,255,.95),0 0 9px rgba(255,255,255,.9);-webkit-text-stroke:.4px rgba(255,255,255,.6);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5"; document.body.appendChild(bub); }
    if (!$("nbSty")){ const st = document.createElement("style"); st.id = "nbSty"; st.textContent = "@keyframes nbPulse{0%,100%{opacity:1;border-color:#FF6A00;background:rgba(255,170,0,.22)}50%{opacity:.78;border-color:#FFC400;background:rgba(255,196,0,.10)}}@keyframes nbLineBlink{0%,100%{stroke-opacity:1}50%{stroke-opacity:.2}}#draw path.nbTracePulse{stroke:#E8742C;animation:nbLineBlink .9s ease-in-out infinite}#nbGhost svg path{animation:nbLineBlink .9s ease-in-out infinite}"; document.head.appendChild(st); }
  }
  function showGhost(rect){
    const pl = $("plan"); if (!pl) return;
    const r = pl.getBoundingClientRect(); if (!r.width) return;
    let box = null;
    if (rect){ try { const T = HB.__planT; if (T && pl.createSVGPoint && pl.getScreenCTM()){ const m = pl.getScreenCTM(); const pt = (mx, my) => { const q = pl.createSVGPoint(); q.x = mx * T.s + T.ox; q.y = my * T.s + T.oy; return q.matrixTransform(m); }; const p1 = pt(rect[0], rect[1]), p2 = pt(rect[2], rect[3]); box = { left: Math.min(p1.x, p2.x), top: Math.min(p1.y, p2.y), width: Math.abs(p2.x - p1.x), height: Math.abs(p2.y - p1.y) }; } } catch(e){} }
    const kind = box ? "rect" : "blob";
    if (ghost && ghost.dataset.k !== kind){ ghost.remove(); ghost = null; }
    if (!ghost){
      ghost = document.createElement("div"); ghost.id = "nbGhost"; ghost.dataset.k = kind; ghost.style.cssText = "position:fixed;z-index:99996;pointer-events:none";
      if (kind === "rect"){
        const P = "M4 4 H96 V71 H4 Z";
        ghost.innerHTML = `<svg viewBox="0 0 100 75" width="100%" height="100%" preserveAspectRatio="none"><path d="${P}" fill="rgba(255,196,0,.12)" stroke="#E0A800" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/><g><text x="-4" y="8" style="font-size:17px">👆</text><animateMotion dur="3.4s" repeatCount="indefinite" path="${P}"/></g><text x="50" y="41" text-anchor="middle" style="font-size:10px;font-weight:900;fill:#8A6100">ぐるっと</text></svg>`;
      } else {
        const P = "M30 30 C80 26 130 32 170 28 C174 70 168 110 172 150 C120 154 70 148 30 152 C26 110 32 70 30 30 Z";
        ghost.innerHTML = `<svg viewBox="0 0 200 180" width="100%" height="100%"><path d="${P}" fill="rgba(255,196,0,.15)" stroke="#E0A800" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/><g><text x="-6" y="10" style="font-size:30px">👆</text><animateMotion dur="3.4s" repeatCount="indefinite" path="${P}"/></g><text x="100" y="96" text-anchor="middle" style="font-size:15px;font-weight:900;fill:#8A6100">ぐるっと</text></svg>`;
      }
      document.body.appendChild(ghost);
    }
    if (box){ ghost.style.left = box.left + "px"; ghost.style.top = box.top + "px"; ghost.style.width = box.width + "px"; ghost.style.height = box.height + "px"; }
    else { const w = r.width * 0.42, h = w * 0.9; ghost.style.left = (r.left + r.width * 0.5) + "px"; ghost.style.top = (r.top + r.height * 0.5 - h * 0.2) + "px"; ghost.style.width = w + "px"; ghost.style.height = h + "px"; }
  }
  function hideGhost(){ if (ghost){ ghost.remove(); ghost = null; } }

  function paint(){
    if (HB.__inkActive) return;
    const st = STEPS[CI]; if (!st) return;
    const ph = st.phases[PH]; if (!ph) return;
    mk();
    const say = ph.say || st.say || "";
    const sub = (typeof ph.sub === "function" ? ph.sub() : (ph.sub || st.sub || ""));
    const key = CI + "|" + PH + "|" + say + "|" + sub + "|" + (ph.next || "");
    if (bub.dataset.k !== key){
      bub.dataset.k = key;
      bub.innerHTML = `<div style="color:#8A6100;font-size:11px;font-weight:700;display:inline-block;background:rgba(255,255,255,.55);border-radius:4px;padding:0 3px">${CI + 1} / ${STEPS.length}</div><b style="font-size:16px;background:rgba(255,255,255,.55);border-radius:4px;padding:0 3px;box-decoration-break:clone;-webkit-box-decoration-break:clone">👆 ${say}</b><div style="color:#141B24;font-weight:700;margin-top:2px;background:rgba(255,255,255,.55);border-radius:4px;padding:1px 3px">${sub}</div><div style="display:flex;gap:6px;margin-top:8px;justify-content:flex-end"><button type="button" data-nx style="min-height:36px;padding:0 10px;border-radius:8px;border:1px solid #C9D2DC;background:#fff;font-size:13px">やめる</button>${(CI === 0 && ph.next) ? `<button type="button" data-nn style="min-height:36px;padding:0 12px;border-radius:8px;border:0;background:#2563B0;color:#fff;font-size:13px;font-weight:700">${ph.next}</button>` : ""}</div>`;
      bub.querySelector("[data-nx]").onclick = function(){ showQuit(); };
  function showQuit(){
    if (document.getElementById("nbQuit")) return;
    HB.__nbQuitOpen = true;
    const q = document.createElement("div");
    q.id = "nbQuit";
    q.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(20,30,45,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    q.innerHTML = `<div style="background:#fff;border-radius:14px;padding:18px;max-width:320px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)">
      <b style="font-size:16px">チュートリアルを<br>終わりますか？</b>
      <p style="margin:10px 0 14px;font-size:13px;line-height:1.6;color:#5B6775">途中でも大丈夫です。<br>次に開いた時、また最初からできます。</p>
      <div style="display:flex;gap:8px">
        <button type="button" id="nbQuitNo" style="flex:1;min-height:44px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:15px;font-weight:700">まだ続ける</button>
        <button type="button" id="nbQuitYes" style="flex:1;min-height:44px;border-radius:10px;border:1px solid #C9D2DC;background:#fff;font-size:15px">終わる</button>
      </div></div>`;
    document.body.appendChild(q);
    q.querySelector("#nbQuitNo").onclick = function(){ HB.__nbQuitOpen = false; q.remove(); };
    q.querySelector("#nbQuitYes").onclick = function(){ HB.__nbQuitOpen = false; q.remove(); endTut(); };
  }
      const nn = bub.querySelector("[data-nn]");
      if (nn) nn.onclick = function(){ const p2 = (STEPS[CI] || {}).phases ? STEPS[CI].phases[PH] : null; if (p2 && p2.nextFn){ try { p2.nextFn(); } catch(e){} } advance(); };
    }
    if (ph.ghost) showGhost(ph.ghostRect); else hideGhost();
    const spotSpec = typeof ph.spot === "function" ? ph.spot() : ph.spot;
    if (spotSpec){
      if (!spot){ spot = document.createElement("div"); spot.id = "nbSpot"; spot.style.cssText = "position:fixed;z-index:99996;pointer-events:none;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:4px solid #FF6A00;background:rgba(255,170,0,.30);animation:nbPulse 1s ease-in-out infinite"; document.body.appendChild(spot); }
      let pt = null;
      try {
        if (spotSpec.el){ const e2 = Q(spotSpec.el); const r2 = e2 && e2.getBoundingClientRect(); if (r2 && r2.width) pt = [r2.left + r2.width * spotSpec.fx, r2.top + r2.height * spotSpec.fy]; }
        else { const sv = $("plan"); if (sv && HB.__planT && sv.createSVGPoint){ const T = HB.__planT; const q = sv.createSVGPoint(); q.x = spotSpec.x * T.s + T.ox; q.y = spotSpec.y * T.s + T.oy; const m = sv.getScreenCTM(); if (m){ const sp2 = q.matrixTransform(m); pt = [sp2.x, sp2.y]; } } }
      } catch(e){}
      if (pt){ spot.style.display = "block"; spot.style.left = pt[0] + "px"; spot.style.top = pt[1] + "px"; } else spot.style.display = "none";
      paint._spotPt = pt || null;
    } else if (spot){ spot.style.display = "none"; paint._spotPt = null; }
    let el = typeof ph.sel === "function" ? ph.sel() : (ph.sel ? Q(ph.sel) : null);
    if (typeof el === "string") el = Q(el);
    HB.__nbTutTarget = el || null;
    if (el && paint._lastEl !== el){ paint._lastEl = el; try { const rr = el.getBoundingClientRect(); const big = el.id === "plan" || el.id === "draw" || el.id === "elevBox" || el.id === "iso"; if (!big && rr.height && (rr.top < 60 || rr.bottom > window.innerHeight - 8)) el.scrollIntoView({ block: "nearest" }); } catch(e){} }
    const r = el && el.getBoundingClientRect();
    if (paint._spotPt){
      ring.style.display = "none";
      const bh = bub.offsetHeight || 130;
      const yy = paint._spotPt[1] < window.innerHeight * 0.5 ? Math.max(8, window.innerHeight - bh - 16) : 8;
      bub.style.top = yy + "px"; bub.style.bottom = "auto"; bub.style.left = "12px"; bub.style.right = "12px";
      paint._rk = "spot|" + key + "|" + (yy > 100 ? "b" : "t");
    } else if (r && r.width > 0 && r.height > 0 && !ph.noRing){
      ring.style.display = "block";
      const rk = Math.round(r.left) + "," + Math.round(r.top) + "," + Math.round(r.width) + "," + Math.round(r.height) + "|" + (ph.ringBig ? 1 : 0) + "|" + key;
      if (paint._rk !== rk){
        paint._rk = rk;
        ring.style.left = (r.left - 4) + "px"; ring.style.top = (r.top - 4) + "px";
        ring.style.width = (r.width + 8) + "px"; ring.style.height = (r.height + 8) + "px";
        ring.style.borderStyle = ph.ringBig ? "dashed" : "solid";
        const bh = bub.offsetHeight || 130;
        let y;
        if (ph.bubTop) y = 8;
        else if (ph.ringBig) y = Math.max(8, window.innerHeight - bh - 16);
        else if (r.bottom + bh + 16 < window.innerHeight) y = r.bottom + 12;
        else y = Math.max(8, r.top - bh - 12);
        bub.style.top = y + "px"; bub.style.bottom = "auto";
        bub.style.right = "auto";
        const bw = bub.offsetWidth || 320;
        bub.style.left = Math.max(12, Math.min(window.innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)) + "px";
      }
    } else {
      paint._rk = "";
      ring.style.display = "none";
      bub.style.left = "12px"; bub.style.right = "12px"; bub.style.top = "auto"; bub.style.bottom = "16px";
    }
    try {
      const want = (CI === 0 && PH === 0);
      document.querySelectorAll("#draw path.nbTracePulse").forEach(p => { if (!want) p.classList.remove("nbTracePulse"); });
      if (want){ const gg = Array.from(document.querySelectorAll("#draw > g")).find(x => x.querySelector("animateMotion")); const gp = gg && gg.querySelector("path"); if (gp && !gp.classList.contains("nbTracePulse")) gp.classList.add("nbTracePulse"); }
    } catch(e){}
  }
  function advance(){
    const st = STEPS[CI];
    if (st && PH < st.phases.length - 1){ PH++; phaseAt = Date.now(); if (bub) bub.dataset.k = ""; paint(); return; }
    if (st && st.leave){ try { st.leave(); } catch(e){} }
    CI++; PH = 0; phaseAt = Date.now();
    if (CI >= STEPS.length){ showEnd(); return; }
    try { if (HB.__putOff) HB.__putOff(); } catch(e){}
    if (CI !== 5){ try { if (HB.__floorArm){ fire(Q('#floorPanel [data-flk=""]')); } } catch(e){} }
    if (CI !== 7){ try { const ok = Q("#sbOk"); if (ok && typeof sel !== "undefined" && sel) fire(ok); } catch(e){} }
    const nx = STEPS[CI];
    if (nx.enter){ try { nx.enter(); } catch(e){} }
    if (bub) bub.dataset.k = "";
    paint();
  }
  function tick(){
    if (!on) return;
    if (HB.__nbQuitOpen) return;
    try {
      if (typeof encl !== "undefined" && encl && encl.r) lastR = {x0: encl.r.x0, y0: encl.r.y0, x1: encl.r.x1, y1: encl.r.y1};
      const st = STEPS[CI]; if (!st) return;
      if (CI !== 2 && typeof enclOff === "function"){ try { if ((typeof enclMode !== "undefined" && enclMode) || (typeof encl !== "undefined" && encl && (encl.r || encl.edit))) enclOff(); } catch(e){} }
      if (HB.__nbTutTarget && HB.__nbTutTarget.id === "plan" && typeof sel !== "undefined" && sel){ try { fire(Q("#sbOk")); } catch(e){} }
      if (st.fix){ try { st.fix(); } catch(e){} }
      const ph = st.phases[PH];
      if (ph && ph.done){ let d = false; try { d = !!ph.done(); } catch(e){} if (d){ advance(); return; } }
      paint();
    } catch(e){}
  }
  function ezRestore(){ try { document.body.classList.remove("nbtutRun"); const sy = document.getElementById("nbtutEzSty"); if (sy) sy.remove(); } catch(e){}
    try { if (B && B.easyWas !== undefined){ const wasD = B.easyWas === "0", nowD = localStorage.getItem("rcad_easy") === "0"; if (wasD !== nowD){ const ez = document.getElementById("ezBtn"); if (ez && ez.onclick) ez.onclick(); else { if (B.easyWas === null) localStorage.removeItem("rcad_easy"); else localStorage.setItem("rcad_easy", B.easyWas); document.body.classList.toggle("ezEasy", !wasD); } } } } catch(e){} }
  function showEnd(){
    ezRestore();
    try { localStorage.setItem("gosei-nbtut-done-v2", "1"); } catch(e){}
    HB.__nbTutTarget = null;
    hideGhost();
    [ring, bub, spot].forEach(x => x && x.remove()); ring = bub = spot = null;
    rmSkip();
    card = document.createElement("div");
    card.id = "nbEnd";
    card.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(20,30,45,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    card.innerHTML = `<div style="background:#fff;border-radius:14px;padding:18px;max-width:340px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)">
      <div style="font-size:26px">🎉</div>
      <b style="font-size:17px">できました！</b>
      <p style="margin:8px 0 4px;font-size:14px;line-height:1.6">なぞって、置いただけで、<br>家と見積と日程ができました。</p>
      <p style="margin:10px 0"><a href="#" id="nbDl" style="color:#2563B0;font-weight:700">アプリのダウンロードはこちら</a></p>
      <button type="button" id="nbOk" style="min-height:44px;padding:0 26px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:15px;font-weight:700">OK</button></div>`;
    document.body.appendChild(card);
    $("nbDl").onclick = function(e){ e.preventDefault(); try { toast("ダウンロードページは、準備中です"); } catch(e2){} };
    $("nbOk").onclick = function(){ endTut(); };
  }
  /* CAD-124：チュートリアル中はいつでも押せる「スキップ」を常時表示する。
     押した時の動きは、バブルの「やめる」と同じ終了確認（#nbQuit）を開くこと。
     本編（実際にやらないと進めない作り）は変えない。 */
  function mkSkip(){
    if (skipBtn) return;
    skipBtn = document.createElement("button");
    skipBtn.type = "button"; skipBtn.id = "nbSkip"; skipBtn.textContent = "スキップ ✕";
    skipBtn.style.cssText = "position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:99999;min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid #C9D2DC;background:rgba(255,255,255,.96);color:#33404F;font-family:inherit;font-size:13px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.2)";
    skipBtn.onclick = function(){ const nx = bub && bub.querySelector("[data-nx]"); if (nx && typeof nx.onclick === "function") nx.onclick(); else endTut(); };
    document.body.appendChild(skipBtn);
  }
  function rmSkip(){ if (skipBtn){ skipBtn.remove(); skipBtn = null; } }
  function startNbTut(){
    if (on) return;
    if ($("demoCap") || $("kindBox") || $("introBox") || HB.__coach || HB.__mcoach){
      try { toast("いまの案内が終わってから、始めてください"); } catch(e){}
      return;
    }
    /* 作業中の現場を退避（デモと同じ方式：保存を止めて、終わったら元に戻す） */
    _save = save; bakPJ = (typeof PJ !== "undefined" && PJ) ? PJ.cur : null;
    try { bakStep = step; } catch(e){ bakStep = 1; }
    try { bakS = JSON.parse(JSON.stringify(S)); } catch(e){ bakS = null; }
    save = function(){};
    HB.__noKind = true;
    try {
      const D = JSON.parse(JSON.stringify(DEF));
      S = Object.assign(D, {mode: "zo", genba: "チュートリアル：新築の家", sashes: [], extras: [], geya: []});
      S.sp = Object.assign({}, DEF.sp);
      if (!(S.extras || []).some(e => e.k === "shinchiku")){
        const e2 = {k: "shinchiku"};
        EXT.shinchiku.f.forEach(function(f){ e2[f[0]] = f[3]; });
        Object.assign(e2, JSON.parse(JSON.stringify(EXT.shinchiku.d)));
        S.extras.push(e2);
      }
      try { modeUI(); } catch(e){}
      try { go(1); } catch(e){}
    } catch(e){}
    on = true; HB.__nbtut = 1;
    CI = 0; PH = 0; phaseAt = Date.now(); B = {}; lastR = null; tutRoomPt = null; entObj = null;
    try { B.easyWas = localStorage.getItem("rcad_easy"); if (B.easyWas !== "0"){ const ez = document.getElementById("ezBtn"); if (ez && ez.onclick) ez.onclick(); else { localStorage.setItem("rcad_easy", "0"); document.body.classList.remove("ezEasy"); } } } catch(e){}
    try { if (!document.getElementById("nbtutEzSty")){ const sy = document.createElement("style"); sy.id = "nbtutEzSty"; sy.textContent = "body.nbtutRun.ezEasy #toolTabs [data-tt=\"light\"]{display:block!important} body.nbtutRun #fxMenu, body.nbtutRun #fxHint{display:block!important}"; document.head.appendChild(sy); } document.body.classList.add("nbtutRun"); } catch(e){}
    try { if (STEPS[0].enter) STEPS[0].enter(); } catch(e){}
    mk(); bub.dataset.k = ""; paint();
    try { mkSkip(); } catch(e){}
    clearInterval(T); T = setInterval(tick, 250);
  }
  function endTut(){
    ezRestore();
    try { document.querySelectorAll("#draw path.nbTracePulse").forEach(p => p.classList.remove("nbTracePulse")); } catch(e){}
    try { localStorage.setItem(KEY, "1"); } catch(e){}
    HB.__tutAutoDone = true;
    on = false; HB.__nbtut = 0; HB.__nbTutTarget = null; clearInterval(T);
    hideGhost();
    [ring, bub, card, spot].forEach(x => x && x.remove()); ring = bub = card = spot = null;
    rmSkip();
    const sw = $("shoruiWrap"); if (sw) sw.hidden = true;
    document.body.style.overflow = "";
    if (_save) save = _save;
    HB.__noKind = false;
    try { if (bakPJ) loadProject(bakPJ); } catch(e){ try { if (bakS) S = bakS; } catch(e2){} }
    try { modeUI(); } catch(e){}
    try { go(S && S.edges ? bakStep : 1); } catch(e){}
  }
  window.startNbTut = startNbTut;
})();

