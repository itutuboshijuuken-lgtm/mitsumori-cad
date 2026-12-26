/* ---------- 現場ごとの写真 ---------- */
const PH_CATS = [["mae", "着工前"], ["chu", "施工中"], ["shin", "進捗具合"], ["kan", "完成"]];
let phDB = null;
function phOpen(){
  if (phDB) return Promise.resolve(phDB);
  return new Promise((res, rej) => {
    const r = indexedDB.open("gosei-photos", 1);
    r.onupgradeneeded = () => { const st = r.result.createObjectStore("ph", {keyPath: "id"}); st.createIndex("pj", "pj"); };
    r.onsuccess = () => { phDB = r.result; res(phDB); };
    r.onerror = () => rej(r.error);
  });
}
const phReq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function phPut(p){ const db = await phOpen(); const t = db.transaction("ph", "readwrite"); t.objectStore("ph").put(p); return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
async function phDel(id){ const db = await phOpen(); const t = db.transaction("ph", "readwrite"); t.objectStore("ph").delete(id); return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function phList(pj){ const db = await phOpen(); return phReq(db.transaction("ph").objectStore("ph").index("pj").getAll(pj)); }
async function phShrink(file, max, q){
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
    c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, "image/jpeg", q));
  } finally { URL.revokeObjectURL(url); }
}
const PHT = {pj: null, name: "", cat: "mae", list: [], sel: new Set(), pick: false, urls: []};
async function openPhotos(pj, name){
  PHT.pj = pj; PHT.name = name; PHT.sel.clear(); PHT.pick = false;
  $("phWrap").hidden = false; document.body.style.overflow = "hidden"; $("phWrap").scrollTop = 0;
  $("phTitle").textContent = "📷 " + name;
  try { await phOpen(); } catch(e){ $("phGrid").innerHTML = `<p class="hint" style="grid-column:1/-1">ここでは写真を保存できません。</p>`; $("phBarIn").innerHTML = ""; return; }
  await phRender();
}
function phClose(){ $("phWrap").hidden = true; document.body.style.overflow = ""; PHT.urls.forEach(u => URL.revokeObjectURL(u)); PHT.urls = []; }
async function phRender(){
  PHT.list = (await phList(PHT.pj)).sort((a, b) => a.at - b.at);
  PHT.urls.forEach(u => URL.revokeObjectURL(u)); PHT.urls = [];
  $("phTabs").innerHTML = PH_CATS.map(([k, n]) => `<button type="button" data-pc="${k}" aria-pressed="${PHT.cat === k}">${n}<small>${PHT.list.filter(p => p.cat === k).length}枚</small></button>`).join("");
  $("phTabs").querySelectorAll("[data-pc]").forEach(b => b.onclick = () => { PHT.cat = b.dataset.pc; PHT.sel.clear(); phRender(); });
  const mine = PHT.list.filter(p => p.cat === PHT.cat);
  let html = "", day = "";
  mine.forEach(p => {
    const d = new Date(p.at), dk = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    if (dk !== day){ day = dk; html += `<div class="phDay">${dk}</div>`; }
    const u = URL.createObjectURL(p.thumb || p.blob); PHT.urls.push(u);
    html += `<button type="button" class="phItem${PHT.sel.has(p.id) ? " sel" : ""}" data-pi="${p.id}"><img src="${u}" alt="">${PHT.pick ? `<span class="ck">✓</span>` : ""}</button>`;
  });
  $("phGrid").innerHTML = html || `<p class="hint" style="grid-column:1/-1;margin-top:12px">まだ写真がありません。下の「📷 撮る・選ぶ」から入れてください。</p>`;
  $("phGrid").querySelectorAll("[data-pi]").forEach(b => b.onclick = () => {
    const id = b.dataset.pi;
    if (PHT.pick){ PHT.sel.has(id) ? PHT.sel.delete(id) : PHT.sel.add(id); b.classList.toggle("sel"); phBar(); }
    else phShow(id);
  });
  $("phMode").textContent = PHT.pick ? "やめる" : "選ぶ";
  phBar();
}
/* ---------- CAD-184: 写真をまとめて選んで、分類をまとめて移す ---------- */
let phMv184 = false;
async function phMoveSel184(cat){
  const ps = PHT.list.filter(p => PHT.sel.has(p.id));
  if (!ps.length || cat === PHT.cat) return;
  phMv184 = false;
  for (const p of ps){ p.cat = cat; await phPut(p); }
  const nm = (PH_CATS.find(c => c[0] === cat) || [])[1] || "";
  PHT.pick = false; PHT.sel.clear();
  toast(`${ps.length}枚を「${nm}」へ移しました`);
  phRender();
}
function phBar(){
  const n = PHT.sel.size;
  if (!PHT.pick || !n) phMv184 = false;
  if (PHT.pick && phMv184){
    $("phBarIn").innerHTML = `<div style="flex:1;display:flex;flex-direction:column;gap:6px"><div style="font-size:13px;font-weight:700">移す先を選んでください（${n}枚）</div><div style="display:flex;gap:6px">${PH_CATS.map(([k, nm]) => k === PHT.cat ? `<button type="button" disabled style="opacity:.45">${nm}（今）</button>` : `<button type="button" data-mv="${k}">${nm}</button>`).join("")}<button type="button" id="phMvCancel">×</button></div></div>`;
    $("phBarIn").querySelectorAll("[data-mv]").forEach(b => b.onclick = () => phMoveSel184(b.dataset.mv));
    $("phMvCancel").onclick = () => { phMv184 = false; phBar(); };
    return;
  }
  $("phBarIn").innerHTML = PHT.pick
    ? `<button type="button" id="phAll">この分類を全部</button><button type="button" id="phBulkMove" ${n ? "" : "disabled"}${n ? "" : ' style="opacity:.45"'}>移す（${n}枚）</button><button type="button" class="line" id="phSend" ${n ? "" : "disabled"}>LINEで送る（${n}枚）</button>`
    : `<label>📷 撮る・選ぶ<input type="file" id="phIn" accept="image/*" multiple hidden></label><button type="button" class="line" id="phPick">LINEで送る</button>`;
  if (PHT.pick){
    const mine184 = PHT.list.filter(p => p.cat === PHT.cat);
    if (mine184.length && mine184.every(p => PHT.sel.has(p.id))){
      $("phAll").textContent = "全部はずす";
      $("phAll").onclick = () => { PHT.sel.clear(); phRender(); };
    } else {
      $("phAll").onclick = () => { mine184.forEach(p => PHT.sel.add(p.id)); phRender(); };
    }
    $("phBulkMove").onclick = () => { phMv184 = true; phBar(); };
    $("phSend").onclick = phSend;
  } else {
    $("phIn").onchange = phAdd;
    $("phPick").onclick = () => { PHT.pick = true; PHT.sel.clear(); phRender(); toast("送る写真をタップして選んでください"); };
  }
}
async function phAdd(e){
  const files = [...e.target.files]; e.target.value = ""; if (!files.length) return;
  toast(`${files.length}枚を入れています…`);
  let n = 0;
  for (const f of files){
    try {
      const blob = await phShrink(f, 1600, 0.82), thumb = await phShrink(f, 320, 0.7);
      const at = f.lastModified && Math.abs(Date.now() - f.lastModified) < 400 * 864e5 ? f.lastModified : Date.now();
      await phPut({id: "ph" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pj: PHT.pj, cat: PHT.cat, at, blob, thumb});
      n++;
    } catch(er){}
  }
  const nm = PH_CATS.find(c => c[0] === PHT.cat)[1];
  toast(n ? `「${nm}」に${n}枚入れました` : "写真を入れられませんでした（スマホの空きを確かめてください）");
  phRender();
}
async function phSend(){
  const ps = PHT.list.filter(p => PHT.sel.has(p.id)); if (!ps.length) return;
  const nm = PH_CATS.find(c => c[0] === PHT.cat)[1], d = new Date();
  const files = ps.map((p, i) => new File([p.blob], `${PHT.name}_${nm}_${d.getMonth() + 1}月${d.getDate()}日_${i + 1}.jpg`, {type: "image/jpeg"}));
  const text = `${PHT.name}　本日（${d.getMonth() + 1}/${d.getDate()}）の作業のご報告です。`;
  const done = () => { PHT.pick = false; PHT.sel.clear(); phRender(); };
  if (navigator.canShare && navigator.canShare({files})){
    try { await navigator.share({files, text}); done(); return; }
    catch(er){ if (er && er.name === "AbortError") return; }
  }
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch(er){}
  if (dl){
    let ok = 0; for (const f of files){ try { await dl.save({filename: f.name, data: f}); ok++; } catch(er){ break; } }
    if (ok){ toast(`${ok}枚を保存しました`); done(); return; }
  }
  toast("写真を開いて長押しで保存してください");
}
function phShow(id){
  const p = PHT.list.find(x => x.id === id); if (!p) return;
  const u = URL.createObjectURL(p.blob); $("phImg").src = u;
  const d = new Date(p.at); $("phVi").textContent = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  $("phMove").innerHTML = PH_CATS.map(([k, n]) => `<option value="${k}" ${p.cat === k ? "selected" : ""}>${n}へ移す</option>`).join("");
  $("phView").hidden = false;
  const close = () => { $("phView").hidden = true; URL.revokeObjectURL(u); $("phImg").removeAttribute("src"); };
  $("phVClose").onclick = close;
  $("phMove").onchange = async () => { p.cat = $("phMove").value; await phPut(p); close(); toast("移しました"); phRender(); };
  $("phDel").onclick = () => askOK("この写真を消しますか？", "消す", async () => { await phDel(p.id); close(); toast("消しました"); phRender(); });
}
$("phBack").onclick = () => { if (PHT.pick){ PHT.pick = false; PHT.sel.clear(); phRender(); } else phClose(); };
$("phMode").onclick = () => { PHT.pick = !PHT.pick; PHT.sel.clear(); phRender(); };
$("photoBtn").addEventListener("click", () => { save(); openPhotos(PJ.cur, S.genba || "現場"); });

/* ---------- 現場の住所・地図／交通費・移動の手間 ---------- */
function drawKotsu(){
  const K = S.kotsu = S.kotsu || {km: 0, days: 0, nin: 1, cars: 1, tesu: true};
  const autoD = Math.max(1, Math.round(HB.__kouteiDays || 1)), d = +K.days || autoD;
  const min = Math.round((+K.km || 0) / 40 * 60);
  $("kotsuBox").innerHTML = `<button class="set" type="button" data-kt="km"><span>現場までの距離（片道）<small>${K.km ? `車で約${min}分（時速40kmで計算）` : "入れると交通費が見積に乗ります"}</small></span><b>${fmt(+K.km || 0, 1)}km</b></button>
    <button class="set" type="button" data-kt="days"><span>通う日数<small>${+K.days ? "手で入れた日数" : `工期の目安から自動（約${autoD}日）`}</small></span><b>${d}日</b></button>
    <button class="set" type="button" data-kt="nin"><span>移動する人数<small>移動の手間は人数分かかります</small></span><b>${fmt(+K.nin || 1)}人</b></button>
    <button class="set" type="button" data-kt="cars"><span>車の台数</span><b>${fmt(+K.cars || 1)}台</b></button>
    <div class="seg"><button type="button" data-kt2="1" aria-pressed="${K.tesu !== false}">移動時間も乗せる</button><button type="button" data-kt2="0" aria-pressed="${K.tesu === false}">交通費だけ</button></div>
    <p class="hint">往復30分以上の時だけ、移動の時間を大工の人工で計算して乗せます。1kmあたりの交通費は単価表で直せます。</p>`;
  const T = {km: ["現場までの距離（片道）", "km", "地図アプリで出た距離を入れてください"], days: ["通う日数", "日", "空のまま決定で、工期の目安から自動に戻ります"], nin: ["移動する人数", "人", ""], cars: ["車の台数", "台", ""]};
  $("kotsuBox").querySelectorAll("[data-kt]").forEach(b => b.onclick = () => { const k = b.dataset.kt, t = T[k]; openPad({title: t[0], sub: t[2], unit: t[1], value: K[k] || "", done: v => { K[k] = v || 0; save(); drawEst(); }}); });
  $("kotsuBox").querySelectorAll("[data-kt2]").forEach(b => b.onclick = () => { K.tesu = b.dataset.kt2 === "1"; save(); drawEst(); });
}
$("addr").addEventListener("input", () => { S.addr = $("addr").value; save(); });
$("mapBtn").addEventListener("click", () => {
  const a = (S.addr || "").trim(); if (!a){ toast("先に現場の住所を入れてください"); $("addr").focus(); return; }
  const url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a);
  const w = window.open(url, "_blank", "noopener");
  if (!w){ try { navigator.clipboard.writeText(a); toast("住所をコピーしました"); } catch(e){ toast("地図を開けませんでした"); } }
});
/* ---------- 書類（見積書・請求書・領収書）を同じアプリの中で ---------- */
function dodaiNote(){
  /* ===== 段階2・画面9：dodaiNote（旧連鎖 blk27 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk27 ラッパーが zoNotesText() を本体より前に捕る → 本体 → 後段（本体の文字列へ注意行を足して返す）。
     後段は全局 zoNotesText（blk27 のトップレベル関数）だけを使うため取り込み、段の在否は blk27 の旧位置に立てる印 HB.__dnSeg27 で判定する（registry の95種には含めない HB 内部専用の印）。z は段がある時だけ本体の前に捕る（元のラッパーの捕捉位置通り）。
     本体は早期 return（土台の行が無ければ空文字）を含むため無名関数で受けて戻り値を捕捉し、その場合も後段が走る元の形を保つ。本体が例外を投げれば後段は走らず伝播する点も元のまま。本体の文面は無変更。 */
  const z = HB.__dnSeg27 ? zoNotesText() : null;
  const r = (function(){
  const dd = (S.extras || []).filter(e => e.k === "dodai"); if (!dd.length) return "";
  const m = dd[0].method === "mashi" ? "基礎増し打ち" : "ケミカルアンカー";
  return `\n土台と基礎の緊結方法：「${m}」でお見積りしています（ケミカルアンカー／基礎増し打ちのどちらにするか、ご契約前にご相談させてください）。`;
  })();
  if (HB.__dnSeg27){
    return r + (z.length ? "\n" + z.join("\n") : "");
  }
  return r;
}
HB.__goseiEst = () => {
  try { const C = calc(); try { drawKoutei(C); } catch(e){} return JSON.parse(toShoruiText(C).slice(10)); } catch(e){ return null; }
};
HB.__goseiPrices = () => {
  const unit = WORK.filter(w => w[0] !== "ninku").map(w => { const p = workP(w[0]); return p.p > 0 ? {name: w[1] + (p.avg ? "（仮）" : ""), unit: String(w[2]).replace(/^円\//, ""), price: Math.round(p.p)} : null; }).filter(Boolean);
  const mat = (PR.items || []).filter(it => it.price > 0).map(it => ({name: (it.name || it.cat || "材料") + (it.kari ? "（仮）" : ""), unit: it.unit || "本", price: Math.round(it.price)}));
  return {unit, mat, rate: workP("ninku").p};
};
function goseiSyncLedger(w){
  try { if (!w || !w.__goseiImportLedger) return; save();
    const items = PJ.list.map(e => { const s = LSg("zochiku-p-" + e.id) || {}; return {cadId: e.id, name: s.genba || e.name || "", daicho: s.daicho || null}; });
    const r = w.__goseiImportLedger(items); if (r && r.added) toast(`${r.added}件の台帳を写しました`);
  } catch(e){}
}
let shoruiFrame = null;
function openShorui(then){
  const wrap = $("shoruiWrap");
  wrap.hidden = false; document.body.style.overflow = "hidden";
  if (!shoruiFrame){
    const bin = atob($("shoruiSrc").textContent.trim()), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    shoruiFrame = document.createElement("iframe");
    shoruiFrame.title = "見積書・請求書・領収書"; shoruiFrame.setAttribute("allow", "clipboard-read; clipboard-write");   /* CAD-1219：領収書の［引っ越しの文字を貼り付けて入れる］が、コピーした文字を読めるように */
    shoruiFrame.addEventListener("load", () => { shoruiFrame.ready = true; goseiSyncLedger(shoruiFrame.contentWindow); if (shoruiFrame.then){ const f = shoruiFrame.then; shoruiFrame.then = null; f(shoruiFrame.contentWindow); } }, {once: true});
    shoruiFrame.then = then || null;
    const editorStyle = $("cadDocuments35").textContent;
    shoruiFrame.srcdoc = new TextDecoder().decode(u8).replace("</head>", "<style media=\"screen\">" + editorStyle + "</style></head>");
    wrap.appendChild(shoruiFrame);
  } else {
    try { shoruiFrame.contentWindow.__goseiRefresh && shoruiFrame.contentWindow.__goseiRefresh(); } catch(e){}
    if (then){ if (shoruiFrame.ready) then(shoruiFrame.contentWindow); else shoruiFrame.then = then; }
  }
}
HB.__goseiShowCad = step => {
  $("shoruiWrap").hidden = true; document.body.style.overflow = "";
  if (step === "P"){ go("P"); window.scrollTo(0, 0); }
};
$("shoruiBtn").addEventListener("click", () => openShorui());
/* ---------- 工事台帳（現場ごと） ---------- */
const KD_CATS = ["材料費", "労務費", "外注費", "経費"];
let KD_TAB = "main";
const yen = v => (isFinite(v) && Math.round(v) !== 0 ? (v < 0 ? "−" : "") + "¥" + Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "¥0");
const kdN = v => { const n = parseFloat(String(v == null ? "" : v).replace(/[,，¥円\s]/g, "")); return isFinite(n) ? n : 0; };
const kdToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function kdData(){
  if (!S.daicho || typeof S.daicho !== "object") S.daicho = {};
  const d = S.daicho; d.info = d.info || {}; ["cost", "memo", "pay"].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
  const i = d.info;
  if (i.name == null) i.name = S.genba || ""; if (i.place == null) i.place = S.addr || ""; if (i.start == null) i.start = S.startD || "";
  return d;
}
function openKodai(){ kdData(); $("kdWrap").hidden = false; document.body.style.overflow = "hidden"; $("kdTitle").textContent = "工事台帳　" + (S.genba || ""); renderKD(); }
function kdF(path, label, type, extra){
  const [g, k] = path.split("."), v = (kdData()[g] || {})[k];
  return `<div class="kdf ${extra || ""}"><label>${label}</label><input data-p="${path}" ${type === "date" ? 'type="date"' : type === "num" ? 'inputmode="numeric"' : ""} value="${esc(v == null ? "" : v)}"></div>`;
}
function renderKD(){
  const d = kdData(), b = $("kdBody");
  document.querySelectorAll("#kdTabs button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.t === KD_TAB)));
  let h = "";
  if (KD_TAB === "main"){
    h += `<section class="kdsec"><h3>基本情報</h3><div class="kdg">
      ${kdF("info.no", "工事番号")}${kdF("info.kind", "工事種別")}
      ${kdF("info.name", "工事名称", "", "w2")}${kdF("info.place", "工事場所", "", "w2")}
      ${kdF("info.client", "発注者")}${kdF("info.tanto", "担当者")}
      ${kdF("info.cdate", "契約日", "date")}${kdF("info.start", "工期（着工）", "date")}
      ${kdF("info.end", "工期（完工）", "date")}<div></div>
      ${kdF("info.amount", "契約金額", "num")}${kdF("info.change", "変更契約額", "num")}
    </div></section>
    <section class="kdsec"><h3>収支</h3><div id="kdSum"></div></section>
    <section class="kdsec"><h3>原価明細</h3><p class="kdnote">予算と実績を入れると、差と粗利が自動で出ます。</p>`;
    KD_CATS.forEach(c => {
      const rows = d.cost.map((r, i) => [r, i]).filter(([r]) => r.cat === c);
      h += `<div class="kdcat"><div class="kdcath"><b>${c}</b><span id="kdc_${c}"></span></div>`;
      rows.forEach(([r, i]) => { h += `<div class="kdrow">
        <input class="kdname" data-p="cost.${i}.name" placeholder="品名・内容" value="${esc(r.name || "")}">
        <div class="kdg3"><div class="kdf"><label>予算</label><input data-p="cost.${i}.bud" inputmode="numeric" value="${esc(r.bud || "")}"></div>
        <div class="kdf"><label>実績</label><input data-p="cost.${i}.act" inputmode="numeric" value="${esc(r.act || "")}"></div>
        <button class="kddel" data-del="cost.${i}" aria-label="この行を消す">×</button></div></div>`; });
      h += `<button class="kdadd" data-add="cost.${c}">＋ ${c}を追加</button></div>`;
    });
    h += `</section>`;
  } else if (KD_TAB === "memo"){
    h += `<section class="kdsec"><h3>工事メモ・施工記録</h3><button class="kdadd" data-add="memo">＋ 今日の記録を追加</button>`;
    d.memo.map((r, i) => [r, i]).reverse().forEach(([r, i]) => { h += `<div class="kdrow">
      <div class="kdg"><div class="kdf"><label>日付</label><input type="date" data-p="memo.${i}.date" value="${esc(r.date || "")}"></div>
      <div class="kdf"><label>天候</label><input data-p="memo.${i}.weather" value="${esc(r.weather || "")}"></div>
      <div class="kdf"><label>工種</label><input data-p="memo.${i}.kind" value="${esc(r.kind || "")}"></div>
      <div class="kdf"><label>担当者</label><input data-p="memo.${i}.tanto" value="${esc(r.tanto || "")}"></div>
      <div class="kdf w2"><label>作業内容</label><textarea data-p="memo.${i}.work" rows="2">${esc(r.work || "")}</textarea></div>
      <div class="kdf"><label>施工数量</label><input data-p="memo.${i}.qty" value="${esc(r.qty || "")}"></div>
      <div style="display:flex;align-items:flex-end;justify-content:flex-end"><button class="kddel" data-del="memo.${i}" aria-label="この記録を消す">×</button></div></div></div>`; });
    if (!d.memo.length) h += `<p class="kdnote">まだ記録はありません。</p>`;
    h += `</section>`;
  } else {
    h += `<section class="kdsec"><h3>発注・支払管理</h3><div id="kdPaySum"></div><button class="kdadd" data-add="pay">＋ 発注を追加</button>`;
    d.pay.map((r, i) => [r, i]).reverse().forEach(([r, i]) => { h += `<div class="kdrow">
      <div class="kdg"><div class="kdf"><label>発注日</label><input type="date" data-p="pay.${i}.date" value="${esc(r.date || "")}"></div>
      <div class="kdf"><label>業者名</label><input data-p="pay.${i}.vendor" value="${esc(r.vendor || "")}"></div>
      <div class="kdf w2"><label>工種・品名</label><input data-p="pay.${i}.item" value="${esc(r.item || "")}"></div>
      <div class="kdf"><label>発注金額</label><input data-p="pay.${i}.amt" inputmode="numeric" value="${esc(r.amt || "")}"></div>
      <div class="kdf"><label>支払予定日</label><input type="date" data-p="pay.${i}.due" value="${esc(r.due || "")}"></div>
      <div class="kdf"><label>支払日</label><input type="date" data-p="pay.${i}.paid" value="${esc(r.paid || "")}"></div>
      <div class="kdf"><label>支払金額</label><input data-p="pay.${i}.pamt" inputmode="numeric" value="${esc(r.pamt || "")}"></div>
      <div class="kdrest" id="kdRest${i}"></div>
      <div style="display:flex;align-items:flex-end;justify-content:flex-end"><button class="kddel" data-del="pay.${i}" aria-label="この発注を消す">×</button></div></div></div>`; });
    if (!d.pay.length) h += `<p class="kdnote">まだ発注はありません。</p>`;
    h += `</section>`;
  }
  b.innerHTML = h; kdTotals();
}
function kdTotals(){
  const d = kdData();
  if (KD_TAB === "main" && $("kdSum")){
    const fin = kdN(d.info.amount) + kdN(d.info.change);
    let tb = 0, ta = 0, rows = "";
    KD_CATS.forEach(c => { let b = 0, a = 0; d.cost.filter(r => r.cat === c).forEach(r => { b += kdN(r.bud); a += kdN(r.act); }); tb += b; ta += a;
      const el = $("kdc_" + c); if (el) el.textContent = `予算 ${yen(b)} ／ 実績 ${yen(a)}`;
      rows += `<tr><td>${c}</td><td>${yen(b)}</td><td>${yen(a)}</td><td class="${a > b && b ? "kdbad" : ""}">${yen(b - a)}</td></tr>`; });
    const pr = fin - ta, rate = fin ? pr / fin * 100 : 0;
    $("kdSum").innerHTML = `<div class="kdbig"><div><span>最終契約額</span><b>${yen(fin)}</b></div><div><span>原価（実績）</span><b>${yen(ta)}</b></div><div class="${pr < 0 ? "kdneg" : "kdpos"}"><span>粗利</span><b>${yen(pr)}</b><small>${fin ? rate.toFixed(1) + "%" : ""}</small></div></div>
      <table class="kdt"><tr><th>費目</th><th>予算</th><th>実績</th><th>差</th></tr>${rows}<tr class="kdtot"><td>合計</td><td>${yen(tb)}</td><td>${yen(ta)}</td><td>${yen(tb - ta)}</td></tr></table>
      ${fin && tb ? `<p class="kdnote">予算どおりなら粗利 ${yen(fin - tb)}（${((fin - tb) / fin * 100).toFixed(1)}%）</p>` : ""}`;
  }
  if (KD_TAB === "pay" && $("kdPaySum")){
    let o = 0, p = 0; d.pay.forEach((r, i) => { const a = kdN(r.amt), q = kdN(r.pamt); o += a; p += q; const el = $("kdRest" + i); if (el) el.innerHTML = a ? `<span>残額</span><b class="${a - q > 0 ? "kdbad" : ""}">${yen(a - q)}</b>` : ""; });
    $("kdPaySum").innerHTML = `<div class="kdbig"><div><span>発注合計</span><b>${yen(o)}</b></div><div><span>支払済み</span><b>${yen(p)}</b></div><div class="${o - p > 0 ? "kdneg" : "kdpos"}"><span>未払い</span><b>${yen(o - p)}</b></div></div>`;
  }
}
function kdInit(){
$("kdBody").addEventListener("input", e => {
  const el = e.target, p = el.dataset && el.dataset.p; if (!p) return;
  const d = kdData(), parts = p.split(".");
  if (parts.length === 2) d[parts[0]][parts[1]] = el.value; else { const r = d[parts[0]][+parts[1]]; if (r) r[parts[2]] = el.value; }
  save(); kdTotals();
});
$("kdBody").addEventListener("click", e => {
  const a = e.target.closest("[data-add]"), x = e.target.closest("[data-del]"), d = kdData();
  if (a){ const [g, c] = a.dataset.add.split(".");
    if (g === "cost") d.cost.push({cat: c, name: "", bud: "", act: ""});
    else if (g === "memo") d.memo.push({date: kdToday(), weather: "", kind: "", tanto: "", work: "", qty: ""});
    else d.pay.push({date: kdToday(), vendor: "", item: "", amt: "", due: "", paid: "", pamt: ""});
    save(); renderKD();
    const ins = $("kdBody").querySelectorAll(g === "cost" ? `[data-p^="cost.${d.cost.length - 1}."]` : `[data-p^="${g}.${d[g].length - 1}."]`); if (ins[g === "cost" ? 0 : 1]) ins[g === "cost" ? 0 : 1].focus();
  }
  if (x){ const [g, i] = x.dataset.del.split("."); askOK("この行を消しますか？", "消す", () => { d[g].splice(+i, 1); save(); renderKD(); }); }
});
document.querySelectorAll("#kdTabs button").forEach(b => b.addEventListener("click", () => { KD_TAB = b.dataset.t; renderKD(); $("kdWrap").scrollTop = 0; }));
$("kdBack").addEventListener("click", () => { $("kdWrap").hidden = true; if ($("shoruiWrap").hidden) document.body.style.overflow = ""; });
$("kdOpen").addEventListener("click", () => openKodai());
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", kdInit); else kdInit();

