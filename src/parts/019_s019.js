
/* ---------- 初めての人への説明と、サンプルの家 ---------- */
(function(){
  const KEY = "gosei-intro-v1";
  const CARDS = [
    ["🌱", "現場をこなすほど、一緒に成長するアプリ", "使うたびに、あなたの単価がたまって、見積があなた仕様になります。まずは5分、さわってみてください。"],
    ["👆", "① なぞる", "指で部屋の形をなぞると、自動でまっすぐにそろいます。数字は、あとで直せます。"],
    ["📐", "② 間取り", "ドア・窓・キッチンなどは、置くだけ。細かい内容は、あとで「仕様」の画面で決めます。"],
    ["🧾", "③ 見積", "寸法から、材料と金額が自動で出ます。お客様に見せるPDFも作れます。"],
    ["🏠", "④ 完成図", "できあがりを立体で見られます。お客様への説明に使えます。"]
  ];
  function sampleHouse(reuse, coach){
    window.__noKind = true; setTimeout(() => { window.__noKind = false; }, 600);
    if (reuse) S.genba = "サンプル：6畳の部屋のリフォーム"; else newProject("サンプル：6畳の部屋のリフォーム");
    S.mode = "rf";
    S.edges = [{d:"R",v:3640,set:true},{d:"D",v:2730,set:true},{d:"L",v:3640,set:false},{d:"U",v:2730,set:false}];
    S.house = -1; try { solve(); } catch(e){}
    S.sashes = [
      {cat:"腰窓", name:"16511", w:1690, h:1170, wall:0, n:1, price:0, drawn:true, host:{t:"e", i:0}, pos:975, flip:0},
      {cat:"室内ドア", name:"片開き", w:778, h:2033, wall:1, n:1, price:0, drawn:true, host:{t:"e", i:1}, pos:1700, flip:0}
    ];
    S.fx = [{k:"outlet", w:2, u:900, z:300}, {k:"accent", w:0, pat:"gray"}];
    save();
    if (coach){ go("M"); startCoach(); } else { go(5); toast("サンプルを開きました"); }
  }
  function close(){ const o = document.getElementById("introBox"); if (o) o.remove(); }
  function show(i){
    close();
    const last = i >= CARDS.length, c = CARDS[Math.min(i, CARDS.length - 1)];
    const o = document.createElement("div"); o.id = "introBox";
    o.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    const dots = CARDS.map((_, k) => `<span style="width:8px;height:8px;border-radius:50%;background:${k === i ? "#2563B0" : "#C9D2DC"};display:inline-block;margin:0 3px"></span>`).join("");
    o.innerHTML = `<div style="background:#fff;color:#1b2430;border-radius:16px;max-width:360px;width:100%;padding:22px 18px;text-align:center;font-family:inherit">
      <div style="font-size:44px;line-height:1.2">${c[0]}</div>
      <div style="font-size:20px;font-weight:800;margin:6px 0">${c[1]}</div>
      <p style="font-size:15px;line-height:1.6;margin:0 0 12px">${c[2]}</p>
      <div style="margin-bottom:14px">${dots}</div>
      <div style="display:flex;gap:8px">
        <button type="button" id="inSkip" style="flex:1;min-height:46px;border-radius:10px;border:1px solid #C9D2DC;background:#fff;font-size:15px">${i === CARDS.length - 1 ? "自分で始める" : "スキップ"}</button>
        <button type="button" id="inNext" style="flex:1.4;min-height:46px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:15px;font-weight:700">${i === CARDS.length - 1 ? "サンプルを見る" : "次へ"}</button>
      </div></div>`;
    document.body.appendChild(o);
    document.getElementById("inSkip").onclick = () => { try { localStorage.setItem(KEY, "1"); } catch(e){} close(); };
    document.getElementById("inNext").onclick = () => {
      if (i === CARDS.length - 1){ try { localStorage.setItem(KEY, "1"); } catch(e){} close(); sampleHouse(false, true); }
      else show(i + 1);
    };
  }

  /* ---- さわって覚える：アプリの前面に、押す場所の隣へ出る案内 ---- */
  const CSTEPS = [
    {sel: '[data-tt="encl"]', say: "まず、ここを押す", sub: "押したら、図の上を指でなぞります", done: () => typeof enclMode !== "undefined" && enclMode},
    {sel: '#stM svg', say: "図の上を、指で一周なぞる", sub: "ざっくりでOK。自動でまっすぐにそろいます。寸法はあとで数字で直せます", done: null, next: "なぞった"},
    {sel: '#stM svg', say: "窓を、指で触る", sub: "触ったものがピンクに光ります。これが「選んだ」印です", done: () => typeof sel !== "undefined" && sel && sel.t === "o", next: "触った"},
    {top: 134, sel: '#stM svg', say: "光ったものは、動かせます", sub: "下の矢印で10mmずつ動かせます。「大きさ・種類」で変更、「消す」で削除。ドアは「建具」、窓は「窓」から、続けて何か所でも置けます", done: null, next: "分かった"},
    {sel: '[data-step="6"]', say: e => "「" + lab(e) + "」を押す", sub: "部屋の中を、立体で見られます", done: () => step === 6},
    {top: 70, sel: '#elevBox svg, #iso', say: "壁をさわって、中を決める", sub: "アクセントクロス、照明・コンセントなどを、ここで壁に置けます。置いた物は見積に自動で入ります", done: null, next: "分かった"},
    {sel: '[data-step="5"]', say: e => "最後に「" + lab(e) + "」を押す", sub: "置いたもの全部から、金額が自動で出ます", done: () => step === 5},
    {top: 70, sel: '#st5', say: "ここから、そのまま渡せます", sub: "お客様へ送る（LINEなど）、見積書のPDF、職人さんへの図面（金額なし）が作れます", done: null, next: "分かった"}
  ];
  const lab = e => e ? e.textContent.replace(/^[\s①-⑩]+/, "").trim() : ""; let CI = -1, CT = 0, ring = null, bub = null, base = 0;
  function cEnd(){ window.__coach = 0; clearInterval(CT); CI = -1; if (ring) ring.remove(); if (bub) bub.remove(); ring = bub = null; }
  function cShow(i){
    CI = i;
    if (i >= CSTEPS.length){ cDone(); return; }
    if (i === 3 && typeof enclMode !== "undefined" && enclMode && typeof enclOff === "function"){ try { enclOff(); } catch(e){} }
    base = JSON.stringify(S).length; cPaint();
  }
  function cDone(){
    cEnd();
    const o = document.createElement("div"); o.id = "coachEnd";
    o.style.cssText = "position:fixed;left:12px;right:12px;bottom:16px;z-index:99998;background:#fff;color:#1b2430;border-radius:14px;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);text-align:center;font-size:15px;line-height:1.6";
    o.style.maxHeight = "80vh"; o.style.overflow = "auto"; o.style.textAlign = "left";
    const li = (ic, t) => `<div style="display:flex;gap:8px;margin:5px 0"><span style="font-size:20px;line-height:1.3">${ic}</span><span>${t}</span></div>`;
    o.innerHTML = '<div style="text-align:center"><b style="font-size:18px">できました！</b><br><span style="color:#5B6775">ほかにも、こんなことができます</span></div>'
      + li("📄", "見積書のPDFを作って、お客様へLINEで送れる")
      + li("👷", "職人さんへ図面（金額なし）を渡せる")
      + li("🧱", "解体する壁（深さが選べる：仕上げ材のみ／下地から／撤去）、アクセントクロス、照明・コンセント、窓の庇も置ける")
      + li("🏠", "新築・増築も同じ流れ。屋根、完成図、地盤や申請の費用まで見積")
      + li("📁", "自分の現場は、右上「…」の「現場一覧」から作れます")
      + '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-ok style="flex:1 1 100%;min-height:46px;border-radius:10px;border:1px solid #C9D2DC;background:#fff;font-size:15px">OK</button></div>';
    document.body.appendChild(o); o.querySelector("[data-ok]").onclick = () => o.remove();
  }
  function cPaint(){
    const c = CSTEPS[CI]; if (!c) return;
    if (!ring){ ring = document.createElement("div"); ring.style.cssText = "position:fixed;z-index:99997;pointer-events:none;border:3px solid #FFC400;border-radius:10px;box-shadow:0 0 0 4px rgba(255,196,0,.35)"; document.body.appendChild(ring); }
    if (!bub){ bub = document.createElement("div"); bub.style.cssText = "position:fixed;z-index:99998;background:transparent;border:2px solid rgba(232,116,44,.9);color:#0B0E12;text-shadow:-1px 0 0 rgba(255,255,255,.95),1px 0 0 rgba(255,255,255,.95),0 -1px 0 rgba(255,255,255,.95),0 1px 0 rgba(255,255,255,.95),0 0 5px rgba(255,255,255,.95),0 0 9px rgba(255,255,255,.9);-webkit-text-stroke:.4px rgba(255,255,255,.6);border-radius:12px;padding:10px 12px;max-width:min(320px,calc(100vw - 24px));font-size:14px;line-height:1.5"; document.body.appendChild(bub); }
    const el = document.querySelector(c.sel), r = el ? el.getBoundingClientRect() : null, vis = r && r.width > 0 && r.height > 0;
    const sayT = typeof c.say === "function" ? c.say(el) : c.say, key = CI + "|" + (c.next ? 1 : 0) + sayT;
    if (bub.dataset.k !== key){
      bub.dataset.k = key;
      bub.innerHTML = `<b style="font-size:16px;background:rgba(255,255,255,.55);border-radius:4px;padding:0 3px;box-decoration-break:clone;-webkit-box-decoration-break:clone">👆 ${sayT}</b><div style="color:#141B24;font-weight:700;margin-top:2px;background:rgba(255,255,255,.55);border-radius:4px;padding:1px 3px">${c.sub}</div><div style="display:flex;gap:6px;margin-top:8px;justify-content:flex-end"><button type="button" data-cx style="min-height:36px;padding:0 10px;border-radius:8px;border:1px solid #C9D2DC;background:#fff;font-size:13px">やめる</button><button type="button" data-cn style="min-height:36px;padding:0 12px;border-radius:8px;border:0;background:#2563B0;color:#fff;font-size:13px;font-weight:700">${c.next || "次へ"}</button></div>`;
      /* CAD-85: 実タップ対策（F1と同じ。clickは指のずれで消えるため pointerdown で受ける） */
      const wireC = (b, fn) => { if (!b) return; const h = e => { if (e && e.preventDefault) e.preventDefault(); const now = Date.now(); if (e && e.type === "click" && bub.__ftm && now - bub.__ftm < 900) return; if (e && e.type === "pointerdown") bub.__ftm = now; fn(); }; b.addEventListener("pointerdown", h); b.onclick = h; };
      wireC(bub.querySelector("[data-cx]"), () => { if (window.__setGuideOff) window.__setGuideOff(true); cEnd(); });
      wireC(bub.querySelector("[data-cn]"), () => cShow(CI + 1));
    }
    if (!vis && CI <= 4 && step !== "M"){ if (S.edges) go("M"); else cEnd(); return; }
    if (!vis){ ring.style.display = "none"; bub.style.left = "12px"; bub.style.bottom = "16px"; bub.style.top = "auto"; return; }
    const big = r.height > 200 || c.bottom;
    ring.style.display = "block"; ring.style.left = (r.left - 4) + "px"; ring.style.top = (r.top - 4) + "px"; ring.style.width = (r.width + 8) + "px"; ring.style.height = (r.height + 8) + "px";
    ring.style.borderStyle = big ? "dashed" : "solid";
    const bw = bub.offsetWidth, bh = bub.offsetHeight;
    let x = Math.max(12, Math.min(window.innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)), y;
    if (c.top){ y = c.top; } else if (big){ y = window.innerHeight - bh - 16; }
    else if (r.bottom + bh + 16 < window.innerHeight) y = r.bottom + 12; else y = Math.max(8, r.top - bh - 12);
    bub.style.left = x + "px"; bub.style.top = y + "px"; bub.style.bottom = "auto";
  }
  function startCoach(){
    cEnd();
    window.__coach = 0; /* CAD-86：サンプルの家コーチ（CSTEPS）は本番から撤去。サンプルの家そのものは従来どおり開ける */
  }

  /* ---- 🎬 新築の説明（アプリが自分で動く。今の現場は変えない） ---- */
  let DM = null;
  function playDemo(){
    if (DM) return; cEnd();
    const _save = save, bakStep = step; save = function(){};
    window.__noKind = true;
    const D = JSON.parse(JSON.stringify(DEF));
    S = Object.assign(D, {mode: "zo", genba: "サンプル：新築の家", roof: "kiri", rot: 0, sashes: [], extras: [], geya: []});
    S.sp = Object.assign({}, DEF.sp);
    S.edges = [{d:"R",v:8190,set:true},{d:"D",v:6370,set:true},{d:"L",v:8190,set:true},{d:"U",v:6370,set:true}];
    S.house = -1;
    S.sashes = [
      {cat:"掃出し窓", name:"16520", w:1690, h:2030, wall:0, n:1, price:0, drawn:true, host:{t:"e", i:0}, pos:2000, flip:0},
      {cat:"腰窓", name:"16511", w:1690, h:1170, wall:0, n:1, price:0, drawn:true, host:{t:"e", i:0}, pos:6000, flip:0},
      {cat:"玄関ドア", name:"片開き", w:922, h:2330, wall:2, n:1, price:0, drawn:true, host:{t:"e", i:2}, pos:1800, flip:0},
      {cat:"腰窓", name:"11911", w:1235, h:1170, wall:1, n:1, price:0, drawn:true, host:{t:"e", i:1}, pos:3200, flip:0}
    ];
    S.parts2D = [{x1:4550, y1:0, x2:4550, y2:6370, isNew:true}];
    { const e = {k: "shinchiku"}; try { EXT.shinchiku.f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT.shinchiku.d))); S.extras.push(e); } catch(er){} }
    try { solve(); } catch(e){} try { modeUI(); } catch(e){}
    const roofs = [["kiri", "切妻"], ["yose", "寄棟"], ["kata", "片流れ"]];
    const SC = [
      {go: 1, t: "① 描く", c: "指で家の形をなぞるだけ。線はまっすぐにそろい、寸法はあとから数字で直せます。", focus: "#draw", tick: k => { inkDemo(k); return k < 2 ? "なぞる" : "そろった！"; }},
      {go: "M", t: "② 間取り", c: "窓・ドア・部屋の仕切りは、置くだけ。細かい内容は、あとで「仕様」で決めます。"},
      {go: 3, focus: "#sec", t: "③ 屋根", c: "屋根の形を選ぶだけ。垂木・野地板などの数も自動で計算します。", tick: k => { const r = roofs[k % 3], bt = document.querySelector('[data-roof="' + r[0] + '"]'); if (bt) bt.click(); else S.roof = r[0]; return "いま：" + r[1]; }},
      {go: 6, t: "④ 完成図", c: "できあがりを立体で。ぐるっと回して、4方向から確かめられます。", tick: k => { S.roof = "kiri"; S.rot = k % 4; try { drawIso(); } catch(e){} return ["正面", "右から", "うしろ", "左から"][k % 4]; }},
      {go: 4, t: "⑤ 仕様", c: "外壁・屋根材・断熱などを選ぶと、そのまま金額に入ります。"},
      {go: 5, t: "⑥ 見積", c: "地盤調査・確認申請から屋根まで、見積が自動で出ます。見積書のPDFやお客様への送信も、ここから。"}
    ];
    function inkDemo(k){
      const g = document.getElementById("draw"); if (!g) return;
      let d = document.getElementById("demoInk"); if (!d){ d = document.createElementNS("http://www.w3.org/2000/svg", "g"); d.id = "demoInk"; g.appendChild(d); }
      const h = document.getElementById("drawHint"); if (h) h.style.display = "none";
      if (k === 0){
        d.innerHTML = '<path d="M62 92 C110 84 200 98 296 88 C302 140 290 210 300 268 C220 274 140 262 64 272 C58 210 70 150 62 92 Z" fill="none" stroke="#2563B0" stroke-width="5" stroke-linecap="round" stroke-dasharray="1100" stroke-dashoffset="1100" style="transition:stroke-dashoffset 2.6s linear"/><text x="180" y="320" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#5B6775">👆 ざっくりなぞる</text>';
        requestAnimationFrame(() => requestAnimationFrame(() => { const q = d.querySelector("path"); if (q) q.style.strokeDashoffset = "0"; }));
      } else if (k === 2){
        d.innerHTML = '<rect x="64" y="90" width="234" height="180" fill="#EAF2FB" stroke="#2563B0" stroke-width="5"/><text x="181" y="185" text-anchor="middle" style="font-size:18px;font-weight:800;fill:#2563B0">まっすぐにそろった！</text><text x="181" y="80" text-anchor="middle" style="font-size:14px;font-weight:700;fill:#C2571A">8,190</text><text x="312" y="184" style="font-size:14px;font-weight:700;fill:#C2571A">6,370</text>';
      }
    }
    function inkClear(){ const d = document.getElementById("demoInk"); if (d) d.remove(); const h = document.getElementById("drawHint"); if (h) h.style.display = ""; }
    const cover = document.createElement("div"); cover.id = "demoCover";
    cover.style.cssText = "position:fixed;inset:0;z-index:99996;background:transparent";
    const cap = document.createElement("div"); cap.id = "demoCap";
    cap.style.cssText = "position:fixed;left:10px;right:10px;bottom:12px;z-index:99998;background:#1b2430;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.4);font-size:15px;line-height:1.55";
    const tag = document.createElement("div"); tag.id = "demoTag";
    tag.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:99998;background:#C2571A;color:#fff;border-radius:20px;padding:4px 12px;font-size:13px;font-weight:700";
    tag.textContent = "🎬 新築の説明（見るだけ）";
    document.body.append(cover, cap);
    let i = -1, k = 0, paused = false, T = 0, sub = "";
    const PER = 7, TICK = 1600;
    function paint(){
      const c = SC[i], dots = SC.map((_, j) => `<span style="flex:1;height:4px;border-radius:2px;background:${j < i ? "#FFC400" : j === i ? "#FFE58A" : "#4A5666"}"></span>`).join("");
      cap.innerHTML = `<div style="display:flex;gap:4px;margin-bottom:8px">${dots}</div><b style="font-size:18px">${c.t}</b> <span style="font-size:12px;color:#AEB8C4">🎬 見るだけ</span>${sub ? ` <span style="font-size:13px;background:#FFC400;color:#1b2430;border-radius:6px;padding:1px 6px">${sub}</span>` : ""}<div style="margin:4px 0 10px">${c.c}</div><div style="display:flex;gap:8px"><button type="button" data-x style="flex:1;min-height:42px;border-radius:10px;border:1px solid #6B7787;background:transparent;color:#fff;font-size:14px">閉じる</button><button type="button" data-p style="flex:1;min-height:42px;border-radius:10px;border:1px solid #6B7787;background:transparent;color:#fff;font-size:14px">${paused ? "▶ 再生" : "⏸ 止める"}</button><button type="button" data-n style="flex:1.2;min-height:42px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:14px;font-weight:700">${i === SC.length - 1 ? "おわり" : "次へ ▶"}</button></div>`;
      cap.querySelector("[data-x]").onclick = end;
      cap.querySelector("[data-p]").onclick = () => { paused = !paused; paint(); };
      cap.querySelector("[data-n]").onclick = () => scene(i + 1);
    }
    function scene(n){
      if (n >= SC.length){ finish(); return; }
      i = n; k = 0; sub = ""; const c = SC[i];
      inkClear();
      try { go(c.go); } catch(e){}
      try { window.scrollTo(0, 0); } catch(e){}
      if (c.focus){ const fo = () => { const f = document.querySelector(c.focus); if (f){ const r = f.getBoundingClientRect(); window.scrollTo(0, Math.max(0, window.scrollY + r.top - 120)); } }; fo(); setTimeout(fo, 200); }
      if (c.tick){ try { sub = c.tick(0); } catch(e){} }
      paint();
    }
    T = setInterval(() => {
      if (paused || i < 0) return; k++;
      const c = SC[i];
      if (k >= PER){ scene(i + 1); return; }
      if (c.tick){ try { sub = c.tick(k); } catch(e){} paint(); }
    }, TICK);
    function finish(){
      clearInterval(T);
      cap.innerHTML = `<b style="font-size:18px">新築も、この流れで作れます</b><div style="margin:4px 0 10px">「何をつくりますか？」で「新築」を選ぶと始められます。</div><div style="display:flex;gap:8px"><button type="button" data-r style="flex:1;min-height:44px;border-radius:10px;border:1px solid #6B7787;background:transparent;color:#fff;font-size:14px">もう一度見る</button><button type="button" data-x style="flex:1.2;min-height:44px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:14px;font-weight:700">閉じる</button></div>`;
      cap.querySelector("[data-x]").onclick = end;
      cap.querySelector("[data-r]").onclick = () => { end(); setTimeout(playDemo, 100); };
    }
    function end(){
      clearInterval(T); inkClear(); cover.remove(); cap.remove();
      save = _save; DM = null;
      try { loadProject(PJ.cur); } catch(e){}
      try { modeUI(); } catch(e){} try { if (S.edges) solve(); } catch(e){}
      window.__noKind = false;
      try { go(S.edges ? bakStep : (S.mode === "pt" ? 4 : 1)); } catch(e){}
    }
    DM = {end};
    scene(0);
  }
  window.playDemo = playDemo;
  window.startCoach = startCoach;
  window.showIntro = () => show(0);
  window.openSample = sampleHouse;
    let first = false; try { first = !localStorage.getItem(KEY); } catch(e){}
  const tutCompleted = () => { try { return !!localStorage.getItem("gosei-nbtut-done-v2"); } catch(e){ return false; } };
  const blank = !S.edges && !(S.extras || []).length && !S.genba;
  /* CAD-195: 開始ダイアログの選択は「新しく作る」。今の現場に中身がある時は引き継がず、
     新しい現場を作ってそちらで始める（前の現場は現場一覧に残り、中身は消えない）。 */
  const planArr195 = ["parts2D", "tatami", "zones", "sashes", "fx", "tenken", "lights", "tare", "wallLines", "geya"];
  function snapHas195(o){
    if (!o) return false;
    if (o.edges) return true;
    if (planArr195.some(k => Array.isArray(o[k]) && o[k].length)) return true;
    if ((o.extras || []).some(e => e.k !== "shinchiku")) return true;
    return false;
  }
  function projHasContent195(){
    if (snapHas195(S)) return true;
    if (S.genba || S.daicho) return true;
    if (["roomNames", "roomFin", "roomRecs", "roomPt"].some(k => S[k] && Object.keys(S[k]).length)) return true;
    if ((S.fl || []).some(f => snapHas195(f && f.snap))) return true;
    return false;
  }
  function startFresh195(){
    if (!projHasContent195()) return false;
    window.__noKind = true;
    try { newProject(); } finally { window.__noKind = false; }
    return true;
  }
  function startNew(){
    const made195 = tutCompleted() ? startFresh195() : false;
    S.mode = "zo";
    if (!(S.extras || []).some(e => e.k === "shinchiku")){ const e = {k: "shinchiku"}; EXT.shinchiku.f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT.shinchiku.d))); S.extras = S.extras || []; S.extras.push(e); }
    save(); go(1); toast(made195 ? "新築で始めます。前の現場は、現場一覧に残っています" : tutCompleted() ? "新築で始めます。上のボタンで「リフォーム」にも変えられます" : "新築で始めます");
  }
  function chooseKind(){
    if (document.getElementById("kindBox")) return;
    const td = tutCompleted() || window.TUT_AUTO_START === false; /* CAD-251：自動開始を止めている間（TUT_AUTO_START=false）は終えた人と同じ扱い。旗を true に戻せば元の分岐に戻る */
    const o = document.createElement("div"); o.id = "kindBox";
    o.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    const bt = (id, ic, nm, sub, main) => `<button type="button" id="${id}" style="display:block;width:100%;text-align:left;min-height:76px;margin-top:10px;padding:10px 14px;border-radius:12px;border:${main ? "3px solid #FFC400" : "1px solid #C9D2DC"};background:${main ? "#FFF8DC" : "#fff"};color:#1b2430;font-family:inherit"><span style="font-size:26px;vertical-align:middle">${ic}</span> <b style="font-size:19px;vertical-align:middle">${nm}</b>${""}<br><small style="color:#5B6775;font-size:13px">${sub}</small></button>`;
    o.innerHTML = `<div style="background:#fff;color:#1b2430;border-radius:16px;max-width:360px;width:100%;padding:18px 16px"><div style="font-size:18px;font-weight:800;text-align:center">${td ? "何をつくりますか？" : "最初は、新築で操作を覚えます"}</div>${bt("kdRf", "🛠", "内装リフォーム", td ? "今ある部屋の内装を直す工事です。手順は5つ（描く・間取り・室内図・仕様・見積）" : "最初は新築で覚えます（終えると選べます）", false)}${bt("kdNew", "🏠", "新築・増築", td ? "家を建てる・増やす工事です。手順は7つ（描く・間取り・室内図・屋根・完成図・仕様・見積）" : "チュートリアルは新築で説明します。新築をタップしてください", !td)}</div>`;
    document.body.appendChild(o);
    if (!td){ const rf0 = document.getElementById("kdRf"); if (rf0) rf0.style.opacity = ".55"; }
    document.getElementById("kdRf").onclick = () => { if (!td){ toast("最初は、新築で操作を覚えます。終わると、リフォームも選べます"); return; } o.remove(); if (first) sampleHouse(true, true); else { const made195 = startFresh195(); S.mode = "rf"; save(); go(1); if (made195) toast("新しい現場で始めます"); } };
    document.getElementById("kdNew").onclick = () => { o.remove(); startNew(); if (!td) setTimeout(() => { if (window.startNbTut) window.startNbTut(); }, 400); }; /* CAD-251：開始の条件も td に合わせる */
  }
  window.chooseKind = chooseKind;
  if (!S.edges){ try { localStorage.setItem(KEY, "1"); } catch(e){} setTimeout(chooseKind, 150); } /* CAD-561：家のデータが無い時は、練習が終わっていなくても最初に「何をつくりますか？」を出す（従来は練習完了の時だけで、初めての人は内装リフォームが選ばれた状態に見えた）。保存済みの家（edges あり）は従来通り聞かずに開く。チュートリアルの自動開始（CAD-33）は kindBox を消してから始めるため、この画面で止まる事はない */
  { const _np = newProject; newProject = function(n){ _np.apply(this, arguments); if (!window.__noKind) setTimeout(() => { const m = document.getElementById("modal"); if (m) m.hidden = true; chooseKind(); }, 250); }; }
})();
