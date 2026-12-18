/* ---------- 手順 ---------- */
const RF = () => S.mode === "rf";
function modeUI(){
  /* ===== 段階1・周辺一本化：modeUI（旧連鎖 blk19 → 本体 を畳み込み） ===== 本体の文面は無変更で、後段は末尾に置く。 */
  document.body.classList.toggle("rf", RF());
  document.body.classList.toggle("pt", S.mode === "pt");
  document.querySelectorAll("[data-mode]").forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.mode === S.mode)); b.onclick = () => { S.mode = b.dataset.mode; save(); go(S.mode === "pt" ? 4 : step); }; });
  const st3 = document.querySelector('[data-step="3"]'), st6 = document.querySelector('[data-step="6"]');
  const PT = S.mode === "pt"; st3.innerHTML = `<b>${RF() ? "③" : "④"}</b>${RF() ? "高さ" : "屋根"}`; st6.innerHTML = `<b>${RF() ? "③" : "⑤"}</b>${RF() ? "室内図" : "完成図"}`;
  if ($("dimHint")) $("dimHint").innerHTML = RF() ? "図の数字か、下の一覧をタップして寸法を入れます（内法・芯々のどちらかに統一）。" : "図の数字か、下の一覧をタップして芯々寸法を入れます。既存建物に接する辺は「母屋側にする」を選んでください。";
  { const q = s => document.querySelector('[data-step="' + s + '"]'); q(4).innerHTML = `<b>${PT ? "①" : RF() ? "④" : "⑥"}</b>仕様`; q(5).innerHTML = `<b>${PT ? "②" : RF() ? "⑤" : "⑦"}</b>見積`; }
  $("genba").placeholder = RF() ? "現場名（例：田中様邸 和室改修）" : "現場名（例：田中様邸 増築）";
  $("sashH").textContent = RF() ? "建具・窓（交換・新設）" : "サッシ・ドア（規格品）";
  /* --- 後段（旧 blk19）：内装リフォームの仕様の並び替え。rfSpecOrder は blk19 の全局関数のため統合側から
     直接呼ぶ。blk19 評価前の呼び出し（初期 go 経由など）では段が無かった元の姿に合わせ、定義済みの時だけ呼ぶ。
     rfSpecOrder 自身が全体を try/catch で包む点も元のまま（元のラッパーも呼び出しを try で包んでいなかった） --- */
  if (typeof rfSpecOrder === "function") rfSpecOrder();
}
function go(n){
  const roomDrawer = $("roomFixtureDrawer");
  if (roomDrawer) roomDrawer.hidden = true;
  const modelDrawer = $("sheet529");
  if (modelDrawer) modelDrawer.style.display = "none";
  /* ===== 段階1・心臓部一本化：go（旧連鎖 blk02本体 ← blk09 ← blk17 ← blk19 ← blk20 ← blk25 ← blk50 ← blk65 ← blk66 ← blk76 を畳み込み） =====
     実行順は元の連鎖通り：外側ラッパーの前段 → … → 本体 → … → 後段は巻き戻し順。本体の戻り値は元々 undefined で、全ラッパーがそれをそのまま伝播していたため、統合後も戻り値なしで一致する。
     前段・後段の相手は元の置き場所に残してある（rfSpecOrder 等は setInterval 等からも使われる独立関数のため）。IIFE 局所の相手は HB 経由で呼ぶ：closeRoom176 は blk76 が HB.__closeRoom176 に登録済み、fixFlow（blk50）・closeBar138（blk66）は今回 HB.__fixFlow / HB.__closeBar138 として各ブロックの旧ラッパー位置で登録する（どちらも window ミラーの94種には含めない HB 内部専用の口）。
     読み込み途中の呼び出し：このブロック末尾付近の初期呼び出し go(step) は、元の連鎖では本体だけが効いていた（ラッパーはまだ無い）。後段ブロックで定義される相手は「まだ無ければ呼ばない」形にしてあるため、その呼び出しでは従来通り本体だけの振る舞いになる。各相手は自分のブロックの読み込み時・タイマーからも呼ばれるため、初期表示への影響はない。 */
  /* ===== 段階3・CAD-188：go の後段（旧 CAD-188 の go 包み直しの後段） =====
     本体（前段＋本体＋既存後段の全部）は、本線の包み形（__go188 を apply して戻り値 r を返す）
     と同じ意味になる様、無名関数で受けて戻り値を捕る（本体は this・arguments を使わない事を
     事前実査で確認済みのため、引数 n だけを同名で渡す形で足りる）。本体が例外を投げれば
     後段は走らず伝播し、全ての return 経路でも後段が1回だけ走る。後段へ渡す n は呼び出し時の
     引数のまま（本体内の n の書き換えは無名関数の内側に閉じる）で、本線の包み直しと一致する。
     後段の実体 HB.__goPost188 は blk84 の CAD-188 IIFE が登録する。blk84 評価前（読み込み途中）
     は段が無かった元の姿に合わせ、登録がある時だけ呼ぶ。 */
  var __rGo188 = (function(n){
  /* --- 前段（外側→内側） --- */
  try { if (HB.__closeRoom176) HB.__closeRoom176(); } catch(e){}   /* 旧 blk76（_go176）前段：部屋の編集バーを閉じる */
  try { if (HB.__closeBar138) HB.__closeBar138(); } catch(e){}   /* 旧 blk66（_go138）前段：床の枝分かれバーを閉じる */
  if (typeof fixFlSheet === "function") fixFlSheet();   /* 旧 blk17（g0）前段：旧「シートフロア」をフローリング（複合）に読み替える */
  if (HB.__padEdgeUI){ HB.__padEdgeUI = false; try { closePad(); } catch(e){} }   /* 旧 blk09（g0）前段：数字パッドが開いていたら閉じる */
  { const q = document.getElementById("plan"); if (q){ q.style.maxHeight = ""; q.style.margin = ""; } }   /* 旧 blk09（g0）前段：図の大きさを戻す */
  /* --- 本体（旧 blk02 本体そのまま） --- */
HB.__sy = HB.__sy || {}; if (step !== n) HB.__sy[step] = window.scrollY;
  if (S.mode === "pt" && [1, 2, "M", 3, 6].includes(n)) n = 4;
  if (S.mode !== "pt" && n !== "P" && (n === "M" || n > 1) && !S.edges){ toast("先に形状を入力してください"); n = 1; }
  if (RF() && n === 3) n = 4;
  if (n !== "P") step = n;
  [1,2,"M",3,4,5,6,"P"].forEach(i => $("st" + i).hidden = i !== n);
  try {
    const ce = $("ceBox"), top = RF() && n === 4;
    if (top) $("ceHost4").appendChild(ce); else $("ceHome3").after(ce);
    // リフォームの仕様では、全体の天井高だけを一番上（既存の床の上）に出す。面積の表は下のまま
    let ct = document.getElementById("ceTop");
    if (top){
      const rf0 = document.querySelector("#st4 > .rf");
      if (rf0){
        if (!ct){ ct = document.createElement("div"); ct.id = "ceTop"; const hp = document.createElement("p"); hp.className = "hint"; hp.id = "ceTopHint"; hp.style.margin = "2px 2px 0"; hp.textContent = "吹き抜けなど、1部屋だけ高い時は、「室内図」と、下の「部屋ごとの設定」からも変えられます。"; ct.appendChild(hp); }
        if (ct.parentNode !== rf0 || rf0.firstChild !== ct) rf0.insertBefore(ct, rf0.firstChild);
        if ($("chH").parentNode !== ct){ ct.insertBefore($("chCh"), ct.firstChild); ct.insertBefore($("chH"), ct.firstChild); }
        $("chH").textContent = S.floors === 2 ? "1階の天井高" : "天井の高さ（全体）";
      }
    } else if ($("chH").parentNode !== ce){ ce.insertBefore($("chCh"), ce.firstChild); ce.insertBefore($("chH"), ce.firstChild); }
    if (!top) $("chH").textContent = S.floors === 2 ? "1階の天井高" : "天井高";
  } catch(er){}
  document.querySelectorAll("details.rfAdv").forEach(d => { if (!RF()) d.open = true; });
  HB.__pageM = n === "M";
  if(!HB.__pageM){$("planControls25")?.remove();closePlaceActions24();}
  document.body.classList.toggle("mfull", n === "M");
  document.body.classList.toggle("dlock", n === "M");
  document.documentElement.style.setProperty("--hdrH", document.querySelector("header.top").offsetHeight + "px");
  if (n === "M"){ try { fixAssign(); syncZoneExtras(); } catch(er){} }
  if (n !== "M"){ eraOff(); enclReset(); tatMode = false; document.body.classList.remove("tatmode"); sel = null; if ($("selBar")){ $("selBar").hidden = true; document.body.classList.remove("selon"); } }
  $("plan").style.width = ""; $("plan").style.height = ""; $("plan").style.touchAction = n === "M" ? "pan-x pan-y" : "none";
  if (n === 2 || n === "M"){ const slot = $(n === 2 ? "slot2" : "slotM"); if ($("planWrap").parentNode !== slot){ slot.insertBefore($("planWrap"), slot.firstChild); PV.z = 1; PV.cx = null; PV.cy = null; } tool = null; }
  document.querySelectorAll("[data-step]").forEach(b => { if (stepV(b.dataset.step) === n || (n === 2 && b.dataset.step === "1")) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
  modeUI(); try { flTitle(); } catch(er){}
  if (n === 1){ drawTsubo(); drawCompass(); }
  if (n === 2 || n === "M") drawPlan();
  if (n === 3) drawSec();
  if (n === 4){ if (RF()) drawSec(); drawSpec(); }
  if (n === 5) drawEst();
  if (n === 6) drawIso();
  if (n === "P") drawPrice();
  window.scrollTo(0, (HB.__sy && HB.__sy[n]) || 0);
  /* --- 後段（内側→外側） --- */
  if (typeof rfSpecOrder === "function") rfSpecOrder();   /* 旧 blk19（g）後段：リフォーム仕様の並びをそろえる */
  if (typeof rfHideNA === "function") rfHideNA();   /* 旧 blk20（g）後段：見積に関係ない項目を隠す */
  if (typeof ezApply === "function") ezApply();   /* 旧 blk25（g）後段：かんたん／くわしく表示の適用 */
    try {
      if (step === 6 && S.mode === "zo"){
        if (S.roomView === "elev"){ if (!selRoom()){ const R = roomsCalc(); if (R && R.rooms && R.rooms.length) S.roomPt = R.rooms[0].p; } try { drawRoom(); } catch(e2){} }
        const on = (typeof elevOn === "function") && elevOn();
        const b6 = document.querySelector('[data-step="6"]'), b7 = document.querySelector('[data-step="7"]');
        if (b6 && b7){ if (on){ b7.setAttribute("aria-current", "step"); b6.removeAttribute("aria-current"); } else { b6.setAttribute("aria-current", "step"); b7.removeAttribute("aria-current"); } }
        if (HB.__fixFlow) HB.__fixFlow();   /* 旧 fixFlow()（blk50 の局所関数。HB 経由で呼ぶ） */
      }
    } catch(err){}
  try { if (typeof HB.__planConfirm137 === "function") HB.__planConfirm137(); } catch(e){}   /* CAD-1197：開いた直後はまだ無い（085 で作る）。無い時は呼ばない */   /* 旧 blk65（g137）後段：レイアウト確定後にもう1回 drawPlan を引き直す */
  })(n);
  if (HB.__goPost188) HB.__goPost188(n);
  return __rGo188;
}
const stepV = v => v === "M" ? "M" : +v;
document.querySelectorAll("[data-step]").forEach(b => b.addEventListener("click", () => go(b.dataset.step === "1" && S.edges && S.mode !== "pt" ? 2 : stepV(b.dataset.step))));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => go(stepV(b.dataset.go))));
function newProject(name){
  const keep = {sp: S.sp, margin: S.margin, gbW: S.gbW, gbC: S.gbC, gbC1: S.gbC1, tr: S.tr, precut: S.precut, flType: S.flType, shokei: S.shokei, mode: S.mode};
  const id = "p" + Date.now().toString(36);
  PJ.list.unshift({id, name: name || "新しい現場", upd: Date.now()});
  S = Object.assign({}, DEF, keep, {sashes: [], extras: [], geya: [], parts2D: [], wallLines: [], genba: name || "", dan266: false, danNew266: true, flSync270: true, danFT: 0, danWT: 0, danCT: 0, danFMat: "xps", hariGrade: "E110"}); PJ.cur = id; save(); clearInk();   /* CAD-998（翔伍 12/08）：新しい現場の梁の等級は E110 が標準（綾羅木の実物＝米松 SD20 E110。E110 で計算すると2階床梁のいちばん大きい所が実物と同じ 330 になった）。前からある現場はそのまま */
}
/* ---------- 会社名・担当・電話（お客さんに送る文面に入る） ---------- */
const CO_KEY = "yubi-company-v1";
function coInfo(){ try { return JSON.parse(localStorage.getItem(CO_KEY) || "{}") || {}; } catch(e){ return {}; } }
function coFill(s){ const c = coInfo(); return String(s || "").replace(/（会社名）/g, c.name || "（会社名）").replace(/（お名前）/g, c.person || "（お名前）").replace(/（電話番号）/g, c.tel || "（電話番号）"); }
function coSheet(){
  const c = coInfo(), esc2 = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  $("mbox").innerHTML = `<h3>会社名・電話の設定</h3><p class="hint" style="margin:0 0 8px">お客さんに送る見積の文面の最後に入ります。</p>
  <div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><input id="coName" placeholder="会社名（屋号）" value="${esc2(c.name)}"><input id="coPerson" placeholder="担当者のお名前" value="${esc2(c.person)}"><input id="coTel" type="tel" placeholder="電話番号" value="${esc2(c.tel)}"><input id="coAddr" placeholder="住所（見積書に入ります）" value="${esc2(c.addr)}"><input id="coInv" placeholder="インボイス登録番号（T＋13けた・なければ空でOK）" value="${esc2(c.inv)}"></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="coSave" type="button">保存</button><button class="btn sub" id="coClose" type="button">閉じる</button></div>`;
  $("coSave").onclick = () => { try { localStorage.setItem(CO_KEY, JSON.stringify({name: $("coName").value.trim(), person: $("coPerson").value.trim(), tel: $("coTel").value.trim(), addr: $("coAddr").value.trim(), inv: $("coInv").value.trim()})); } catch(e){} $("modal").hidden = true; toast("保存しました"); };
  $("coClose").onclick = () => { $("modal").hidden = true; };
  $("modal").hidden = false;
}
function projectSheet(){
  const MN = {zo: "新築・増築", rf: "内装", pt: "部分工事"};
  const list = PJ.list.slice().sort((a, b) => b.upd - a.upd);
  const dt = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
  $("mbox").innerHTML = `<h3>現場一覧</h3>
    <div class="row" style="margin-top:0"><input id="pjName" class="name" placeholder="新しい現場の名前（例：田中様邸 和室）" style="flex:2"><button class="btn pri" id="pjNew" type="button" style="flex:1">＋ 作る</button></div>
    <button class="btn pri" id="phCur" type="button" style="width:100%;margin-top:8px">この現場の写真（${esc(S.genba || "現場")}）</button>
    <div style="margin-top:10px">${list.map(e => `<div class="sprow"><div style="min-width:0" data-pr="${e.id}"><b style="${e.id === PJ.cur ? "color:var(--ai)" : ""}">${e.id === PJ.cur ? "● " : ""}${esc(e.name)}<span style="font-weight:600;font-size:12px;color:var(--sub,#6B7280);margin-left:6px">✎</span></b><small>${MN[e.mode] || ""}　${dt(e.upd)} 更新</small></div><div style="display:flex;gap:4px"><button class="btn" data-po="${e.id}" type="button" style="min-height:40px;padding:0 10px;font-size:14px">開く</button><button class="btn sub" data-pc2="${e.id}" type="button" style="min-height:40px;padding:0 8px;font-size:14px">複製</button><button class="btn sub" data-ps="${e.id}" type="button" style="min-height:40px;padding:0 8px;font-size:14px">送る</button><button class="btn sub" data-pd="${e.id}" type="button" style="min-height:40px;padding:0 8px;font-size:14px;color:var(--ng)">消す</button></div></div>`).join("")}</div>
    <p class="hint">入力した内容は、変えるたびにこのスマホへ自動で保存されます。${CL ? `クラウドにも自動で控えを取っています（最後：${clLast.at ? new Date(clLast.at).toLocaleString("ja-JP", {month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"}) : "まだ"}）。機種変更や消えた時は「クラウドから戻す」を押してください。` : ""}</p>
    ${CL ? `<button class="btn" id="clRestore" type="button" style="width:100%">☁ クラウドから戻す</button>` : ""}
    <div class="row"><button class="btn" id="coBtn" type="button" style="flex:1">会社名・電話を設定</button></div>
    <div class="row"><button class="btn" id="sampleOpen" type="button" style="flex:1">確認用の見本を開く</button></div>
    <div class="row"><button class="btn" id="bkOut" type="button" style="flex:1">バックアップ保存</button><button class="btn" id="bkIn" type="button" style="flex:1">読み込む</button></div>
    <p class="hint">バックアップ保存＝現場・見積・台帳・顧客・書類・単価表・設定を1つのファイルに保存します（写真も含みます。写真が多いと、ファイルが大きくなります）。新しい版や別のスマホでは「読み込む」で元に戻せます。［送る］で届いた現場のファイルも「読み込む」で選ぶと、新しい現場として足されます（今の現場や単価は変わりません）。</p>
    <p class="hint" style="text-align:center;margin-top:10px">伍星住建 制作</p>
    <div class="row"><button class="btn sub" id="pjClose" type="button">閉じる</button></div>`;
  $("modal").hidden = false;
  $("pjClose").onclick = () => { $("modal").hidden = true; };
  $("phCur").onclick = () => { save(); $("modal").hidden = true; openPhotos(PJ.cur, S.genba || "現場"); };
  if ($("clRestore")) $("clRestore").onclick = cloudRestore;
  $("bkOut").onclick = bkExport; $("bkIn").onclick = bkImport; $("coBtn").onclick = coSheet; $("sampleOpen").onclick = openSampleHouse;
  $("mbox").querySelectorAll("[data-th]").forEach(b => b.onclick = () => { setTheme194(b.dataset.th); $("mbox").querySelectorAll("[data-th]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.th === b.dataset.th))); });
  $("pjNew").onclick = () => { newProject($("pjName").value.trim()); $("modal").hidden = true; toast("新しい現場を作りました"); go(S.mode === "pt" ? 4 : 1); };
  $("mbox").querySelectorAll("[data-po]").forEach(b => b.onclick = () => { save(); loadProject(b.dataset.po); $("modal").hidden = true; clearInk(); go(S.mode === "pt" ? 4 : S.edges ? 2 : 1); toast(`「${S.genba || "現場"}」を開きました`); });
  $("mbox").querySelectorAll("[data-pc2]").forEach(b => b.onclick = () => { save(); const src = LSg("zochiku-p-" + b.dataset.pc2) || {}, id = "p" + Date.now().toString(36), nm = (src.genba || "現場") + "（コピー）"; src.genba = nm; LSs("zochiku-p-" + id, src); PJ.list.unshift({id, name: nm, upd: Date.now(), mode: src.mode}); LSs("zochiku-projects-v1", PJ); projectSheet(); });
  $("mbox").querySelectorAll("[data-ps]").forEach(b => b.onclick = () => genbaSend989(b.dataset.ps));   /* CAD-990：その現場1つだけをファイルにして送る */
  /* CAD-822（翔伍「ここで現場名を変えれる様にして」）：名前を押すと、その場で名前を直せる */
  $("mbox").querySelectorAll("[data-pr]").forEach(d => d.onclick = () => {
    if (d.querySelector("input")) return; const e = PJ.list.find(x => x.id === d.dataset.pr); if (!e) return;
    d.innerHTML = `<div style="display:flex;gap:6px;align-items:center"><input class="name" value="${esc(e.name)}" style="flex:1;min-width:0;font-size:16px"><button class="btn pri" type="button" data-ok="1" style="flex:0 0 auto;min-width:56px">決定</button></div>`;
    const inp = d.querySelector("input"); inp.focus(); inp.select();
    const done = () => { const nm = inp.value.trim(); if (!nm){ toast("名前を入れてください"); return; } e.name = nm; if (e.id === PJ.cur){ S.genba = nm; save(); } else { const src = LSg("zochiku-p-" + e.id); if (src){ src.genba = nm; LSs("zochiku-p-" + e.id, src); } } LSs("zochiku-projects-v1", PJ); try { schedCloud(); } catch(er){} toast(`名前を「${nm}」にしました`); projectSheet(); };
    d.querySelector("[data-ok]").onclick = ev => { ev.stopPropagation(); done(); };
    inp.onkeydown = ev => { if (ev.key === "Enter") done(); };
    inp.onclick = ev => ev.stopPropagation();
  });
  $("mbox").querySelectorAll("[data-pd]").forEach(b => b.onclick = () => {
    if (PJ.list.length <= 1){ toast("最後の1件は消せません"); return; }
    const e = PJ.list.find(x => x.id === b.dataset.pd); if (!e) return;
    askOK(`「${e.name}」（${new Date(e.upd || Date.now()).getMonth() + 1}/${new Date(e.upd || Date.now()).getDate()} 更新）を消しますか？\n図面・見積・台帳もいっしょに消えます。`, "消す", () => {
      PJ.list = PJ.list.filter(x => x.id !== e.id); try { localStorage.removeItem("zochiku-p-" + e.id); } catch(er){} { const dl = LSg("zochiku-del-v1") || []; dl.push(e.id); LSs("zochiku-del-v1", dl.slice(-500)); } schedCloud();
      if (PJ.cur === e.id) loadProject(PJ.list[0].id); LSs("zochiku-projects-v1", PJ); projectSheet(); go(step); toast(`「${e.name}」を消しました`);
    });
  });
}
/* ---------- CAD-990：現場を1つだけ送る・受け取る（翔伍 12/08） ----------
   送る：現場一覧の［送る］で、その現場1つ（zochiku-p-<id> の中身）だけをファイルにして、スマホの共有（LINE など）で送る。
         単価表（zochiku-price-v1）・顧客と書類（shorui-*）・会社の情報（yubi-company-v1）は別の保存場所なので入らない。
         現場の中の工事台帳（daicho：原価・入金・メモ）は自分の帳面なので外す。写真は重くなるので入れない。
   受け取る：「読み込む」でこのファイルを選ぶと、新しい現場として一覧のいちばん上に足す。
         今ある現場・単価・設定は上書きしない。開いている現場も切り替えない。
         同じ名前の現場がある時は「（受け取り）」を付ける（それもある時は「（受け取り2）」…）。
         人から届くファイルなので、文字の中の < > は全角にして画面を壊させない（写真の data:image はそのまま）。 */
const GENBA_APP989 = "gosei-genba";
async function genbaSend989(id){
  try { save(); } catch(e){}
  const e = PJ.list.find(x => x.id === id), src = LSg("zochiku-p-" + id);
  if (!e || !src){ toast("この現場のデータが見つかりません"); return; }
  const p = JSON.parse(JSON.stringify(src)); delete p.daicho;
  const nm = e.name || p.genba || "現場"; p.genba = nm;
  const text = JSON.stringify({app: GENBA_APP989, v: 1, at: Date.now(), name: nm, p});
  const safe = String(nm).replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 40) || "現場";
  const fname = `${APP_NAME}_現場_${safe}.json`;
  const blob = new Blob([text], {type: "application/json"});
  try { const f = new File([blob], fname, {type: "application/json"}); if (navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f]}); toast(`「${nm}」を送りました`); return; } } catch(er){ if (er && er.name === "AbortError") return; }
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch(er){}
  if (dl){ try { await dl.save({filename: fname, data: blob}); toast(`「${nm}」をファイルにしました`); return; } catch(er){ if (er && er.code === "declined") return; } }
  try { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(u); } catch(er){} }, 8000); toast(`「${nm}」をファイルにしました`); return; } catch(er){}
  toast("ここでは送れませんでした");
}
function genbaClean989(v, d){
  if (d > 60) return null;
  if (typeof v === "string") return /^data:image\/(png|jpe?g|webp|gif);/i.test(v) ? v : v.replace(/</g, "＜").replace(/>/g, "＞");
  if (Array.isArray(v)) return v.map(x => genbaClean989(x, d + 1));
  if (v && typeof v === "object"){ const r = {}; Object.keys(v).forEach(k => { if (k !== "__proto__" && k !== "constructor" && k !== "prototype") r[k] = genbaClean989(v[k], d + 1); }); return r; }
  return v;
}
function genbaReceive989(o){
  if (!o || o.app !== GENBA_APP989 || !o.p || typeof o.p !== "object" || Array.isArray(o.p)){ toast("現場のファイルではないようです"); return; }
  const p = genbaClean989(o.p, 0); delete p.daicho;
  const base = String(o.name || p.genba || "").replace(/[<>]/g, "").trim() || "受け取った現場";
  const has = n => PJ.list.some(x => (x.name || "") === n);
  let nm = base;
  if (has(nm)){ nm = base + "（受け取り）"; for (let i = 2; has(nm); i++) nm = base + "（受け取り" + i + "）"; }
  p.genba = nm;
  let id = "p" + Date.now().toString(36);
  while (PJ.list.some(x => x.id === id) || LSg("zochiku-p-" + id)) id = "p" + (Date.now() + Math.floor(Math.random() * 1e6)).toString(36);
  const ng = () => { PJ.list = PJ.list.filter(x => x.id !== id); try { localStorage.removeItem("zochiku-p-" + id); } catch(e){} toast("保存できませんでした（スマホの保存場所がいっぱいです）"); };
  if (!LSs("zochiku-p-" + id, p)){ ng(); return; }
  PJ.list.unshift({id, name: nm, upd: Date.now(), mode: p.mode});
  if (!LSs("zochiku-projects-v1", PJ)){ ng(); return; }
  try { schedCloud(); } catch(e){}
  projectSheet(); toast(`「${nm}」を現場一覧に足しました`);
}
/* ---------- 全データの書き出し・読み込み（バックアップ） ---------- */
function bkKeyOk(k){ return /^(zochiku|shorui|yubi|gosei)-/.test(k) || k === "rcad_easy" || k === "rcad_trade"; }
function bkKeys(){ const ks = []; try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (bkKeyOk(k)) ks.push(k); } } catch(e){} return ks; }
async function bkExport(){
  try { save(); } catch(e){}
  const keys = {}; bkKeys().filter(k => k !== "gosei-pro-v1" && k !== "zochiku-bkprev-v1").forEach(k => { try { keys[k] = localStorage.getItem(k); } catch(e){} });   // CAD-142: 有料フラグと退避キーはバックアップに入れない（検査1110 指摘11b）
  const n = Object.keys(keys).length; if (!n){ toast("書き出すデータがありません"); return; }
  const d = new Date(), p2 = v => String(v).padStart(2, "0");
  const name = `${APP_NAME}バックアップ_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}.json`;
  const text = JSON.stringify({app: "gosei-backup", v: 1, at: Date.now(), keys});
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch(e){}
  if (dl){
    try { await dl.save({filename: name, data: new Blob([text], {type: "application/json"})}); toast(`書き出しました（${n}項目）`); return; }
    catch(e){ if (e && e.code === "declined") return; }
  }
  try { const bf = new File([text], name, {type: "application/json"}); if (navigator.canShare && navigator.canShare({files: [bf]})){ await navigator.share({files: [bf]}); toast(`書き出しました（${n}項目）`); return; } } catch(e){ if (e && e.name === "AbortError") return; }
  try { const bu = URL.createObjectURL(new Blob([text], {type: "application/json"})); const ba = document.createElement("a"); ba.href = bu; ba.download = name; document.body.appendChild(ba); ba.click(); ba.remove(); setTimeout(() => { try { URL.revokeObjectURL(bu); } catch(e){} }, 4000); toast(`書き出しました（${n}項目）`); return; } catch(e){}
  try { await navigator.clipboard.writeText(text); toast("データをコピーしました"); }
  catch(e){ toast("ここでは書き出せませんでした"); }
}
function bkImport(){
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
  inp.onchange = async () => {
    try { inp.remove(); } catch(e){}
    const f = inp.files && inp.files[0]; if (!f) return;
    let o = null; try { o = JSON.parse(await f.text()); } catch(e){}
    if (o && o.app === GENBA_APP989){ genbaReceive989(o); return; }   /* CAD-990：［送る］で届いた現場は、新しい現場として足すだけ */
    if (!o || o.app !== "gosei-backup" || !o.keys || typeof o.keys !== "object"){ toast(APP_NAME + "のバックアップではないようです"); return; }
    // CAD-142: 有料フラグ（gosei-pro-v1）と退避キーは、バックアップに含まれていても取り込まない
    const ks = Object.keys(o.keys).filter(k => bkKeyOk(k) && typeof o.keys[k] === "string" && k !== "gosei-pro-v1" && k !== "zochiku-bkprev-v1");
    if (!ks.length){ toast("読み込めるデータがありません"); return; }
    const at = o.at ? new Date(o.at) : null;
    askOK(`${at ? (at.getMonth() + 1) + "/" + at.getDate() + " に書き出したデータ" : "このデータ"}（${ks.length}項目）を読み込みます。\n同じ項目は、この内容で置き換わります。今の状態は自動で退避されます。`, "読み込む", () => {
      /* CAD-142：読み込みの安全化（検査1110 指摘5・実測済み）
         旧作りは (1) 現場の一覧が丸ごと置き換わり、バックアップ後に作った現場が
         一覧から消えた (2) 途中で容量切れになると新旧混在のまま続行して崩れた。
         直し：適用前に今の状態を退避キーへ保存／現場の一覧は id で合体／
         1つでも書けなければ、適用した分を全部元に戻す。 */
      const prev142 = {};   // key -> 読み込み前の文字列（無ければ null）
      const allBk142 = new Set(ks);
      try { bkKeys().forEach(k => allBk142.add(k)); } catch(e){}
      allBk142.forEach(k => { try { prev142[k] = localStorage.getItem(k); } catch(e){ prev142[k] = null; } });
      try { localStorage.setItem("zochiku-bkprev-v1", JSON.stringify({at: Date.now(), keys: prev142})); } catch(e){}
      const apply142 = {}; ks.forEach(k => { apply142[k] = o.keys[k]; });
      // 現場の一覧は合体：同じ id はバックアップの内容で更新し、今だけにある現場は残す
      if (typeof apply142["zochiku-projects-v1"] === "string" && typeof prev142["zochiku-projects-v1"] === "string"){
        try {
          const bpj142 = JSON.parse(apply142["zochiku-projects-v1"]), cpj142 = JSON.parse(prev142["zochiku-projects-v1"]);
          if (bpj142 && Array.isArray(bpj142.list) && cpj142 && Array.isArray(cpj142.list)){
            const merged142 = cpj142.list.slice();
            bpj142.list.forEach(be => { const ix = merged142.findIndex(x => x.id === be.id); if (ix >= 0) merged142[ix] = be; else merged142.push(be); });
            const curOk142 = merged142.some(x => x.id === cpj142.cur);
            apply142["zochiku-projects-v1"] = JSON.stringify({cur: curOk142 ? cpj142.cur : (bpj142.cur || (merged142[0] && merged142[0].id)), list: merged142});
          }
        } catch(e){}
      }
      let ng142 = 0;
      Object.keys(apply142).forEach(k => { try { localStorage.setItem(k, apply142[k]); } catch(e){ ng142++; } });
      if (ng142){
        // 全部元に戻す：新しく増えたキーを先に消し、元の値を戻す
        Object.keys(apply142).forEach(k => { if (prev142[k] == null){ try { localStorage.removeItem(k); } catch(e){} } });
        Object.keys(apply142).forEach(k => { if (prev142[k] != null){ try { localStorage.setItem(k, prev142[k]); } catch(e){} } });
        toast("読み込めませんでした");
        return;
      }
      try { LSs("zochiku-cloud-v1", {at: 0, upd: {}}); } catch(e){}
      toast("読み込みました。開き直します"); setTimeout(() => location.reload(), 700);
    });
  };
  inp.style.display = "none";
  document.body.appendChild(inp);
  inp.click();
}

/* ---------- CAD-124：確認用の見本（練習の家・固定データ） ----------
   見本はアプリ内に固定で持ち、版が変わっても同じ家が開く。データの形が変わったら
   loadProject が DEF の既定値で補うので、古い形のまま捨てずに読み続けられる。 */
const SAMPLE_ID = "sample-house-v1";
const SAMPLE_HOUSE = {"edges": [{"d": "R", "v": 5460, "set": true, "auto": false, "usr": true}, {"d": "D", "v": 3640, "set": true, "auto": false, "usr": true}, {"d": "L", "v": 5460, "set": false, "auto": true}, {"d": "U", "v": 3640, "set": false, "auto": true}], "house": -1, "ch": 2400, "dfl": 40, "fuko": 100, "kiso": 400, "keta": 180, "hari": 180, "moya": 90, "tsuka": 90, "roof": "yose", "k": 2, "muneStep": 600, "geya": [], "shokei": {"mode": "pct", "v": 5}, "startD": "", "high": "auto", "ridge": "x", "noki": 450, "keraba": 300, "colP": 1820, "hariP": 1820, "moyaP": 910, "taruP": 455, "genba": "確認用の見本：練習の家", "kisoNew": true, "floor": "wood", "tr": "menzai", "suji": "kata", "sujiN": null, "gbW": "石膏ボード 12.5", "gbC": "石膏ボード 9.5", "cloth": true, "precut": false, "sp": {"dodai": "ヒノキ", "obiki": "ヒノキ", "hashira": "ヒノキ", "mabashira": "スギ", "suji": "スギ", "keta": "米松", "hari": "米松", "tsuka": "米松", "moya": "米松", "taruki": "米松", "hafu": "スギ", "sumigi": "米松", "yukabari": "米松", "tenjo": "スギ"}, "sashes": [{"cat": "室内ドア", "name": "片開き", "w": 778, "h": 2033, "wall": -1, "n": 1, "price": 0, "drawn": true, "host": {"t": "p", "i": 0}, "pos": 295, "flip": 2}, {"cat": "玄関", "name": "親子ドア", "w": 1235, "h": 2330, "wall": 2, "n": 1, "price": 0, "drawn": true, "host": {"t": "e", "i": 2}, "pos": 85, "flip": 1}, {"cat": "腰窓", "name": "16509", "w": 1690, "h": 970, "wall": 0, "n": 1, "price": 0, "drawn": true, "host": {"t": "e", "i": 0}, "pos": 1200, "flip": 0, "st": "new"}, {"cat": "腰窓", "name": "16509", "w": 1690, "h": 970, "wall": 2, "n": 1, "price": 0, "drawn": true, "host": {"t": "e", "i": 2}, "pos": 2570, "flip": 0, "st": "new"}], "bisou": true, "margin": 30, "marginEq": 15, "parts2D": [{"x1": 4095, "y1": 1820, "x2": 5460, "y2": 1820, "isNew": true, "rid": "rmw6nqassqm"}, {"x1": 4095, "y1": 0, "x2": 4095, "y2": 1820, "isNew": true, "rid": "rmw6nqassqm"}], "aisatsu": 0, "ninkuN": null, "shobun": 0, "rot": 0, "floors": 1, "ch2": 2400, "dosa": 240, "gaiheki": "siding", "mode": "zo", "flType": "floorFin", "danF": true, "danW": true, "danC": true, "extras": [{"k": "shinchiku", "jiban": 1, "jbk": 0, "kakunin": 1, "kasetsu": 1, "hikomi": 1, "boui": 0}, {"k": "toilet", "tid": "fmw6nqethch", "n": 1, "fa": 1.66, "type": "qr", "tearai": false, "remodel": false, "cf": false, "cross": false, "acc": false, "tesuri": false, "consent": false, "nw": true}], "rfFloor": "fin", "rfWall": "cloth", "rfCeil": "cloth", "fl": [{"name": "1階", "snap": null}], "fi": 0, "tatami": [{"x0": 4095, "y0": 0, "x1": 5460, "y1": 1820, "fk": "flCF", "st": "fl:flCF"}], "zones": [], "roomRecs": [{"rid": "rmw6nqassqm", "x0": 4095, "y0": 0, "x1": 5460, "y1": 1820}], "tenken": [{"k": "wc", "w": 400, "x": 4777.5, "y": 550, "d": 700, "dir": "n", "fid": "fmw6nqethch"}], "lights": [{"k": "ceil", "x": 2045, "y": 2200, "act": "new"}], "roomPt": null, "fx": [{"k": "switch", "w": 100, "sd": 1, "u": 0, "z": 1200}], "kotsu": {"km": 0, "days": 0, "nin": 1, "cars": 1, "tesu": true}, "kou": {}};
function openSampleHouse(){
  if (HB.__nbtut){ toast("チュートリアルの途中では開けません"); return; }
  try { save(); } catch(e){}
  try { localStorage.setItem("zochiku-p-" + SAMPLE_ID, JSON.stringify(SAMPLE_HOUSE)); } catch(e){}
  const nm = SAMPLE_HOUSE.genba || "確認用の見本";
  const ex = PJ.list.find(e => e.id === SAMPLE_ID);
  if (ex){ ex.name = nm; ex.upd = Date.now(); ex.mode = "zo"; } else PJ.list.unshift({id: SAMPLE_ID, name: nm, upd: Date.now(), mode: "zo"});
  LSs("zochiku-projects-v1", PJ);
  loadProject(SAMPLE_ID);
  $("modal").hidden = true; clearInk();
  go(S.edges ? 2 : 1);
  toast("確認用の見本を開きました");
}
$("newBtn").addEventListener("click", projectSheet);
$("saveBtn").addEventListener("click", async () => {
  save(); clLast.upd[PJ.cur] = -1;
  if (!CL){ toast("このスマホに保存しました"); return; }
  toast("保存しています…"); const ok = await cloudSync();
  toast(ok ? "保存しました（スマホ＋クラウド）" : "スマホに保存しました（クラウドは後で自動でやり直します）"); if (!ok) schedCloud();
});
$("priceBtn").addEventListener("click", () => go("P"));
$("backFromP").addEventListener("click", () => go(step));

